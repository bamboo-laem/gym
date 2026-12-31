import { useState } from 'react';
import { useServices, useTraining } from '../../app/TrainingContext';
import { useWeeks } from '../../app/useWeeks';
import { NumberSheet } from '../../components/NumberSheet';
import { MUSCLE_NAMES, num, plural, shortDate } from '../../components/text';
import { addDays } from '../../domain/localDate';
import { MUSCLES, type Muscle } from '../../domain/training';
import { goalFor } from '../../domain/week';
import { WeightLifted } from './WeightLifted';
import styles from './WeekPage.module.css';

const WEEKS = 8;
const MOST_SETS = 99;

/** How much was done this week for each muscle, and how much is left. */
export function WeekPage() {
  const { service, run } = useServices();
  const { library } = useTraining();
  const weeks = useWeeks(WEEKS);
  const [changing, setChanging] = useState<Muscle | null>(null);
  if (!weeks) return null;

  const now = weeks.at(-1)!;
  const rows = MUSCLES.map((muscle) => ({ muscle, done: now.sets[muscle], goal: goalFor(muscle, library.goals, weeks) }));
  const done = rows.reduce((sum, row) => sum + row.done, 0);
  const left = rows.reduce((sum, row) => sum + Math.max(0, row.goal - row.done), 0);

  return (
    <div className="page">
      <header className="title">
        <h1>This week</h1>
        <span className={styles.dates}>{shortDate(now.start)} to {shortDate(addDays(now.start, 6))}</span>
      </header>
      <p className={styles.sum}>{plural(done, 'set')} done, {left ? `${num(left)} to go` : 'and every goal reached'}</p>
      <ul className={`group ${styles.muscles}`}>
        {rows.map(({ muscle, done: sets, goal }) => (
          <li key={muscle}>
            <button type="button" className={styles.muscle} onClick={() => setChanging(muscle)} aria-label={`${MUSCLE_NAMES[muscle]}: ${sets} of ${plural(goal, 'set')}. Change the goal`}>
              <span className={styles.name}>{MUSCLE_NAMES[muscle]}</span>
              <span className={styles.count}><b>{sets}</b> of {goal}</span>
              <span className={styles.left}>{sets >= goal ? (goal ? 'Done' : 'No goal') : `${goal - sets} to go`}</span>
              <span className={styles.bar}><span style={{ width: `${goal ? Math.min(1, sets / goal) * 100 : 0}%` }} /></span>
            </button>
          </li>
        ))}
      </ul>
      <p className={`muted ${styles.note}`}>Goals start from your usual week. Tap a muscle to set your own.</p>
      <WeightLifted weeks={weeks} />
      {changing && (
        <NumberSheet title={`${MUSCLE_NAMES[changing]} each week`} action="Set this goal" onClose={() => setChanging(null)}
          fields={[{ label: 'Sets', value: rows.find(({ muscle }) => muscle === changing)!.goal, min: 0, max: MOST_SETS }]}
          onDone={([sets]) => run(service.setGoal(changing, sets!))} />
      )}
    </div>
  );
}
