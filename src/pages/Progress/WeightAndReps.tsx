import { useState } from 'react';
import { useToday } from '../../app/useToday';
import { dayText, plural, weightText } from '../../components/text';
import { ladderOf, repsAt, workingWeight, type RepsPoint } from '../../domain/ladder';
import type { Session } from '../../domain/session';
import { REPS, type Unit } from '../../domain/training';
import { RepsChart } from './RepsChart';
import { Staircase } from './Staircase';
import styles from './WeightAndReps.module.css';

const SHOWN = 12;
const LISTED = 6;

export function WeightAndReps({ sessions, unit }: { sessions: Session[]; unit: Unit }) {
  const today = useToday();
  const [weight, setWeight] = useState(() => workingWeight(sessions)!);
  const ladder = ladderOf(sessions);
  // The weight may be gone after its last set was removed elsewhere.
  const shown = ladder.some((step) => step.weight === weight) ? weight : workingWeight(sessions)!;
  const points = repsAt(shown, sessions);
  const place = shown === 0 ? 'without weight' : `at ${weightText(shown, unit).replace('Number', 'number')}`;

  return (
    <>
      <Staircase steps={ladder} unit={unit} chosen={shown} onChoose={setWeight} />
      <h2 className={styles.now}>{plural(points.at(-1)!.best, 'rep')} {place}</h2>
      <p>{changeOf(points)}</p>
      <RepsChart key={shown} points={points.slice(-SHOWN)} />
      <div className={styles.head}><span>Recent workouts</span><span>Reps in each set {place}</span></div>
      <ul className={styles.list}>
        {points.slice(-LISTED).toReversed().map(({ at, reps }) => <li key={at}><span>{dayText(at, today)}</span><span>{reps.join(', ')}</span></li>)}
      </ul>
    </>
  );
}

function changeOf(points: RepsPoint[]): string {
  const { best } = points.at(-1)!;
  const before = points.at(-2)?.best;
  const change = before === undefined ? 'Your first time at this weight.'
    : best === before ? 'Same as last time.'
    : `${Math.abs(best - before)} ${best > before ? 'more' : 'fewer'} than last time.`;
  return `${change} ${best >= REPS.to ? 'Time to add weight.' : `Next goal: ${best + 1}`}`;
}
