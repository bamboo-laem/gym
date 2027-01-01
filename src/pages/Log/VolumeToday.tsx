import { useToday } from '../../app/useToday';
import { dayText, num, totalText } from '../../components/text';
import { totalOf, type Measure, type Session } from '../../domain/session';
import { leadOf } from '../../domain/stairs';
import type { WorkSet } from '../../domain/training';
import { Stairs } from './Stairs';
import styles from './VolumeToday.module.css';

interface Props {
  today: WorkSet[];
  last: Session | undefined;
  measure: Measure;
  onCopy: (set: WorkSet) => void;
}

/** The work done so far on this exercise, against last time after as many sets. */
export function VolumeToday({ today, last, measure, onCopy }: Props) {
  const date = useToday();
  const total = totalOf(today, measure);
  const unit = measure === 'kg' ? 'kg' : total === 1 ? 'rep' : 'reps';
  return (
    <>
      <p className={styles.total}>{num(total)}<small>{unit} today</small></p>
      <p className={styles.compared}>
        {last && (today.length
          ? <Lead by={leadOf(today, last, measure)} sets={today.length} ofLast={last.sets.length} measure={measure} />
          : `${totalText(totalOf(last.sets, measure), measure)} last time, ${dayText(last.at, date).replace('Today', 'earlier today')}`)}
      </p>
      <Stairs today={today} last={last} measure={measure} onCopy={onCopy} />
    </>
  );
}

function Lead({ by, sets, ofLast, measure }: { by: number; sets: number; ofLast: number; measure: Measure }) {
  const after = sets > ofLast ? '' : ` after ${sets} ${sets === 1 ? 'set' : 'sets'}`;
  if (by === 0) return <>Same as last time{after}</>;
  return <><b>{by > 0 ? '▲' : '▼'} {totalText(Math.abs(by), measure)}</b> {by > 0 ? 'ahead of' : 'behind'} last time{after}</>;
}
