import { workingWeight } from './ladder';
import { totalOf, type Measure, type Session } from './session';

export interface Comparison {
  kind: 'heaviest' | 'repsAt' | 'mostReps' | 'total';
  /** Only for repsAt. */
  weight?: number;
  /** Null when there is nothing to compare with. */
  before: number | null;
  now: number;
}

const most = (values: number[]) => (values.length ? Math.max(...values) : null);

/** What changed between two workouts on one station. */
export function compare(before: Session, now: Session, measure: Measure): Comparison[] {
  const total: Comparison = { kind: 'total', before: totalOf(before.sets, measure), now: totalOf(now.sets, measure) };
  const heaviest = ({ sets }: Session) => Math.max(...sets.map((set) => set.weight));
  if (heaviest(before) === 0 && heaviest(now) === 0) {
    const reps = ({ sets }: Session) => Math.max(...sets.map((set) => set.reps));
    return [{ kind: 'mostReps', before: reps(before), now: reps(now) }, total];
  }
  const weight = workingWeight([now])!;
  const repsAt = ({ sets }: Session) => most(sets.filter((set) => set.weight === weight).map((set) => set.reps));
  return [
    { kind: 'heaviest', before: heaviest(before), now: heaviest(now) },
    { kind: 'repsAt', weight, before: repsAt(before), now: repsAt(now)! },
    total,
  ];
}
