import { totalOf, type Measure, type Session } from './session';
import type { WorkSet } from './training';

/** One set as a step that starts where the one before it ended. */
export interface Step {
  set: WorkSet;
  from: number;
  size: number;
}

export function stairsOf(sets: readonly WorkSet[], measure: Measure): Step[] {
  return sets.map((set, i) => ({ set, from: totalOf(sets.slice(0, i), measure), size: totalOf([set], measure) }));
}

/** How far today is ahead of last time after the same number of sets. */
export const leadOf = (today: readonly WorkSet[], last: Session, measure: Measure) =>
  totalOf([...today, ...last.sets.slice(0, today.length).map((set) => ({ ...set, reps: -set.reps }))], measure);

/** The steps that fit, from the first one shown. The next set is always among them, with one after it if there is one. */
export const firstShown = (count: number, done: number, room: number) => Math.max(0, Math.min(count - room, done + 2 - room));
