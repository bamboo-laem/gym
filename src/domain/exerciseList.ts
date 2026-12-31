import type { Exercise, Station, WorkSet } from './training';
import { groupBy } from './groupBy';
import { bestSet } from './strength';

/** An exercise as it stands in one gym. */
export interface ExerciseHere {
  exercise: Exercise;
  /** What it can be done on here, the last used first. */
  stations: Station[];
  /** The best set of the last time here. Undefined if it was never done here. */
  last: WorkSet | undefined;
}

/** Splits all exercises into the ones done in this gym, newest first, and the rest. Free weights belong to every gym. */
export function exercisesIn(
  gymId: string, exercises: readonly Exercise[], stations: readonly Station[], latest: readonly (readonly WorkSet[])[],
): { recent: ExerciseHere[]; others: ExerciseHere[] } {
  const lastSets = new Map(latest.map((sets) => [sets[0]!.stationId, sets]));
  const lastAt = (station: Station) => lastSets.get(station.id)?.at(-1)?.at ?? 0;
  const byExercise = groupBy(
    stations.filter((station) => station.gymId === null || station.gymId === gymId),
    (station) => station.exerciseId,
  );
  const here = exercises.map((exercise): ExerciseHere & { at: number } => {
    const own = (byExercise.get(exercise.id) ?? []).sort((a, b) => lastAt(b) - lastAt(a));
    const sets = own[0] && lastSets.get(own[0].id);
    return { exercise, stations: own, last: sets && bestSet(sets), at: own[0] ? lastAt(own[0]) : 0 };
  });
  return {
    recent: here.filter(({ at }) => at > 0).sort((a, b) => b.at - a.at),
    others: here.filter(({ at }) => at === 0),
  };
}
