import { num, shortDate } from '../../components/text';
import type { Week } from '../../domain/week';
import styles from './WeightLifted.module.css';

/** 12,300 as 12.3k, to fit over a bar. */
const short = (kg: number) => (kg >= 1000 ? `${num(Math.round(kg / 100) / 10)}k` : num(Math.round(kg)));

/** All kilograms of each week, this week last. */
export function WeightLifted({ weeks }: { weeks: Week[] }) {
  const most = Math.max(...weeks.map(({ kg }) => kg));
  if (most === 0) return null;
  const now = weeks.at(-1)!;
  return (
    <section>
      <h2 className="label">Weight lifted each week, kg</h2>
      <ol className={styles.weeks}>
        {weeks.map(({ start, kg }) => (
          <li key={start} aria-label={`Week of ${shortDate(start)}: ${num(Math.round(kg))} kg`}>
            <div className={styles.space} aria-hidden>
              <span className={styles.kg}>{kg > 0 && short(kg)}</span>
              <div className={start === now.start ? styles.now : styles.bar} style={{ height: `${(kg / most) * 100}%` }} />
            </div>
            <span className={styles.day} aria-hidden>{start === now.start ? 'Now' : shortDate(start)}</span>
          </li>
        ))}
      </ol>
      <p className={`muted ${styles.note}`}>Machines with plain numbers count as sets above, but not as kg.</p>
    </section>
  );
}
