import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTraining } from '../../app/TrainingContext';
import { useRecentWorkouts } from '../../app/useRecentWorkouts';
import { useToday } from '../../app/useToday';
import { plural } from '../../components/text';
import { WorkoutRow } from '../../components/WorkoutRow';
import { groupBy } from '../../domain/groupBy';
import { formatDate, startOfMonth } from '../../domain/localDate';
import { byStation } from '../../domain/workout';
import styles from './HistoryPage.module.css';

const PAGE = 30;

export function HistoryPage() {
  const { workouts, gyms } = useTraining();
  const today = useToday();
  const navigate = useNavigate();
  const [count, setCount] = useState(PAGE);
  const recent = useRecentWorkouts(count);
  if (!recent) return null;
  const months = groupBy(recent, ({ workout }) => startOfMonth(workout.date));

  return (
    <div className="page">
      <header className="title"><h1>History</h1></header>
      {!recent.length && (
        <>
          <p className={styles.empty}>Each workout is kept here, with every set you did.</p>
          <Link to="/" className="button primary">Start a workout</Link>
        </>
      )}
      {[...months].map(([month, list]) => (
        <section key={month}>
          <h2 className="label">{formatDate(month, { month: 'long', year: 'numeric' })}</h2>
          <div className="group">
            {list.map((one) => (
              <WorkoutRow key={one.workout.id} {...one}
                detail={`${gyms.get(one.workout.gymId)?.name ?? 'Unknown gym'}, ${plural(byStation(one.sets).length, 'exercise')}`}
                end={one.workout.date === today ? 'Today' : formatDate(one.workout.date, { weekday: 'short', day: 'numeric' })}
                onClick={() => void navigate(`/history/${one.workout.id}`)} />
            ))}
          </div>
        </section>
      ))}
      {workouts.length > count && <button type="button" className={`button ${styles.more}`} onClick={() => setCount(count + PAGE)}>Show earlier workouts</button>}
      <div className={styles.end} />
    </div>
  );
}
