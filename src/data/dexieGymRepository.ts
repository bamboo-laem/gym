import Dexie, { liveQuery, type Table } from 'dexie';
import type { Change, GymRepository, Library, Snapshot, Touched, Watch } from '../application/ports';
import type { Exercise, Goal, Gym, Station, Workout, WorkSet } from '../domain/training';
import { retryIfLost } from './lostConnection';

class GymDatabase extends Dexie {
  gyms!: Table<Gym, string>;
  exercises!: Table<Exercise, string>;
  stations!: Table<Station, string>;
  goals!: Table<Goal, string>;
  workouts!: Table<Workout, string>;
  sets!: Table<WorkSet, string>;

  constructor(name: string) {
    super(name);
    // Never edit a released version. Add the next one with an upgrade() so existing phones migrate, make a safety copy
    // before it runs, and raise BACKUP_VERSION with it.
    this.version(1).stores({
      gyms: 'id', exercises: 'id', stations: 'id', goals: 'muscle', workouts: 'id, startedAt', sets: 'id, workoutId, at, [stationId+at]',
    });
  }
}

export class DexieGymRepository implements GymRepository {
  private readonly db: GymDatabase;
  private readonly listeners = new Set<(touched: Touched) => void>();

  constructor(name = 'gym-tracker') {
    this.db = new GymDatabase(name);
  }

  watchLibrary: Watch<Library> = this.watch(() => this.readLibrary());

  watchWorkouts: Watch<Workout[]> = this.watch(() => this.db.workouts.orderBy('startedAt').reverse().toArray());

  watchLatest: Watch<WorkSet[][]> = this.watch(async () => {
    const ids = await this.db.stations.toCollection().primaryKeys();
    const latest = await Promise.all(ids.map((id) => this.latestOf(id)));
    return latest.filter((sets) => sets.length).sort((a, b) => b.at(-1)!.at - a.at(-1)!.at);
  });

  watchStation(stationId: string) {
    return this.watch(() => this.ofStation(stationId).toArray());
  }

  watchWorkout(workoutId: string) {
    return this.watch(() => this.db.sets.where('workoutId').equals(workoutId).sortBy('at'));
  }

  watchSince(at: number) {
    return this.watch(() => this.db.sets.where('at').aboveOrEqual(at).toArray());
  }

  async save(change: Change) {
    const { put, remove } = change;
    const changed = await this.use(() => this.db.transaction('rw', this.db.tables, async () => {
      const gone = await this.db.sets.bulkGet(remove?.sets ?? []);
      await this.write(change);
      return gone;
    }));
    const sets = [...changed, ...(put?.sets ?? [])];
    this.tell({ workouts: [...new Set([...(put?.workouts ?? []).map(({ id }) => id), ...sets.flatMap((set) => set?.workoutId ?? [])])], deleted: remove?.workouts ?? [] });
  }

  readSome(workoutIds: string[]): Promise<Snapshot> {
    return this.use(() => this.db.transaction('r', this.db.tables, () => this.rowsOf(workoutIds)));
  }

  update(workoutIds: string[], decide: (now: Snapshot) => Change) {
    return this.use(() => this.db.transaction('rw', this.db.tables, async () => this.write(decide(await this.rowsOf(workoutIds)))));
  }

  onChange(listener: (touched: Touched) => void) {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  readAll(): Promise<Snapshot> {
    return this.use(() => this.db.transaction('r', this.db.tables, async () => {
      const [library, workouts, sets] = await Promise.all([this.readLibrary(), this.db.workouts.toArray(), this.db.sets.toArray()]);
      return { ...library, workouts, sets };
    }));
  }

  async replaceAll(snapshot: Snapshot) {
    const before = await this.use(() => this.db.transaction('rw', this.db.tables, async () => {
      const ids = await this.db.workouts.toCollection().primaryKeys();
      await Promise.all(this.db.tables.map((table) => table.clear()));
      await this.putRows(snapshot);
      // Throwing here, inside the transaction, brings the old data back.
      const counts = await Promise.all(this.db.tables.map(async (table) => [table.name, await table.count()] as const));
      if (counts.some(([name, count]) => count !== snapshot[name as keyof Snapshot].length))
        throw new Error('The phone did not keep everything, so nothing was replaced.');
      return ids;
    }));
    const kept = new Set(snapshot.workouts.map(({ id }) => id));
    this.tell({ workouts: 'all', deleted: before.filter((id) => !kept.has(id)) });
  }

  private tell(touched: Touched) {
    this.listeners.forEach((listener) => listener(touched));
  }

  private async write({ put = {}, remove = {} }: Change) {
    if (remove.sets) await this.db.sets.bulkDelete(remove.sets);
    if (remove.workouts) await this.db.workouts.bulkDelete(remove.workouts);
    await this.putRows(put);
  }

  private async rowsOf(workoutIds: string[]): Promise<Snapshot> {
    const [library, workouts, sets] = await Promise.all([
      this.readLibrary(), this.db.workouts.bulkGet(workoutIds), this.db.sets.where('workoutId').anyOf(workoutIds).toArray(),
    ]);
    return { ...library, workouts: workouts.filter((workout) => workout !== undefined), sets };
  }

  private async putRows({ gyms, exercises, stations, goals, workouts, sets }: Partial<Snapshot>) {
    if (gyms) await this.db.gyms.bulkPut(gyms);
    if (exercises) await this.db.exercises.bulkPut(exercises);
    if (stations) await this.db.stations.bulkPut(stations);
    if (goals) await this.db.goals.bulkPut(goals);
    if (workouts) await this.db.workouts.bulkPut(workouts);
    if (sets) await this.db.sets.bulkPut(sets);
  }

  private async readLibrary(): Promise<Library> {
    const [gyms, exercises, stations, goals] = await Promise.all(
      [this.db.gyms.toArray(), this.db.exercises.toArray(), this.db.stations.toArray(), this.db.goals.toArray()],
    );
    return { gyms, exercises, stations, goals };
  }

  private ofStation(stationId: string) {
    return this.db.sets.where('[stationId+at]').between([stationId, Dexie.minKey], [stationId, Dexie.maxKey]);
  }

  private async latestOf(stationId: string): Promise<WorkSet[]> {
    const last = await this.ofStation(stationId).last();
    if (!last) return [];
    const found: WorkSet[] = [];
    // The sets of one workout lie next to each other, as time only moves forward.
    await this.ofStation(stationId).reverse().until((set) => set.workoutId !== last.workoutId).each((set) => found.push(set));
    return found.reverse();
  }

  private use<T>(work: () => Promise<T>): Promise<T> {
    return this.open().then(() => retryIfLost(this.db, work));
  }

  private async open() {
    if (!this.db.isOpen()) await this.db.open();
  }

  /** Dexie runs the query again only when a write lands in what it read. */
  private watch<T>(query: () => Promise<T>): Watch<T> {
    return (onData, onError) => {
      let subscription: { unsubscribe: () => void } | undefined;
      let stopped = false;
      // Opened first, because liveQuery keeps quiet about a database that will not open.
      this.open().then(() => {
        if (!stopped) subscription = liveQuery(() => retryIfLost(this.db, query)).subscribe({ next: onData, error: onError });
      }).catch(onError);
      return () => {
        stopped = true;
        subscription?.unsubscribe();
      };
    };
  }
}
