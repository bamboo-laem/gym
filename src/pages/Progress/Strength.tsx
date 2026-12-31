import { useToday } from '../../app/useToday';
import { changeText, dayText, num } from '../../components/text';
import type { Session } from '../../domain/session';
import { directionOf, strengthPoints, trendOf, type Direction } from '../../domain/strength';
import type { Unit } from '../../domain/training';
import { ComparisonTable } from './ComparisonTable';
import styles from './Strength.module.css';
import { StrengthChart } from './StrengthChart';

/** More than this and the points run into each other. Older workouts are in History. */
const SHOWN = 12;

const WORDS: Record<Direction, (workouts: number) => string> = {
  rising: (n) => `Rising, over ${n} workouts`,
  probablyRising: (n) => `Probably rising, but not certain with ${n} workouts`,
  unclear: (n) => `Too close to call with ${n} workouts`,
  probablyFalling: (n) => `Probably falling, but not certain with ${n} workouts`,
  falling: (n) => `Falling, over ${n} workouts`,
};
const tenth = (value: number) => Math.round(value * 10) / 10;

export function Strength({ sessions, unit }: { sessions: Session[]; unit: Unit }) {
  const today = useToday();
  const shown = sessions.slice(-SHOWN);
  const points = strengthPoints(shown);
  const trend = trendOf(points);
  const loaded = sessions.some(({ sets }) => sets.some((set) => set.weight > 0));
  const first = points[0]!;
  const last = points.at(-1)!;
  const before = points.at(-2);
  const measure = loaded ? (unit === 'kg' ? ' kg' : '') : ' reps';
  const since = (point: { at: number; value: number }) => `${changeText(tenth(last.value - point.value))} since ${dayText(point.at, today).replace('Today', 'earlier today')}`;
  const changes = [before, points.length > 2 ? first : undefined].flatMap((point) => (point ? since(point) : [])).join(', ');

  return (
    <>
      <h2 className={styles.now}>
        {loaded ? `About ${unit === 'kg' ? `${num(Math.round(last.value))} kg` : `number ${num(tenth(last.value))}`} for one rep` : `${num(last.value)} reps in your best set`}
      </h2>
      <p className={styles.changes}>{loaded && 'Estimate. '}{changes || 'Do it again to see a change.'}</p>
      <StrengthChart points={points} trend={trend} loaded={loaded} />
      {trend ? (
        <>
          <h3 className={styles.trend}>Trend: {trend.perMonth < 0 ? '−' : '+'}{num(tenth(Math.abs(trend.perMonth)))} ± {num(tenth(trend.error))}{measure} a month</h3>
          <p className="muted">{WORDS[directionOf(trend)](points.length)}</p>
        </>
      ) : <p className="muted">A trend shows after 3 workouts over at least 2 weeks.</p>}
      {shown.length > 1 && <ComparisonTable before={shown.at(-2)!} now={shown.at(-1)!} unit={unit} />}
    </>
  );
}
