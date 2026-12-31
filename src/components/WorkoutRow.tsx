import { useTraining } from '../app/TrainingContext';
import type { WorkoutWithSets } from '../app/useRecentWorkouts';
import { byStation } from '../domain/workout';
import { workoutName } from '../domain/workoutName';
import { Drawing } from './Drawing';
import { Row } from './Row';
import { plural } from './text';

interface Props extends WorkoutWithSets {
  detail?: string;
  end: string;
  onClick: () => void;
}

/** A finished workout, named after what it trained and drawn as its first exercise. */
export function WorkoutRow({ sets, detail, end, onClick }: Props) {
  const { stations, exerciseOf } = useTraining();
  const exerciseIn = (stationId: string) => {
    const station = stations.get(stationId);
    return station && exerciseOf(station);
  };
  const done = byStation(sets);
  const muscles = sets.flatMap(({ stationId }) => exerciseIn(stationId)?.muscle ?? []);
  return (
    <Row title={workoutName(muscles)} detail={detail ?? plural(done.length, 'exercise')} end={end} onClick={onClick}
      drawing={<Drawing of={exerciseIn(done[0]!.stationId)?.equipment ?? 'machine'} />} />
  );
}
