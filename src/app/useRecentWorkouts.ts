import { useMemo } from 'react';
import { groupBy } from '../domain/groupBy';
import type { Workout, WorkSet } from '../domain/training';
import { useServices, useTraining } from './TrainingContext';
import { useWatch } from './useWatch';

export interface WorkoutWithSets {
  workout: Workout;
  sets: WorkSet[];
}

/** The newest workouts that have sets, newest first. Undefined while loading. */
export function useRecentWorkouts(count: number): WorkoutWithSets[] | undefined {
  const { repository } = useServices();
  const { workouts, active } = useTraining();
  // One extra at the most is without sets: the one that has just been started.
  const wanted = useMemo(() => workouts.filter(({ id }) => id !== active?.workout.id || active.sets.length).slice(0, count), [workouts, active, count]);
  const from = wanted.at(-1)?.startedAt;
  const watch = useMemo(() => (from === undefined ? null : repository.watchSince(from)), [repository, from]);
  const sets = useWatch(watch);
  return useMemo(() => {
    if (from === undefined) return [];
    if (!sets) return undefined;
    const byWorkout = groupBy([...sets].sort((a, b) => a.at - b.at), (set) => set.workoutId);
    return wanted.flatMap((workout) => {
      const own = byWorkout.get(workout.id);
      return own ? [{ workout, sets: own }] : [];
    });
  }, [from, sets, wanted]);
}
