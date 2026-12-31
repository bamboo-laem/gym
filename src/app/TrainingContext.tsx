import { createContext, use, useCallback, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { GymRepository, Library } from '../application/ports';
import type { OnlineBackup } from '../application/online/onlineBackup';
import type { SafetyService } from '../application/safetyService';
import type { TrainingService } from '../application/trainingService';
import { useToast } from '../components/Toast';
import { allExercises } from '../domain/catalog';
import type { Exercise, Gym, Station, Workout, WorkSet } from '../domain/training';
import { activeWorkout } from '../domain/workout';
import { useOnlineRuns } from './useOnlineRuns';
import { useWatch } from './useWatch';

interface Services {
  repository: GymRepository;
  service: TrainingService;
  safety: SafetyService;
  /** Null in a build without a server, and then the app shows nothing about it. */
  online: OnlineBackup | null;
  /** Waits for a save and tells the user if it fails. Resolves to whether it worked. */
  run: (work: Promise<unknown>, done?: string, undo?: () => Promise<unknown>) => Promise<boolean>;
}

interface Training {
  library: Library;
  /** Every exercise there is, by name. */
  exercises: Exercise[];
  exerciseOf: (station: Station) => Exercise;
  stations: ReadonlyMap<string, Station>;
  gyms: ReadonlyMap<string, Gym>;
  /** Newest first. */
  workouts: Workout[];
  /** The time, to the minute. */
  minute: number;
  /** The workout going on now, with its sets so far. */
  active: { workout: Workout; sets: WorkSet[] } | undefined;
  /** The newest workout if nobody finished it, even when it has been left alone. */
  open: { workout: Workout; sets: number } | undefined;
}

const ServicesContext = createContext<Services | null>(null);
const TrainingContext = createContext<Training | undefined>(undefined);

/** A workout left alone ends by itself, so the time is looked at now and then, and when the app comes back. */
const TICK_MS = 60_000;
function subscribeToMinutes(onChange: () => void) {
  const timer = setInterval(onChange, TICK_MS);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onChange);
  };
}
const thisMinute = () => Math.floor(Date.now() / TICK_MS) * TICK_MS;

export function TrainingProvider({ repository, service, safety, online, children }: Omit<Services, 'run'> & { children: ReactNode }) {
  const toast = useToast();
  useOnlineRuns(online);
  const library = useWatch(repository.watchLibrary);
  const workouts = useWatch(repository.watchWorkouts);
  const minute = useSyncExternalStore(subscribeToMinutes, thisMinute);

  const newest = workouts?.[0];
  const openId = newest?.finishedAt === null ? newest.id : null;
  const watchOpen = useMemo(() => (openId === null ? null : repository.watchWorkout(openId)), [repository, openId]);
  const openSets = useWatch(watchOpen);

  const run = useCallback<Services['run']>(async (work, done, undo) => {
    const failed = (error: unknown) => {
      console.error(error);
      toast(`That was not saved. ${error instanceof Error ? error.message : 'Try again.'}`);
    };
    try {
      await work;
      if (done) toast(done, undo && (() => void undo().catch(failed)));
      return true;
    } catch (error) {
      failed(error);
      return false;
    }
  }, [toast]);

  const services = useMemo(() => ({ repository, service, safety, online, run }), [repository, service, safety, online, run]);

  const training = useMemo((): Training | undefined => {
    if (!library || !workouts || (openId !== null && !openSets)) return undefined;
    const exercises = allExercises(library.exercises);
    const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
    const last = openSets?.at(-1);
    const going = newest && activeWorkout([newest], new Map(last ? [[newest.id, last.at]] : []), minute);
    return {
      library, exercises, workouts, minute,
      // A phone with an older version of the app may not know an exercise yet.
      exerciseOf: ({ exerciseId }) => byId.get(exerciseId) ?? { id: exerciseId, name: 'Unknown exercise', muscle: 'core', equipment: 'machine' },
      stations: new Map(library.stations.map((station) => [station.id, station])),
      gyms: new Map(library.gyms.map((gym) => [gym.id, gym])),
      active: going && { workout: going, sets: openSets ?? [] },
      open: newest && openId !== null ? { workout: newest, sets: openSets?.length ?? 0 } : undefined,
    };
  }, [library, workouts, openId, openSets, newest, minute]);

  return (
    <ServicesContext value={services}>
      <TrainingContext value={training}>{children}</TrainingContext>
    </ServicesContext>
  );
}

export function useServices(): Services {
  const services = use(ServicesContext);
  if (!services) throw new Error('useServices needs a TrainingProvider above it.');
  return services;
}

/** Only for the shell, which waits for it. */
export const useTrainingIfLoaded = () => use(TrainingContext);

/** What the user has. The shell shows no screen before it is there. */
export function useTraining(): Training {
  const training = use(TrainingContext);
  if (!training) throw new Error('useTraining is for screens inside the shell.');
  return training;
}
