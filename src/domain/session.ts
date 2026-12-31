import { groupBy } from './groupBy';
import type { WorkSet } from './training';

/** The sets of one workout on one station, in the order they were done. */
export interface Session {
  workoutId: string;
  at: number;
  sets: WorkSet[];
}

/** Oldest first. Two workouts on one day stay two sessions. */
export function sessionsOf(sets: readonly WorkSet[]): Session[] {
  return [...groupBy(sets, (set) => set.workoutId)]
    .map(([workoutId, list]) => {
      const inOrder = list.sort((a, b) => a.at - b.at);
      return { workoutId, at: inOrder[0]!.at, sets: inOrder };
    })
    .sort((a, b) => a.at - b.at);
}

/** How the amount of work is counted. Numbers on a machine are not kilograms, and body weight is not logged, so those count reps. */
export type Measure = 'kg' | 'reps';

export const measureOf = (sets: readonly WorkSet[]): Measure =>
  sets.some((set) => set.unit === 'kg' && set.weight > 0) ? 'kg' : 'reps';

export const totalOf = (sets: readonly WorkSet[], measure: Measure) =>
  round(sets.reduce((sum, { weight, reps, unit }) => sum + (measure === 'reps' ? reps : unit === 'kg' ? weight * reps : 0), 0));

/** Weights are typed with at most two decimals. Sums of them drift without this. */
export const round = (value: number) => Math.round(value * 100) / 100;
