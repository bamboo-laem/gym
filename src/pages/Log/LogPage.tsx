import { useMemo } from 'react';
import { useParams } from 'react-router';
import { useServices, useTraining } from '../../app/TrainingContext';
import { useWatch } from '../../app/useWatch';
import { sessionsOf } from '../../domain/session';
import { LogSets } from './LogSets';
import { NotThere } from './NotThere';

/** Waits for the history of the station, because the first weight offered comes from it. */
export function LogPage() {
  const { stationId = '' } = useParams();
  const { repository } = useServices();
  const { active, stations } = useTraining();
  const station = stations.get(stationId);
  const watch = useMemo(() => repository.watchStation(stationId), [repository, stationId]);
  const sets = useWatch(watch);
  const latest = useWatch(repository.watchLatest);
  const workoutId = active?.workout.id;
  const past = useMemo(() => sets && sessionsOf(sets.filter((set) => set.workoutId !== workoutId)), [sets, workoutId]);

  if (!active || !station) return <NotThere />;
  if (!past || !latest) return null;
  const neighbours = latest.filter(([first]) => {
    const other = stations.get(first!.stationId);
    return other && other.id !== station.id && other.gymId === station.gymId && other.unit === station.unit;
  });
  return <LogSets key={station.id} station={station} workout={active.workout} past={past} neighbours={neighbours} today={active.sets.filter((set) => set.stationId === station.id)} />;
}
