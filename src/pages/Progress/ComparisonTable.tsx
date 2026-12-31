import { useToday } from '../../app/useToday';
import { changeText, dayText, num, weightText } from '../../components/text';
import { compare, type Comparison } from '../../domain/compare';
import { measureOf, round, type Session } from '../../domain/session';
import type { Unit } from '../../domain/training';
import styles from './ComparisonTable.module.css';

/** The last workout beside the one before it. */
export function ComparisonTable({ before, now, unit }: { before: Session; now: Session; unit: Unit }) {
  const today = useToday();
  const measure = measureOf([...before.sets, ...now.sets]);
  const names: Record<Comparison['kind'], (row: Comparison) => string> = {
    heaviest: () => (unit === 'kg' ? 'Heaviest, kg' : 'Highest number'),
    repsAt: ({ weight }) => `Reps at ${weightText(weight!, unit).replace('Number', 'number')}`,
    mostReps: () => 'Most reps',
    total: () => (measure === 'kg' ? 'Total, kg' : 'Total reps'),
  };
  const [then, last] = [dayText(before.at, today), dayText(now.at, today)];
  return (
    <table className={styles.table}>
      <thead><tr><td /><th scope="col">{then === last ? 'Before' : then}</th><th scope="col">{last}</th><th scope="col">Change</th></tr></thead>
      <tbody>
        {compare(before, now, measure).map((row) => (
          <tr key={row.kind}>
            <th scope="row">{names[row.kind](row)}</th>
            <td>{row.before === null ? '–' : num(row.before)}</td>
            <td>{num(row.now)}</td>
            <td>{row.before === null ? 'New' : changeText(round(row.now - row.before))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
