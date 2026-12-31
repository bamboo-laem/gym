import type { Change, GymRepository, Snapshot } from '../ports';
import { mergeRecord, same, type Content } from './merge';
import type { BackupServer, OnlineState, OnlineStore, RecordChange, RemoteRecord } from './ports';
import { recordsOf, rowsOf, workoutIdOf, workoutKey } from './records';

/** What the server takes in one request. */
const MAX_RECORDS = 100;
const MAX_CHARS = 250_000;
/** Enough for changes that other devices make meanwhile. */
const MAX_ROUNDS = 5;

/** The workouts to compare. Gyms, exercises and goals are always compared, as they are few. */
export type Scope = 'all' | ReadonlySet<string>;

export interface SyncParts {
  repository: GymRepository;
  store: OnlineStore;
  server: BackupServer;
  now: () => Date;
  /** Something is about to be deleted here because it was deleted on another device. */
  copyBeforeDeleting: () => Promise<void>;
}

/** The server was started anew, so what is known of it is worth nothing. */
class StartOver extends Error {}

const parse = (text: string | null) => (text === null ? null : (JSON.parse(text) as Content));

/**
 * Brings the phone and the online backup together. It compares the phone with what was last seen online, so nothing has to
 * be noted while the user trains, except what they delete. The phone is changed first and the notes about the server after
 * that. If the app closes in between, the next run does the same again, and ends the same.
 */
export async function sync(state: OnlineState, scope: Scope, parts: SyncParts): Promise<OnlineState> {
  const run = new Run(state, parts);
  try {
    return await run.go(scope);
  } catch (error) {
    if (!(error instanceof StartOver)) throw error;
    await run.startOver();
    return run.go('all');
  }
}

class Run {
  private hasCopy = false;

  constructor(private state: OnlineState, private readonly parts: SyncParts) {}

