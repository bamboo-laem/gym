import type { Session } from './session';
import { REPS, type WorkSet } from './training';

type Lifted = Pick<WorkSet, 'weight' | 'reps'>;

/** The set to compare with: last time's at the same weight, and the same turn at that weight. */
export function matchingSet(weight: number, today: readonly Lifted[], last: Session | undefined): WorkSet | undefined {
  const then = last?.sets.filter((set) => set.weight === weight) ?? [];
  const turn = today.filter((set) => set.weight === weight).length;
  return then[Math.min(turn, then.length - 1)];
}

/** What to offer before anything is chosen: the set done at this point last time, or else the one just done. */
export function suggestSet(today: readonly Lifted[], last: Session | undefined): Lifted | undefined {
  const { weight, reps } = last?.sets[today.length] ?? today.at(-1) ?? last?.sets.at(-1) ?? {};
  return weight === undefined || reps === undefined ? undefined : { weight, reps };
}

export type Aim =
  | { kind: 'first' }
  | { kind: 'newWeight' }
  | { kind: 'moreReps'; last: number; aim: number }
  | { kind: 'moreWeight'; last: number };

export function aimFor(weight: number, today: readonly Lifted[], last: Session | undefined): Aim {
  if (!last) return { kind: 'first' };
  const then = matchingSet(weight, today, last);
  if (!then) return { kind: 'newWeight' };
  return then.reps >= REPS.to ? { kind: 'moreWeight', last: then.reps } : { kind: 'moreReps', last: then.reps, aim: then.reps + 1 };
}
