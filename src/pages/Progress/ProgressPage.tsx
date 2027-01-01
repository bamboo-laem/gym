import { ChevronLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useServices, useTraining } from '../../app/TrainingContext';
import { useWatch } from '../../app/useWatch';
import { placeOf } from '../../components/stationText';
import { sessionsOf, type Session } from '../../domain/session';
import type { Station } from '../../domain/training';
import { ProgressList } from './ProgressList';
import styles from './ProgressPage.module.css';
import { Strength } from './Strength';
import { WeightAndReps } from './WeightAndReps';

const VIEWS = [['strength', 'Strength'], ['reps', 'Weight and reps']] as const;

/** All exercises, or the charts of one. */
export function ProgressPage() {
  const { stationId } = useParams();
  const { repository } = useServices();
  const { stations } = useTraining();
  const latest = useWatch(repository.watchLatest);
  const known = latest?.flatMap((sets) => {
    const station = stations.get(sets[0]!.stationId);
    return station ? [{ station, at: sets.at(-1)!.at }] : [];
  });
  if (!known) return null;
  if (!known.length) {
    return (
      <div className="page">
        <header className="title"><h1>Progress</h1></header>
        <p className={styles.empty}>Your strength and your reps at each weight show up here after your first set.</p>
        <Link to="/" className="button primary">Start a workout</Link>
      </div>
    );
  }
  const chosen = known.find(({ station }) => station.id === stationId)?.station;
  return chosen ? <StationProgress key={chosen.id} station={chosen} /> : <ProgressList stations={known} />;
}

function StationProgress({ station }: { station: Station }) {
  const { repository } = useServices();
  const { exerciseOf, gyms } = useTraining();
  const [view, setView] = useState<(typeof VIEWS)[number][0]>('strength');
  const watch = useMemo(() => repository.watchStation(station.id), [repository, station.id]);
  const sets = useWatch(watch);
  const sessions = useMemo((): Session[] | undefined => sets && sessionsOf(sets), [sets]);
  const exercise = exerciseOf(station);

  return (
    <div className="page">
      <header className="title">
        <Link to="/progress" className={styles.back} aria-label="Back to all exercises"><ChevronLeft size={24} strokeWidth={1.75} aria-hidden /></Link>
        <h1 className={styles.name}>{exercise.name}</h1>
        <span className={styles.place}>{placeOf(station, exercise, gyms)}</span>
      </header>
      <div className={styles.views} role="group" aria-label="View">
        {VIEWS.map(([id, label]) => <button key={id} type="button" aria-pressed={id === view} onClick={() => setView(id)}>{label}</button>)}
      </div>
      {!!sessions?.length && (view === 'strength'
        ? <Strength sessions={sessions} unit={station.unit} />
        : <WeightAndReps sessions={sessions} unit={station.unit} />)}
    </div>
  );
}