  async go(scope: Scope): Promise<OnlineState> {
    await this.pull();
    let next = scope;
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const conflicts = await this.push(next);
      if (conflicts.length === 0) {
        await this.save({ doneAt: this.parts.now().toISOString() });
        return this.state;
      }
      await this.receive(conflicts);
      next = new Set(conflicts.flatMap(({ key }) => workoutIdOf(key) ?? []));
    }
    throw new Error('Another device keeps changing the same workout. The backup will try again.');
  }

  async startOver() {
    this.state = { ...this.state, cursor: 0 };
    await this.parts.store.forgetRecords(this.state);
  }

  private async save(change: Partial<OnlineState>) {
    this.state = { ...this.state, ...change };
    await this.parts.store.saveState(this.state);
  }

  private checkAccount(account: string) {
    if (account === this.state.account) return;
    this.state = { ...this.state, account };
    throw new StartOver();
  }

  // ---- From the server to the phone

  private async pull() {
    const { account, records } = await this.parts.server.changes(this.state.token, this.state.cursor);
    this.checkAccount(account);
    if (records.length === 0) return;
    await this.receive(records);
    await this.save({ cursor: records.at(-1)!.revision });
  }

  private async receive(incoming: RemoteRecord[]) {
    const { repository, store, copyBeforeDeleting } = this.parts;
    const known = new Map((await store.records(incoming.map(({ key }) => key))).map((record) => [record.key, record]));
    const news = incoming.filter(({ key, revision }) => (known.get(key)?.revision ?? 0) < revision);
    if (news.length === 0) return;
    const there = new Map(news.map(({ key, content }) => [key, parse(content)]));
    // Checked before anything is touched.
    rowsOf([...there].flatMap(([key, content]) => (content ? [[key, content]] : [])));

    if (!this.hasCopy && news.some(({ key, content }) => content === null && known.get(key)?.content)) {
      await copyBeforeDeleting();
      this.hasCopy = true;
    }
    const deleted = await store.deleted();
    await repository.update(news.flatMap(({ key }) => workoutIdOf(key) ?? []), (now) => {
      const here = recordsOf(now);
      return changeFrom(now, news.flatMap(({ key }) => {
        const before = parse(known.get(key)?.content ?? null);
        // What is gone without the user having deleted it was lost, and counts as unchanged.
        const mine = here.get(key) ?? (deleted.has(workoutIdOf(key) ?? '') ? null : before);
        const merged = mergeRecord(before, mine, there.get(key)!);
        return same(merged, here.get(key) ?? null) ? [] : [[key, merged] as const];
      }));
    });
    await store.saveRecords(news);
  }

  // ---- From the phone to the server

  /** Resolves to the records that another device changed first. */
  private async push(scope: Scope): Promise<RemoteRecord[]> {
    const conflicts: RemoteRecord[] = [];
    for (const batch of batches(await this.collect(scope))) {
      const { account, revision, records } = await this.parts.server.push(this.state.token, batch);
      this.checkAccount(account);
      const sent = new Map(batch.map(({ key, content }) => [key, content]));
      // Text that came back unchanged was taken, by this request or by one whose answer got lost.
      const taken = records.filter(({ key, content }) => content === sent.get(key));
      await this.parts.store.saveRecords(taken);
      await this.parts.store.dropDeleted(taken.flatMap(({ key, content }) => (content === null ? workoutIdOf(key) ?? [] : [])));
      conflicts.push(...records.filter((record) => !taken.includes(record)));
      // Nothing came in between, so there is no need to read the own upload again.
      if (revision === this.state.cursor + 1 && conflicts.length === 0) await this.save({ cursor: revision });
    }
    return conflicts;
  }

  /** What differs from what was last seen online. */
  private async collect(scope: Scope): Promise<RecordChange[]> {
    const { repository, store } = this.parts;
    // Read before the phone. What the user deletes from here on belongs to the next run.
    const deleted = await store.deleted();
    const ids = scope === 'all' ? null : [...scope];
    const here = recordsOf(ids ? await repository.readSome(ids) : await repository.readAll());
    const seen = await store.records(ids ? [...here.keys(), ...ids.map(workoutKey)] : undefined);
    const known = new Map(seen.map((record) => [record.key, record]));

    const changes: RecordChange[] = [];
    for (const [key, content] of here) {
      const { revision = 0, content: text = null } = known.get(key) ?? {};
      if (!same(content, parse(text))) changes.push({ key, base: revision, content: JSON.stringify(content) });
    }
    const lost: (readonly [string, Content])[] = [];
    for (const { key, revision, content } of seen) {
      if (content === null || here.has(key)) continue;
      if (deleted.has(workoutIdOf(key) ?? '')) changes.push({ key, base: revision, content: null });
      else lost.push([key, parse(content)!]);
    }
    if (lost.length > 0) {
      // Looked at again, because the user may have deleted something since.
      const now = await store.deleted();
      await this.bringBack(lost.filter(([key]) => !now.has(workoutIdOf(key) ?? '')));
    }
    // Undone deletions, and workouts that were never online.
    await store.dropDeleted([...deleted].filter((id) => (ids?.includes(id) ?? true) && (here.has(workoutKey(id)) || !known.get(workoutKey(id))?.content)));
    return changes;
  }

  private bringBack(lost: (readonly [string, Content])[]) {
    return this.parts.repository.update(lost.flatMap(([key]) => workoutIdOf(key) ?? []), (now) => {
      const here = recordsOf(now);
      return changeFrom(now, lost.filter(([key]) => !here.has(key)));
    });
  }
}

/** The rows to write so that these records are as given. Null deletes a workout. The library is only ever added to. */
function changeFrom(now: Snapshot, records: (readonly [string, Content | null])[]): Change {
  const put = rowsOf(records.flatMap(([key, content]) => (content ? [[key, content] as const] : [])));
  const touched = new Set(records.flatMap(([key]) => workoutIdOf(key) ?? []));
  const stay = new Set(put.sets.map(({ id }) => id));
  return {
    put,
    remove: {
      workouts: records.flatMap(([key, content]) => (content ? [] : workoutIdOf(key) ?? [])),
      sets: now.sets.filter(({ id, workoutId }) => touched.has(workoutId) && !stay.has(id)).map(({ id }) => id),
    },
  };
}

function batches(changes: RecordChange[]): RecordChange[][] {
  const all: RecordChange[][] = [];
  let chars = Infinity;
  for (const change of changes) {
    const size = change.content?.length ?? 0;
    if (chars + size > MAX_CHARS || all.at(-1)!.length === MAX_RECORDS) {
      all.push([]);
      chars = 0;
    }
    all.at(-1)!.push(change);
    chars += size;
  }
  return all;
}
