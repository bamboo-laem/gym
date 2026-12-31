import { useToday } from '../../app/useToday';
import { dayOf, num, shortDate, totalText } from '../../components/text';
import { totalOf, type Measure, type Session } from '../../domain/session';
import styles from './VolumeChart.module.css';

interface Props {
  /** Earlier workouts, oldest first. Only the last few are drawn. */
  past: Session[];
  total: number;
  measure: Measure;
}

const SHOWN = 4;
/** Room above the tallest bar for its number. */
const FILL = 0.98;
/** Above this share of last time, the block would cover the label. */
const ROOM_FOR_LABEL = 0.86;

/** Today's work as one large block that grows with each set, against last time and the workouts before it. */
export function VolumeChart({ past, total, measure }: Props) {
  const today = useToday();
  const bars = past.slice(-SHOWN).map(({ workoutId, at, sets }) => ({ id: workoutId, at, total: totalOf(sets, measure) }));
  const last = bars.at(-1);
  const top = Math.max(total, ...bars.map((bar) => bar.total), 1) / FILL;
  const height = (value: number) => `${(value / top) * 100}%`;
  const more = last && total - last.total;
  const compared = more === undefined ? 'Your first time' : more === 0 ? 'Same as last time' : `${more > 0 ? '▲' : '▼'} ${totalText(Math.abs(more), measure)} ${more > 0 ? 'higher' : 'lower'}`;
  const spoken = `${totalText(total, measure)} today. ${last ? `Last time ${totalText(last.total, measure)}.` : 'Your first time.'}`;

  const words = (
    <div className={styles.words}>
      <b>{num(total)}</b>
      <span>{measure === 'kg' ? 'kg today' : total === 1 ? 'rep today' : 'reps today'}</span>
      <strong>{compared}</strong>
    </div>
  );

  return (
    <div className={styles.chart} role="img" aria-label={spoken}>
      {bars.map((bar) => (
        <div key={bar.id} className={bar === last ? styles.last : styles.old}>
          <div className={styles.bar} style={{ height: height(bar.total) }}>
            <span className={styles.day}>{dayOf(bar.at) === today ? 'Earlier' : shortDate(dayOf(bar.at))}</span>
          </div>
          <span className={styles.total} style={{ bottom: `calc(${height(bar.total)} + 4px)` }}>{num(bar.total)}</span>
        </div>
      ))}
      <div className={styles.today}>
        {last && <div className={styles.room} style={{ height: height(last.total) }}>{total < last.total * ROOM_FOR_LABEL && <span>Last time</span>}</div>}
        {words}
        {/* The same words again in the dark ink of the block, which cuts them off at its edge. So they can be read at any height. */}
        <div className={styles.block} style={{ height: height(total) }}>{words}</div>
        {last && <div className={styles.mark} data-over={total > last.total || undefined} style={{ bottom: height(last.total) }} />}
      </div>
    </div>
  );
}
