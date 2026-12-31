import { useTraining } from '../../app/TrainingContext';
import { PickExercise } from './PickExercise';
import { StartWorkout } from './StartWorkout';

/** Asks for the gym first, and then for one exercise after another. */
export function WorkoutPage() {
  const { active } = useTraining();
  return active ? <PickExercise key={active.workout.id} {...active} /> : <StartWorkout />;
}
