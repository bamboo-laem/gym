import { useToday } from '../../app/useToday';
import { dayText } from '../../components/text';
import { useWidth } from '../../components/useWidth';
import type { RepsPoint } from '../../domain/ladder';
import { labelsThatFit } from '../../domain/scale';
import { REPS } from '../../domain/training';
import styles from './chart.module.css';

const HEIGHT = 224;
const TOP = 26;
const BOTTOM = 62;
const SIDE = 14;
/** Room at the end for the next goal. */
const NEXT = 52;

/** The best reps of each workout at one weight, on the way to 12, with the next goal as an open dot. */
export function RepsChart({ points }: { points: RepsPoint[] }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const today = useToday();
  const from = points[0]!.at;
  const last = points.at(-1)!;
  const bests = points.map(({ best }) => best);
  const high = Math.max(REPS.to, ...bests);
  const low = Math.min(REPS.from, ...bests) - 1;
  const goal = last.best < REPS.to ? last.best + 1 : null;
  const end = width - SIDE - (goal === null ? 6 : NEXT);
  const x = (at: number) => (from === last.at ? end : SIDE + ((at - from) / (last.at - from)) * (end - SIDE));
  const y = (reps: number) => TOP + ((high - reps) / (high - low)) * (HEIGHT - TOP - BOTTOM);
  const xs = points.map(({ at }) => x(at));
  const order = [points.length - 1, 0, ...[...points.keys()].reverse()];
  const named = labelsThatFit(xs, 22, order);
  const dated = labelsThatFit(xs, 64, order);

  return (
    <div ref={box} className={styles.box} style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" className={styles.chart}
          aria-label={`${points.map(({ at, best }) => `${dayText(at, today)}: ${best}`).join(', ')}${goal === null ? '' : `. Next goal: ${goal}`}`}>
          <path className={styles.goal} d={`M0 ${y(REPS.to)}H${width}`} />
          <text className={`${styles.strong} ${styles.halo}`} x="0" y={y(REPS.to) - 9}>{REPS.to} reps: time to add weight</text>
          <path className={styles.line} d={`M${points.map(({ at, best }) => `${x(at)} ${y(best)}`).join('L')}`} />
          {goal !== null && (
            <>
              <path className={styles.toNext} d={`M${end} ${y(last.best)}L${width - SIDE} ${y(goal)}`} />
              <circle className={styles.next} cx={width - SIDE} cy={y(goal)} r="7.5" />
              <text className={styles.strong} x={width - SIDE} y={y(goal) + 26} textAnchor="middle">{goal}</text>
              <text x={width} y={HEIGHT - 12} textAnchor="end">Next</text>
            </>
          )}
          {points.map(({ at, best }, i) => (
            <g key={at} className={at === last.at ? styles.chosen : undefined}>
              <circle className={at === last.at ? styles.now : styles.dot} cx={x(at)} cy={y(best)} r={at === last.at ? 7 : 4.5} />
              {named.has(i) && <text className={`${styles.strong} ${styles.halo}`} x={x(at)} y={y(best) + 26} textAnchor="middle">{best}</text>}
              {dated.has(i) && <text x={i === 0 && points.length > 1 ? 0 : x(at)} y={HEIGHT - 12} textAnchor={i === 0 && points.length > 1 ? 'start' : 'middle'}>{dayText(at, today)}</text>}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
