import { ChevronLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useServices, useTraining } from '../../app/TrainingContext';
import { useWatch } from '../../app/useWatch';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { EditSetSheet } from '../../components/EditSetSheet';
import { SetList } from '../../components/SetList';
import { placeOf } from '../../components/stationText';
import { plural, totalText } from '../../components/text';
import { formatDate } from '../../domain/localDate';
import { measureOf, totalOf } from '../../domain/session';
import type { WorkSet } from '../../domain/training';
import { byStation, isFresh } from '../../domain/workout';
import { workoutName } from '../../domain/workoutName';
import styles from './PastWorkoutPage.module.css';

export function PastWorkoutPage() {
  const { workoutId = '' } = useParams();
  const { repository, service, run } = useServices();
  const { workouts, gyms, stations, exerciseOf, minute } = useTraining();
  const navigate = useNavigate();
  const watch = useMemo(() => repository.watchWorkout(workoutId), [repository, workoutId]);
  const sets = useWatch(watch);
  const [editing, setEditing] = useState<WorkSet | null>(null);
  const [deleting, setDeleting] = useState(false);
  const workout = workouts.find(({ id }) => id === workoutId);

  if (!workout || sets?.length === 0) return <Navigate to="/history" replace />;
  if (!sets) return null;
  const exercises = byStation(sets).flatMap(({ stationId, sets: own }) => {
    const station = stations.get(stationId);
    return station ? [{ station, exercise: exerciseOf(station), sets: own }] : [];
  });
  const kg = totalOf(sets, 'kg');
  // Finished by mistake, or not really over.
  const canContinue = workouts[0] === workout && workout.finishedAt !== null && isFresh(sets.at(-1)!.at, minute);

  return (
    <div className="page">
      <header className={styles.head}>
        <button type="button" className={styles.back} aria-label="Back" onClick={() => void navigate(-1)}><ChevronLeft size={24} strokeWidth={1.75} aria-hidden /></button>
        <h1>{workoutName(exercises.flatMap(({ exercise, sets: own }) => own.map(() => exercise.muscle)))}</h1>
      </header>
      <p className={styles.sum}>{formatDate(workout.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <p className={styles.sum}>{gyms.get(workout.gymId)?.name}, {plural(sets.length, 'set')}{kg > 0 && `, ${totalText(kg, 'kg')}`}</p>
      {exercises.map(({ station, exercise, sets: own }) => {
        const measure = measureOf(own);
        return (
          <section key={station.id}>
            <h2 className="label">{exercise.name}</h2>
            <div className="group">
              <p className={styles.total}><span>{placeOf(station, exercise, gyms)}</span><span>{totalText(totalOf(own, measure), measure)}</span></p>
              <SetList sets={own} onEdit={setEditing} />
            </div>
          </section>
        );
      })}
      <div className={styles.actions}>
        {canContinue && <button type="button" className="button" onClick={() => void run(service.reopenWorkout(workout)).then((worked) => { if (worked) void navigate('/'); })}>Continue this workout</button>}
        <button type="button" className="button danger" onClick={() => setDeleting(true)}>Delete this workout</button>
      </div>
      {editing && <EditSetSheet set={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmSheet title="Delete this workout?" action="Delete" onClose={() => setDeleting(false)}
          onConfirm={() => run(service.deleteWorkout(workout, sets), 'Workout deleted', () => service.putBackWorkout(workout, sets))}>
          Its {plural(sets.length, 'set')} will also leave your progress. A safety copy is made first, and you can undo it.
        </ConfirmSheet>
      )}
    </div>
  );
}
