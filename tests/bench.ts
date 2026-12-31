import { sessionsOf } from '../src/domain/session';
import type { WorkSet } from '../src/domain/training';

/** Made-up bench press workouts, as weight and reps. */
const LOG: [day: string, sets: [number, number][]][] = [
  ['2026-03-10', [[55, 9], [50, 8], [50, 8], [45, 6]]],
  ['2026-04-20', [[45, 10], [55, 10], [55, 5], [25, 10]]],
  ['2026-05-30', [[25, 10], [45, 10], [65, 2], [65, 1], [55, 6], [55, 4]]],
  ['2026-07-25', [[25, 10], [45, 10], [65, 4], [55, 11], [55, 9]]],
  ['2026-08-20', [[25, 10], [45, 10], [55, 11], [55, 11]]],
];

export const setOf = (weight: number, reps: number, over: Partial<WorkSet> = {}): WorkSet =>
  ({ id: `${Math.random()}`, workoutId: 'w', stationId: 's', unit: 'kg', at: 0, weight, reps, ...over });

export const benchSets = LOG.flatMap(([day, sets]) =>
  sets.map(([weight, reps], i) => setOf(weight, reps, { workoutId: day, at: Date.parse(`${day}T18:00:00Z`) + i * 60_000 })));
export const bench = sessionsOf(benchSets);
