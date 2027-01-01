import { ChevronDown, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useServices, useTraining } from '../../app/TrainingContext';
import { useToday } from '../../app/useToday';
import { useWatch } from '../../app/useWatch';
import { Drawing } from '../../components/Drawing';
import { MachineSheet } from '../../components/MachineSheet';
import { Row } from '../../components/Row';
import { SearchField } from '../../components/SearchField';
import { Tappable } from '../../components/Tappable';
import { ago, dayOf, EQUIPMENT_NAMES, MUSCLE_NAMES, plural, setText, totalText } from '../../components/text';
import { isSameName, searchExercises } from '../../domain/catalog';
import { exercisesIn, type ExerciseHere } from '../../domain/exerciseList';
import { measureOf, totalOf } from '../../domain/session';
import { isFreeWeight, MUSCLES, type Exercise, type Muscle, type Workout, type WorkSet } from '../../domain/training';
import { byStation } from '../../domain/workout';
import { ChangeGymSheet } from './ChangeGymSheet';
import { NewExerciseSheet } from './NewExerciseSheet';
import styles from './PickExercise.module.css';

type Open = { kind: 'gym' } | { kind: 'new' } | { kind: 'machine'; exercise: Exercise };

export function PickExercise({ workout, sets }: { workout: Workout; sets: WorkSet[] }) {
  const { repository, service, run } = useServices();
  const { library, exercises, exerciseOf, stations, gyms } = useTraining();
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const latest = useWatch(repository.watchLatest);

  const done = byStation(sets);
  const lists = useMemo(() => {
    if (!latest) return undefined;
    const { recent, others } = exercisesIn(workout.gymId, exercises, library.stations, latest);
    const today = new Set(byStation(sets).map(({ stationId }) => stations.get(stationId)?.exerciseId));
    const searching = typed.trim() !== '';
    const keep = (list: ExerciseHere[]) => list.filter(({ exercise }) => searching || muscle === null || exercise.muscle === muscle);
    const found = new Set(searchExercises(exercises, typed));
    return searching
      ? { recent: [...recent, ...others].filter(({ exercise }) => found.has(exercise)), others: [] }
      : { recent: keep(recent).filter(({ exercise }) => !today.has(exercise.id)), others: keep(others) };
  }, [latest, workout.gymId, exercises, library.stations, sets, stations, typed, muscle]);

  const log = (stationId: string) => void navigate(`/log/${stationId}`);
  async function pick(exercise: Exercise) {
    if (isFreeWeight(exercise.equipment)) {
      const made = service.freeStation(exercise, library);
      if (await run(made)) log((await made).id);
      return;
    }
    const here = library.stations.filter((station) => station.exerciseId === exercise.id && station.gymId === workout.gymId);
    if (here.length === 1) log(here[0]!.id);
    else setOpen({ kind: 'machine', exercise });
  }

  const searching = typed.trim() !== '';
  const nothing = lists && !lists.recent.length && !lists.others.length;
  const known = exercises.some(({ name }) => isSameName(name, typed));

  return (
    <div className="page">
      <header className="title">
        <h1>{sets.length ? 'What’s next?' : 'What’s first?'}</h1>
        <button type="button" className={styles.gym} aria-label={`Gym: ${gyms.get(workout.gymId)?.name ?? ''}. Change`} onClick={() => setOpen({ kind: 'gym' })}>
          <span>{gyms.get(workout.gymId)?.name}</span><ChevronDown size={16} aria-hidden />
        </button>
      </header>

      <SearchField label="Find an exercise" value={typed} onChange={setTyped} />

      {!searching && (
        <div className={styles.muscles} role="group" aria-label="Muscles">
          {[null, ...MUSCLES].map((one) => (
            <button key={one ?? 'all'} type="button" aria-pressed={one === muscle} onClick={() => setMuscle(one)}>{one ? MUSCLE_NAMES[one] : 'All'}</button>
          ))}
        </div>
      )}

      {!searching && done.length > 0 && (
        <section aria-labelledby="done-today">
          <h2 className="label" id="done-today">Done today</h2>
          <div className="group">{done.map(({ stationId, sets: own }) => {
            const station = stations.get(stationId);
            const measure = measureOf(own);
            return station && (
              <Row key={stationId} title={exerciseOf(station).name} detail={`${plural(own.length, 'set')}, ${totalText(totalOf(own, measure), measure)}`} end={<Tappable text="Add a set" />}
                onClick={() => log(stationId)} />
            );
          })}</div>
          <button type="button" className={`button ${styles.finish}`} onClick={() => void finish()}>Finish workout</button>
        </section>
      )}

      {lists && lists.recent.length > 0 && (
        <>
          <h2 className="label">{searching ? `${lists.recent.length} found` : 'Your recent ones'}</h2>
          <div className="group"><Exercises list={lists.recent} onPick={(exercise) => void pick(exercise)} /></div>
        </>
      )}
      {lists && lists.others.length > 0 && (
        <>
          <h2 className="label">{lists.recent.length || done.length ? 'More exercises' : 'Pick your first exercise'}</h2>
          <div className="group"><Exercises list={lists.others} onPick={(exercise) => void pick(exercise)} /></div>
        </>
      )}
      {searching && nothing && <p className={styles.nothing}>Nothing is called that yet.</p>}
      {lists && !(searching && known) && (
        <button type="button" className="plus" onClick={() => setOpen({ kind: 'new' })}>
          <Plus size={22} strokeWidth={1.75} aria-hidden /><span className={styles.wrap}>{searching ? `Add “${typed.trim()}” as a new one` : 'Add your own exercise'}</span>
        </button>
      )}
      {!sets.length && !searching && <button type="button" className={`button ${styles.cancel}`} onClick={() => void run(service.finishWorkout(workout, 0))}>Not training after all</button>}

      {open?.kind === 'gym' && <ChangeGymSheet workout={workout} onClose={() => setOpen(null)} />}
      {open?.kind === 'new' && <NewExerciseSheet name={typed.trim()} onClose={() => setOpen(null)} onAdded={(exercise) => { setOpen(null); void pick(exercise); }} />}
      {open?.kind === 'machine' && <MachineSheet exercise={open.exercise} gymId={workout.gymId} onClose={() => setOpen(null)} onPick={(station) => log(station.id)} />}
    </div>
  );

  async function finish() {
    await run(service.finishWorkout(workout, sets.length), 'Workout finished', () => service.reopenWorkout(workout));
  }
}

function Exercises({ list, onPick }: { list: ExerciseHere[]; onPick: (exercise: Exercise) => void }) {
  const today = useToday();
  return list.map(({ exercise, last }) => (
    <Row key={exercise.id} title={exercise.name} drawing={<Drawing of={exercise.equipment} />} onClick={() => onPick(exercise)}
      detail={last ? setText(last) : EQUIPMENT_NAMES[exercise.equipment]} end={last && ago(dayOf(last.at), today)} />
  ));
}
