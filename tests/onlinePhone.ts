import { OnlineBackup } from '../src/application/online/onlineBackup';
import { Refused, type BackupServer, type RecordChange, type RemoteRecord } from '../src/application/online/ports';
import { sync, type Scope } from '../src/application/online/sync';
import type { Snapshot } from '../src/application/ports';
import { SafetyService } from '../src/application/safetyService';
import { TrainingService } from '../src/application/trainingService';
import { DexieGymRepository } from '../src/data/dexieGymRepository';
import { DexieOnlineStore } from '../src/data/dexieOnlineStore';
import { DexieSafetyCopies } from '../src/data/dexieSafetyCopies';

/** Behaves as the real server does with uploads, whose code is kept elsewhere. One account, and a code that is always 123456. */
export class FakeServer implements BackupServer {
  account = 'account-1';
  revision = 0;
  readonly stored = new Map<string, RemoteRecord>();
  readonly tokens = new Set<string>();
  /** Called before an answer is given, to lose it or to let something happen first. */
  beforeAnswer: () => void | Promise<void> = () => {};
  pushes = 0;

  sendCode = () => Promise.resolve({ challenge: 'c' });
  signIn = ({ code }: { code: string }) => {
    if (code !== '123456') return Promise.reject(new Refused('wrong-code', 'That code is wrong.'));
    const token = `token-${this.tokens.size}`;
    const isNew = this.tokens.size === 0;
    this.tokens.add(token);
    return Promise.resolve({ token, account: this.account, isNew });
  };
  devices = () => Promise.resolve([...this.tokens].map((id) => ({ id, isThisDevice: false })));
  signOut = (token: string, id = token) => { this.tokens.delete(id); return Promise.resolve(); };
  sendDeleteCode = () => Promise.resolve({ challenge: 'c' });
  deleteAccount = () => { this.stored.clear(); this.tokens.clear(); return Promise.resolve(); };

  async push(token: string, records: RecordChange[]) {
    this.check(token);
    this.pushes++;
    this.revision++;
    for (const { key, base, content } of records)
      if ((this.stored.get(key)?.revision ?? 0) === base) this.stored.set(key, { key, revision: this.revision, content });
    const answer = { account: this.account, revision: this.revision, records: records.flatMap(({ key }) => this.stored.get(key) ?? []) };
    await this.beforeAnswer();
    return answer;
  }

  changes(token: string, after: number) {
    this.check(token);
    const records = [...this.stored.values()].filter(({ revision }) => revision > after).sort((a, b) => a.revision - b.revision);
    return Promise.resolve({ account: this.account, records });
  }

  private check(token: string) {
    if (!this.tokens.has(token)) throw new Refused('not-signed-in', 'Sign in again.');
  }
}

let phones = 0;

/** A phone with its own storage, on the real database code. */
export class Phone {
  private readonly name = `online-${++phones}`;
  readonly repository = new DexieGymRepository(`${this.name}-gym`);
  readonly store = new DexieOnlineStore(`${this.name}-online`);
  readonly copies = new DexieSafetyCopies(`${this.name}-copies`);
  readonly safety = new SafetyService(this.repository, this.copies);
  private ids = 0;
  readonly service = new TrainingService(this.repository, this.safety, () => `${this.name}-${++this.ids}`);
  readonly online: OnlineBackup;

  constructor(readonly server: FakeServer) {
    this.online = new OnlineBackup({ repository: this.repository, safety: this.safety, store: this.store, server, alone: (work) => work() });
    // As start() does, but without its timers.
    this.repository.onChange(({ deleted }) => { if (deleted.length) void this.store.noteDeleted(deleted); });
  }

  async signIn() {
    const { token, account } = await this.server.signIn({ code: '123456' });
    await this.store.saveState({ token, account, email: 'a@example.com', isOff: false, cursor: 0, doneAt: null });
    return this;
  }

  async sync(scope: Scope = 'all') {
    return sync((await this.store.readState())!, scope, {
      repository: this.repository, store: this.store, server: this.server, now: () => new Date(), copyBeforeDeleting: () => this.safety.copyNow('delete'),
    });
  }

  /** Everything on it, in an order that can be compared. */
  async all(): Promise<Snapshot> {
    const all = await this.repository.readAll();
    const sorted = <T extends object>(rows: T[]) => rows.toSorted((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
    return {
      gyms: sorted(all.gyms), exercises: sorted(all.exercises), stations: sorted(all.stations), goals: sorted(all.goals),
      workouts: sorted(all.workouts), sets: all.sets.toSorted((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)),
    };
  }
}
