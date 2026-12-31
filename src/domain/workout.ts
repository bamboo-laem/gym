import { groupBy } from './groupBy';
import type { WorkSet, Workout } from './training';

/** After this long without a set, a workout that was never finished counts as over. */
export const IDLE_MS = 4 * 60 * 60 * 1000;

/** Whether a workout could still be going on, by the time of its last set. */
export const isFresh = (lastAt: number, now: number) => now - lastAt < IDLE_MS;

/** The workout that is going on, if there is one. */
export function activeWorkout(workouts: readonly Workout[], lastSetAt: ReadonlyMap<string, number>, now: number): Workout | undefined {
  const newest = workouts.reduce<Workout | undefined>((a, b) => (a && a.startedAt >= b.startedAt ? a : b), undefined);
  if (!newest || newest.finishedAt !== null) return undefined;
  return isFresh(lastSetAt.get(newest.id) ?? newest.startedAt, now) ? newest : undefined;
}

/** The stations of a workout in the order they were first used, each with its sets. */
export function byStation(sets: readonly WorkSet[]): { stationId: string; sets: WorkSet[] }[] {
  const inOrder = [...sets].sort((a, b) => a.at - b.at);
  return [...groupBy(inOrder, (set) => set.stationId)].map(([stationId, own]) => ({ stationId, sets: own }));
}
