import { ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useServices, useTraining } from '../../app/TrainingContext';
import { useWatch } from '../../app/useWatch';
import { placeOf } from '../../components/stationText';
import { sessionsOf, type Session } from '../../domain/session';
import type { Station } from '../../domain/training';
import styles from './ProgressPage.module.css';
import { StationSheet } from './StationSheet';
import { Strength } from './Strength';
import { WeightAndReps } from './WeightAndReps';

const VIEWS = [['strength', 'Strength'], ['reps', 'Weight and reps']] as const;

/** One exercise at a time, starting with the last one that was done. */
export function ProgressPage() {
  const { stationId } = useParams();
  const { repository } = useServices();
  const { stations } = useTraining();
  const latest = useWatch(repository.watchLatest);
  const known = latest?.flatMap((sets) => stations.get(sets[0]!.stationId) ?? []);
  const station = known?.find(({ id }) => id === stationId) ?? known?.[0];
  if (!known) return null;
  if (!station) {
    return (
      <div className="page">
        <header className="title"><h1>Progress</h1></header>
        <p className={styles.empty}>Your strength and your reps at each weight show up here after your first set.</p>
        <Link to="/" className="button primary">Start a workout</Link>
      </div>
    );
  }
  return <StationProgress key={station.id} station={station} all={known} />;
}

function StationProgress({ station, all }: { station: Station; all: Station[] }) {
  const { repository } = useServices();
  const { exerciseOf, gyms } = useTraining();
  const navigate = useNavigate();
  const [view, setView] = useState<(typeof VIEWS)[number][0]>('strength');
  const [picking, setPicking] = useState(false);
  const watch = useMemo(() => repository.watchStation(station.id), [repository, station.id]);
  const sets = useWatch(watch);
  const sessions = useMemo((): Session[] | undefined => sets && sessionsOf(sets), [sets]);
  const exercise = exerciseOf(station);

  return (
    <div className="page">
      <header className="title">
        <h1><button type="button" className={styles.name} onClick={() => setPicking(true)}>{exercise.name}<ChevronDown size={20} aria-label="Change exercise" /></button></h1>
        <span className={styles.place}>{placeOf(station, exercise, gyms)}</span>
      </header>
      <div className={styles.views} role="group" aria-label="View">
        {VIEWS.map(([id, label]) => <button key={id} type="button" aria-pressed={id === view} onClick={() => setView(id)}>{label}</button>)}
      </div>
      {!!sessions?.length && (view === 'strength'
        ? <Strength sessions={sessions} unit={station.unit} />
        : <WeightAndReps sessions={sessions} unit={station.unit} />)}
      {picking && <StationSheet stations={all} current={station.id} onClose={() => setPicking(false)} onPick={(id) => void navigate(`/progress/${id}`, { replace: true })} />}
    </div>
  );
}
