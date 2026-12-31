import { allExercises, isSameName } from '../domain/catalog';
import { localDateOf } from '../domain/localDate';
import {
  isFreeWeight, MAX_REPS, MAX_WEIGHT, type Equipment, type Exercise, type Gym, type Muscle, type Station, type Unit, type Workout, type WorkSet,
} from '../domain/training';
import type { GymRepository, Library } from './ports';
import type { SafetyService } from './safetyService';

function cleanName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (!clean) throw new Error('Type a name first.');
  return clean;
}

function check({ weight, reps }: Pick<WorkSet, 'weight' | 'reps'>) {
  if (!(weight >= 0 && weight <= MAX_WEIGHT)) throw new Error(`Weight can be from 0 to ${MAX_WEIGHT}.`);
  if (!Number.isInteger(reps) || reps < 1 || reps > MAX_REPS) throw new Error(`Reps can be from 1 to ${MAX_REPS}.`);
}

/** What the user can do. Each is one save, so that it happens whole or not at all. */
export class TrainingService {
  private lastAt = 0;

  constructor(
    private readonly repository: GymRepository,
    private readonly safety: SafetyService,
    private readonly newId: () => string,
    private readonly now: () => number = Date.now,
  ) {}

  async addGym(name: string, { gyms }: Library): Promise<Gym> {
    const clean = cleanName(name);
    const same = gyms.find((gym) => isSameName(gym.name, clean));
    if (same) return same;
    const gym = { id: this.newId(), name: clean };
    await this.repository.save({ put: { gyms: [gym] } });
    return gym;
  }

  async renameGym(gym: Gym, name: string) {
    await this.repository.save({ put: { gyms: [{ ...gym, name: cleanName(name) }] } });
  }

  /** Resolves to the exercise of that name if there is one already. */
  async addExercise(name: string, muscle: Muscle, equipment: Equipment, { exercises }: Library): Promise<Exercise> {
    const clean = cleanName(name);
    const same = allExercises(exercises).find((exercise) => isSameName(exercise.name, clean));
    if (same) return same;
    const exercise = { id: this.newId(), name: clean, muscle, equipment };
    await this.repository.save({ put: { exercises: [exercise] } });
    return exercise;
  }

  /** The one station of a free weight, made the first time it is used. Its id is the same on every phone, so that a shared backup has one. */
  async freeStation(exercise: Exercise, { stations }: Library): Promise<Station> {
    if (!isFreeWeight(exercise.equipment)) throw new Error('This exercise needs a machine.');
    const existing = stations.find((station) => station.exerciseId === exercise.id);
    if (existing) return existing;
    const station: Station = { id: `free-${exercise.id}`, exerciseId: exercise.id, gymId: null, name: '', unit: 'kg' };
    await this.repository.save({ put: { stations: [station] } });
    return station;
  }

  async addMachine(exercise: Exercise, gymId: string, unit: Unit, name: string): Promise<Station> {
    const station: Station = { id: this.newId(), exerciseId: exercise.id, gymId, name: name.trim(), unit };
    await this.repository.save({ put: { stations: [station] } });
    return station;
  }

  /** Finishes a workout that is still open, and leaves nothing behind of one without sets. */
  async startWorkout(gymId: string, open: { workout: Workout; sets: number } | undefined): Promise<Workout> {
    const now = this.now();
    const workout: Workout = { id: this.newId(), gymId, date: localDateOf(new Date(now)), startedAt: now, finishedAt: null };
    const old = open && (open.sets === 0
      ? { remove: { workouts: [open.workout.id] } }
      : { before: { ...open.workout, finishedAt: now } });
    await this.repository.save({
      put: { workouts: old?.before ? [old.before, workout] : [workout] },
      ...(old?.remove && { remove: old.remove }),
    });
    return workout;
  }

  async finishWorkout(workout: Workout, sets: number) {
    if (sets === 0) await this.repository.save({ remove: { workouts: [workout.id] } });
    else await this.repository.save({ put: { workouts: [{ ...workout, finishedAt: this.now() }] } });
  }

  async reopenWorkout(workout: Workout) {
    await this.repository.save({ put: { workouts: [{ ...workout, finishedAt: null }] } });
  }

  /** Before the first set, someone may notice that they picked the wrong gym. */
  async changeGym(workout: Workout, gymId: string) {
    await this.repository.save({ put: { workouts: [{ ...workout, gymId }] } });
  }

  async logSet(workoutId: string, station: Station, weight: number, reps: number): Promise<WorkSet> {
    check({ weight, reps });
    // Two sets never share a moment, because their order comes from it.
    this.lastAt = Math.max(this.now(), this.lastAt + 1);
    const set: WorkSet = { id: this.newId(), workoutId, stationId: station.id, weight, unit: station.unit, reps, at: this.lastAt };
    await this.repository.save({ put: { sets: [set] } });
    return set;
  }

  async changeSet(set: WorkSet, weight: number, reps: number) {
    check({ weight, reps });
    await this.repository.save({ put: { sets: [{ ...set, weight, reps }] } });
  }

  async removeSet(set: WorkSet) {
    await this.repository.save({ remove: { sets: [set.id] } });
  }

  async putBackSet(set: WorkSet) {
    await this.repository.save({ put: { sets: [set] } });
  }

  /** A safety copy is made first. */
  async deleteWorkout(workout: Workout, sets: readonly WorkSet[]) {
    await this.safety.copyNow('delete');
    await this.repository.save({ remove: { workouts: [workout.id], sets: sets.map((set) => set.id) } });
  }

  async putBackWorkout(workout: Workout, sets: WorkSet[]) {
    await this.repository.save({ put: { workouts: [workout], sets } });
  }

  async setGoal(muscle: Muscle, sets: number) {
    await this.repository.save({ put: { goals: [{ muscle, sets: Math.max(0, Math.round(sets)) }] } });
  }
}
