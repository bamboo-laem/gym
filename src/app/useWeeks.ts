import { useMemo } from 'react';
import { addDays, startOfWeek, type WeekStart } from '../domain/localDate';
import { weeksOf, type Week, type WeekSet } from '../domain/week';
import { useServices, useTraining } from './TrainingContext';
import { useToday } from './useToday';
import { useWatch } from './useWatch';

const MONDAY: WeekStart = 1;

/** The last weeks, oldest first, ending with this one. Undefined while loading. */
export function useWeeks(count: number): Week[] | undefined {
  const { repository } = useServices();
  const { workouts, stations, exerciseOf } = useTraining();
  const today = useToday();
  const from = addDays(startOfWeek(today, MONDAY), -7 * (count - 1));
  const watch = useMemo(() => repository.watchSince(new Date(`${from}T00:00`).getTime()), [repository, from]);
  const sets = useWatch(watch);
  return useMemo(() => {
    if (!sets) return undefined;
    const dates = new Map(workouts.map(({ id, date }) => [id, date]));
    const known = sets.flatMap(({ workoutId, stationId, weight, reps, unit }): WeekSet[] => {
      const date = dates.get(workoutId);
      const station = stations.get(stationId);
      return date && station ? [{ date, muscle: exerciseOf(station).muscle, kg: unit === 'kg' ? weight * reps : 0 }] : [];
    });
    return weeksOf(known, today, count, MONDAY);
  }, [sets, workouts, stations, exerciseOf, today, count]);
}
