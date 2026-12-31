import type { Exercise, Goal, Gym, Station, Workout, WorkSet } from '../domain/training';

/** What the user has named and set up. Small, so it is always loaded whole. */
export interface Library {
  gyms: Gym[];
  /** The user's own exercises. The ones everyone has are in the catalog. */
  exercises: Exercise[];
  stations: Station[];
  goals: Goal[];
}

/** Everything the user has made. */
export interface Snapshot extends Library {
  workouts: Workout[];
  sets: WorkSet[];
}

/** Rows to write and ids to delete, all at once. Writing the same change twice ends the same as once. */
export interface Change {
  put?: Partial<Snapshot>;
  remove?: { workouts?: string[]; sets?: string[] };
}

/** What a change touched. */
export interface Touched {
  /** The workouts that are new or different, or whose sets are. */
  workouts: string[] | 'all';
  /** The workouts that the user deleted. */
  deleted: string[];
}

/** Watches call onData now and after each change to what they cover. Call the function they return to stop. */
export type Watch<T> = (onData: (data: T) => void, onError: (error: unknown) => void) => () => void;

/** Where training is kept: on the phone. Watches are narrow, so that logging a set does not reload years of history. */
export interface GymRepository {
  watchLibrary: Watch<Library>;
  /** Newest first. */
  watchWorkouts: Watch<Workout[]>;
  /** For each station that was used, the sets of its latest workout. The most recent station comes first. */
  watchLatest: Watch<WorkSet[][]>;
  /** Every set of one station. */
  watchStation(stationId: string): Watch<WorkSet[]>;
  watchWorkout(workoutId: string): Watch<WorkSet[]>;
  /** Every set logged at or after a moment. */
  watchSince(at: number): Watch<WorkSet[]>;

  /** All or nothing. */
  save(change: Change): Promise<void>;
  /** Loads the whole history. Only for backups and safety copies. */
  readAll(): Promise<Snapshot>;
  /** The library, and these workouts with their sets. */
  readSome(workoutIds: string[]): Promise<Snapshot>;
  /** Reads the same and saves what `decide` makes of it, with nothing in between. For news from elsewhere, so onChange stays quiet. */
  update(workoutIds: string[], decide: (now: Snapshot) => Change): Promise<void>;
  /** Hears of everything that the user changes. Call the function it returns to stop. */
  onChange(listener: (touched: Touched) => void): () => void;
  /** Replaces everything or, if any of it fails, nothing. */
  replaceAll(snapshot: Snapshot): Promise<void>;
}

export type CopyReason = 'daily' | 'delete' | 'restore' | 'upgrade';

export interface CopyInfo {
  id: number;
  /** ISO time. */
  madeAt: string;
  /** What was about to happen. */
  reason: CopyReason;
  workouts: number;
  sets: number;
}

/** A backup file kept on the device. Being text, it can still be read when the saved fields change. */
export type SafetyCopy = Omit<CopyInfo, 'id'> & { text: string };

/** Where safety copies are kept, apart from the training so that one fault cannot take both. */
export interface SafetyCopies {
  /** Newest first. */
  list(): Promise<CopyInfo[]>;
  readText(id: number): Promise<string>;
  /** Also drops the copies that copiesToDrop names, in the same transaction. */
  save(copy: SafetyCopy): Promise<void>;
}
