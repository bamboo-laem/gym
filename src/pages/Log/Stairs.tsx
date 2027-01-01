import type { CSSProperties } from 'react';
import { num, setText } from '../../components/text';
import type { Measure, Session } from '../../domain/session';
import { firstShown, stairsOf, type Step } from '../../domain/stairs';
import type { WorkSet } from '../../domain/training';
import styles from './Stairs.module.css';

interface Props {
  today: WorkSet[];
  last: Session | undefined;
  measure: Measure;
  /** A set of last time was tapped, to do the same. */
  onCopy: (set: WorkSet) => void;
}

/** Fewer sets than this would make the steps too wide. */
const FEWEST = 4;
const MOST = 8;
/** With more steps than this, weight and reps stand under each other. */
const WIDE = 5;

/** Each set climbs from the one before. What is still to come is drawn as last time's steps, with their numbers, and the row below keeps all of those. */
export function Stairs({ today, last, measure, onCopy }: Props) {
  const done = stairsOf(today, measure);
  const then = stairsOf(last?.sets ?? [], measure);
  const count = Math.max(done.length, then.length, FEWEST);
  const columns = Math.min(count, MOST);
  const first = firstShown(count, done.length, columns);
  const shown = Array.from({ length: columns }, (_, i) => first + i);
  const top = Math.max(...[done.at(-1), then.at(-1)].map((step) => (step ? step.from + step.size : 0)), 1);
  const share = (value: number) => `${(value / top) * 100}%`;
  const grid = { '--columns': columns } as CSSProperties;
  const isNarrow = columns > WIDE || undefined;

  const block = (step: Step, look: string) => (
    <div className={`${styles.step} ${look}`} style={{ bottom: share(step.from), height: share(step.size) }}>
      <SetNumbers set={step.set} />
    </div>
  );

  return (
    <>
      <div className={styles.stairs} style={grid} data-narrow={isNarrow} role="img" aria-label={today.length ? `Sets today: ${today.map(setText).join(', ')}` : 'No sets yet'}>
        {shown.map((i) => (
          <div key={i} className={styles.column}>
            {done[i] && <div className={styles.under} style={{ height: share(done[i].from) }} />}
            {done[i] ? block(done[i], styles.done!) : then[i] && block(then[i], i === done.length ? styles.next! : styles.later!)}
          </div>
        ))}
      </div>
      {last && (
        <>
          <p className={styles.label} id="last-sets">Last time. Tap one to copy it</p>
          <ol className={styles.row} style={grid} data-narrow={isNarrow} aria-labelledby="last-sets">
            {shown.map((i) => then[i] && <li key={i} aria-current={i === done.length || undefined}><button type="button" aria-label={`Copy ${setText(then[i].set)}`} onClick={() => onCopy(then[i]!.set)}><SetNumbers set={then[i].set} /></button></li>)}
          </ol>
        </>
      )}
    </>
  );
}

const SetNumbers = ({ set: { weight, reps } }: { set: WorkSet }) => (
  <span className={styles.numbers}>{weight > 0 && <span>{num(weight)}</span>}<span>{weight > 0 ? `× ${reps}` : reps}</span></span>
);
