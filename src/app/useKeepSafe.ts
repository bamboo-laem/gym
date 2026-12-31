import { useEffect } from 'react';
import { useServices, useTrainingIfLoaded } from './TrainingContext';
import { useToday } from './useToday';

/** Long enough for the first screen to have loaded. */
const COPY_DELAY_MS = 5000;

/** Makes the daily safety copy. For the top of the app. */
export function useKeepSafe() {
  const { safety } = useServices();
  const today = useToday();
  const hasWorkouts = (useTrainingIfLoaded()?.workouts.length ?? 0) > 0;
  useEffect(() => {
    if (!hasWorkouts) return;
    const copy = () => void safety.copyOnceADay().catch(console.error);
    const timer = setTimeout(copy, COPY_DELAY_MS);
    // For someone who never keeps the app open that long.
    const onHide = () => { if (document.hidden) copy(); };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [hasWorkouts, today, safety]);
}
