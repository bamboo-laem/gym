import type { Session } from './session';
import type { WorkSet } from './training';

/**
 * What could be lifted once, estimated with Epley's formula. It is most accurate up to about 10 reps, and assumes
 * that few were left. An estimate, so it is always shown as one.
 */
export const oneRep = ({ weight, reps }: Pick<WorkSet, 'weight' | 'reps'>) => (reps === 1 ? weight : weight * (1 + reps / 30));

/** The set with the highest estimate. Without any weight, the one with the most reps. */
export function bestSet(sets: readonly WorkSet[]): WorkSet {
  const [first, ...rest] = sets;
  if (!first) throw new Error('There is no best of no sets.');
  return rest.reduce((best, set) => {
    const gain = oneRep(set) - oneRep(best);
    return gain > 0 || (gain === 0 && set.reps > best.reps) ? set : best;
  }, first);
}

export interface StrengthPoint {
  at: number;
  best: WorkSet;
  /** Estimated one rep, or the most reps when nothing was ever loaded. */
  value: number;
}

export function strengthPoints(sessions: readonly Session[]): StrengthPoint[] {
  const loaded = sessions.some(({ sets }) => sets.some((set) => set.weight > 0));
  return sessions.map(({ at, sets }) => {
    const best = bestSet(sets);
    return { at, best, value: loaded ? oneRep(best) : best.reps };
  });
}

const MS_PER_MONTH = 86_400_000 * 30.44;

export interface Trend {
  perMonth: number;
  /** The standard error of perMonth. */
  error: number;
  valueAt: (at: number) => number;
  /** The standard error of the line itself at a moment. */
  errorAt: (at: number) => number;
}

/** A change per month means nothing over a few days. */
const SHORTEST_MONTHS = 14 / 30.44;

/** A straight line through the points by least squares. Null with fewer than three, as two always fit exactly. */
export function trendOf(points: readonly { at: number; value: number }[]): Trend | null {
  const n = points.length;
  if (n < 3) return null;
  const origin = points[0]!.at;
  const xs = points.map(({ at }) => (at - origin) / MS_PER_MONTH);
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = points.reduce((a, { value }) => a + value, 0) / n;
  const spread = xs.reduce((a, x) => a + (x - meanX) ** 2, 0);
  if (Math.max(...xs) < SHORTEST_MONTHS) return null;
  const perMonth = points.reduce((a, { value }, i) => a + (xs[i]! - meanX) * (value - meanY), 0) / spread;
  const lineAt = (x: number) => meanY + perMonth * (x - meanX);
  const variance = points.reduce((a, { value }, i) => a + (value - lineAt(xs[i]!)) ** 2, 0) / (n - 2);
  const x = (at: number) => (at - origin) / MS_PER_MONTH;
  return {
    perMonth,
    error: Math.sqrt(variance / spread),
    valueAt: (at) => lineAt(x(at)),
    errorAt: (at) => Math.sqrt(variance * (1 / n + (x(at) - meanX) ** 2 / spread)),
  };
}

export type Direction = 'rising' | 'probablyRising' | 'unclear' | 'probablyFalling' | 'falling';

/** How sure the trend is: beyond two standard errors it is taken as real, beyond one as probable. */
export function directionOf({ perMonth, error }: Pick<Trend, 'perMonth' | 'error'>): Direction {
  const size = Math.abs(perMonth);
  if (size === 0 || size <= error) return 'unclear';
  if (size > 2 * error) return perMonth > 0 ? 'rising' : 'falling';
  return perMonth > 0 ? 'probablyRising' : 'probablyFalling';
}
