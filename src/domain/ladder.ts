import type { Session } from './session';

/** One weight, with the most reps ever done at it. */
export interface Step {
  weight: number;
  best: number;
}

/** Every weight ever used, from light to heavy. */
export function ladderOf(sessions: readonly Session[]): Step[] {
  const best = new Map<number, number>();
  for (const { sets } of sessions) for (const { weight, reps } of sets) best.set(weight, Math.max(best.get(weight) ?? 0, reps));
  return [...best].map(([weight, reps]) => ({ weight, best: reps })).sort((a, b) => a.weight - b.weight);
}

export interface RepsPoint {
  at: number;
  /** Every set at that weight, in order. */
  reps: number[];
  best: number;
}

/** The sessions that used one weight, oldest first. */
export function repsAt(weight: number, sessions: readonly Session[]): RepsPoint[] {
  return sessions.flatMap(({ at, sets }) => {
    const reps = sets.filter((set) => set.weight === weight).map((set) => set.reps);
    return reps.length ? [{ at, reps, best: Math.max(...reps) }] : [];
  });
}

/** The weight being worked on: the heaviest of the latest session that was not just a try. */
export function workingWeight(sessions: readonly Session[]): number | undefined {
  const sets = sessions.at(-1)?.sets ?? [];
  const serious = sets.filter((set) => set.reps >= 5);
  const weights = (serious.length ? serious : sets).map((set) => set.weight);
  return weights.length ? Math.max(...weights) : undefined;
}
