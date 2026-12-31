import Dexie, { type Table } from 'dexie';
import type { OnlineState, OnlineStore, RemoteRecord } from '../application/online/ports';
import { retryIfLost } from './lostConnection';

class OnlineDatabase extends Dexie {
  state!: Table<OnlineState & { key: 'state' }, string>;
  records!: Table<RemoteRecord, string>;
  deleted!: Table<{ id: string }, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({ state: 'key', records: 'key', deleted: 'id' });
  }
}

/** A database of its own, so that the one with the workouts stays exactly as it is. */
export class DexieOnlineStore implements OnlineStore {
  private readonly db: OnlineDatabase;
  /** Counts at once, also for a backup that runs while the note is still being saved. */
  private readonly saving = new Set<string>();

  constructor(name = 'gym-tracker-online') {
    this.db = new OnlineDatabase(name);
  }

  readState() {
    return this.use(async () => {
      const found = await this.db.state.get('state');
      if (!found) return null;
      const { token, isOff, email, account, cursor, doneAt } = found;
      return { token, isOff, email, account, cursor, doneAt };
    });
  }

  saveState(state: OnlineState) {
    return this.use(async () => void (await this.db.state.put({ ...state, key: 'state' })));
  }

  clear() {
    return this.use(() => this.db.transaction('rw', this.db.tables, async () => {
      await Promise.all(this.db.tables.map((table) => table.clear()));
    }));
  }

  records(keys?: string[]) {
    return this.use(async () => (keys ? (await this.db.records.bulkGet(keys)).filter((record) => record !== undefined) : this.db.records.toArray()));
  }

  saveRecords(records: RemoteRecord[]) {
    return this.use(async () => void (await this.db.records.bulkPut(records)));
  }

  forgetRecords(state: OnlineState) {
    return this.use(() => this.db.transaction('rw', this.db.state, this.db.records, async () => {
      await this.db.state.put({ ...state, key: 'state' });
      await this.db.records.clear();
    }));
  }

  async deleted() {
    return new Set([...(await this.use(() => this.db.deleted.toCollection().primaryKeys())), ...this.saving]);
  }

  async noteDeleted(workoutIds: string[]) {
    workoutIds.forEach((id) => this.saving.add(id));
    await this.use(() => this.db.deleted.bulkPut(workoutIds.map((id) => ({ id }))));
    workoutIds.forEach((id) => this.saving.delete(id));
  }

  dropDeleted(workoutIds: string[]) {
    return this.use(() => this.db.deleted.bulkDelete(workoutIds));
  }

  private async use<T>(work: () => Promise<T>): Promise<T> {
    if (!this.db.isOpen()) await this.db.open();
    return retryIfLost(this.db, work);
  }
}
