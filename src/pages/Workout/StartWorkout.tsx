import { Plus, Settings } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useServices, useTraining } from '../../app/TrainingContext';
import { useRecentWorkouts } from '../../app/useRecentWorkouts';
import { useToday } from '../../app/useToday';
import { Drawing } from '../../components/Drawing';
import { Row } from '../../components/Row';
import { ago } from '../../components/text';
import { WorkoutRow } from '../../components/WorkoutRow';
import { GymSheet } from './GymSheet';
import styles from './StartWorkout.module.css';
import { Welcome } from './Welcome';

const RECENT = 3;

export function StartWorkout() {
  const { service, run } = useServices();
  const { library, workouts, open } = useTraining();
  const today = useToday();
  const navigate = useNavigate();
  const recent = useRecentWorkouts(RECENT);
  const [adding, setAdding] = useState(false);
  const start = (gymId: string) => run(service.startWorkout(gymId, open));

  const lastAt = new Map(library.gyms.map((gym) => [gym.id, workouts.find(({ gymId }) => gymId === gym.id)?.date]));
  const [first, ...others] = library.gyms.toSorted((a, b) => (lastAt.get(b.id) ?? '').localeCompare(lastAt.get(a.id) ?? ''));
  const when = (gymId: string) => {
    const date = lastAt.get(gymId);
    return date ? ago(date, today) : 'New';
  };

  return (
    <div className="page">
      <header className="title">
        <h1>{first ? 'Good to see you' : 'Welcome'}</h1>
        <Link to="/settings" className={styles.settings} aria-label="Settings"><Settings size={20} strokeWidth={1.75} aria-hidden /></Link>
      </header>
      <p className={styles.question}>{first ? 'Where are you training today?' : 'Where do you train? Each gym keeps its own machines and weights.'}</p>

      {first ? (
        <section className={styles.first} aria-label={first.name}>
          <div className={styles.name}>
            <div>
              <h2>{first.name}</h2>
              <p>{workouts.length ? (when(first.id) === 'New' ? 'Your first time here' : 'You were here last time') : 'Ready for your first workout'}</p>
            </div>
            <Drawing of="barbell" size={60} />
          </div>
          <button type="button" className={styles.start} onClick={() => void start(first.id)}>Start here</button>
        </section>
      ) : (
        <button type="button" className={`button primary ${styles.add}`} onClick={() => setAdding(true)}>Add your gym</button>
      )}

      {others.length > 0 && (
        <div className={`group ${styles.others}`}>
          {others.map((gym) => <Row key={gym.id} title={gym.name} end={when(gym.id)} onClick={() => void start(gym.id)} />)}
        </div>
      )}
      {first && <button type="button" className="plus" onClick={() => setAdding(true)}><Plus size={22} strokeWidth={1.75} aria-hidden />Somewhere new</button>}

      {!!recent?.length && (
        <>
          <h2 className="label">What you did last</h2>
          <div className="group">
            {recent.map((one) => (
              <WorkoutRow key={one.workout.id} {...one} end={ago(one.workout.date, today)} onClick={() => void navigate(`/history/${one.workout.id}`)} />
            ))}
          </div>
        </>
      )}
      {!first && <Welcome />}
      {adding && <GymSheet onClose={() => setAdding(false)} onChosen={(gym) => start(gym.id)} action="Start here" />}
    </div>
  );
}
