import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useServices, useTraining } from '../../app/TrainingContext';
import { useToday } from '../../app/useToday';
import { useWatch } from '../../app/useWatch';
import { SearchField } from '../../components/SearchField';
import { ago, dayOf } from '../../components/text';
import { searchExercises } from '../../domain/catalog';
import { sessionsOf } from '../../domain/session';
import { directionOf, strengthPoints, trendOf, type Direction } from '../../domain/strength';
import type { Station } from '../../domain/training';
import styles from './ProgressList.module.css';
import { Sparkline } from './Sparkline';
import { maxText, SHOWN } from './strengthText';
import { useSeen } from './useSeen';

/** Short. The charts of the exercise say how certain it is. */
const WORDS: Record<Direction, string> = { rising: '▲ Rising', probablyRising: '▲ Rising', unclear: 'Steady', probablyFalling: '▼ Falling', falling: '▼ Falling' };

/** Every exercise that was ever done, the last one first, and where each is going. */
export function ProgressList({ stations }: { stations: { station: Station; at: number }[] }) {
  const { exerciseOf } = useTraining();
  const [typed, setTyped] = useState('');
  const found = searchExercises(stations.map((one) => ({ ...one, name: exerciseOf(one.station).name })), typed);
  return (
    <div className="page">
      <header className="title"><h1>Progress</h1></header>
      <SearchField label="Find an exercise" value={typed} onChange={setTyped} />
      <h2 className="label">{typed.trim() ? `${found.length} found` : 'Most recent first'}</h2>
      {found.length > 0 && <div className="group">{found.map(({ station, at }) => <StationRow key={station.id} station={station} at={at} />)}</div>}
    </div>
  );
}

function StationRow({ station, at }: { station: Station; at: number }) {
  const { repository } = useServices();
  const { exerciseOf, gyms } = useTraining();
  const today = useToday();
  const navigate = useNavigate();
  const [row, isSeen] = useSeen<HTMLButtonElement>();
  const watch = useMemo(() => (isSeen ? repository.watchStation(station.id) : null), [repository, station.id, isSeen]);
  const sets = useWatch(watch);
  const exercise = exerciseOf(station);
  const points = useMemo(() => sets && strengthPoints(sessionsOf(sets).slice(-SHOWN)), [sets]);
  const trend = points && trendOf(points);
  const direction = trend && directionOf(trend);

  return (
    <button ref={row} type="button" className={styles.row} onClick={() => void navigate(`/progress/${station.id}`)}>
      <span className={styles.what}>
        <span className={styles.name}>{exercise.name}</span>
        {station.gymId !== null && <span className={styles.quiet}>{[gyms.get(station.gymId)?.name, station.name].filter(Boolean).join(', ')}</span>}
        <span className={styles.quiet}>{points?.length ? maxText(points.at(-1)!, station.unit) : ' '}</span>
      </span>
      {points && points.length > 1 && <Sparkline values={points.map(({ value }) => value)} isRising={direction === 'rising' || direction === 'probablyRising'} />}
      <span className={styles.end}>
        <b>{points && (direction ? WORDS[direction] : 'Too early')}</b>
        <span className={styles.quiet}>{ago(dayOf(at), today)}</span>
      </span>
    </button>
  );
}
