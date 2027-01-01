import { ArrowRight, ChevronLeft, Ellipsis } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useServices, useTraining } from '../../app/TrainingContext';
import { saveSettings, useSettings } from '../../app/useSettings';
import { MachineSheet } from '../../components/MachineSheet';
import { NumberSheet } from '../../components/NumberSheet';
import { num, setText } from '../../components/text';
import { aimFor, suggestSet, type Aim } from '../../domain/nextSet';
import { measureOf, type Session } from '../../domain/session';
import { MAX_REPS, MAX_WEIGHT, type Equipment, type Station, type Workout, type WorkSet } from '../../domain/training';
import { repsAround, weightsAround } from '../../domain/wheel';
import styles from './LogSets.module.css';
import { OptionsSheet } from './OptionsSheet';
import { SetsSheet } from './SetsSheet';
import { StepSheet } from './StepSheet';
import { VolumeToday } from './VolumeToday';
import { Wheel } from './Wheel';

/** Where the wheels start on something that was never done. */
const FIRST: Record<Equipment, { weight: number; reps: number }> = {
  barbell: { weight: 20, reps: 10 }, dumbbell: { weight: 10, reps: 10 }, machine: { weight: 20, reps: 10 }, cable: { weight: 10, reps: 10 }, body: { weight: 0, reps: 10 },
};
const FIRST_NUMBER = 5;
const SAME_TAP_MS = 500;
const FIRST_STEP: Record<Equipment, number> = { barbell: 1.25, dumbbell: 1, machine: 1, cable: 1, body: 1 };

interface Props {
  station: Station;
  workout: Workout;
  /** Earlier workouts on this station, oldest first. */
  past: Session[];
  /** Sets of this workout, in order. */
  today: WorkSet[];
}

export function LogSets({ station, workout, past, today }: Props) {
  const { service, run } = useServices();
  const { exerciseOf } = useTraining();
  const { steps } = useSettings();
  const navigate = useNavigate();
  const { name, equipment } = exerciseOf(station);
  const last = past.at(-1);
  const step = steps[station.id] ?? FIRST_STEP[equipment];

  const [picked, setPicked] = useState(() => suggestSet(today, last) ?? { ...FIRST[equipment], ...(station.unit === 'number' && { weight: FIRST_NUMBER }) });
  // Changes when the wheels must move by themselves.
  const [turn, setTurn] = useState(0);
  const [open, setOpen] = useState<'options' | 'step' | 'type' | 'sets' | 'machine' | null>(null);
  const busyUntil = useRef(0);
  const move = (to: { weight: number; reps: number }) => { setPicked(to); setTurn((n) => n + 1); };
  const around = useCallback((weight: number) => weightsAround(weight, step), [step]);

  const all = [...past.flatMap(({ sets }) => sets), ...today];
  // Before the first set, nothing says yet how the work is counted.
  const measure = all.length ? measureOf(all) : station.unit === 'kg' && equipment !== 'body' ? 'kg' : 'reps';
  const { weight, reps } = picked;

  async function save() {
    // A second tap by accident would log the same set again.
    if (Date.now() < busyUntil.current) return;
    busyUntil.current = Date.now() + SAME_TAP_MS;
    const logging = service.logSet(workout.id, station, weight, reps);
    if (await run(logging)) {
      const set = await logging;
      const next = suggestSet([...today, set], last);
      if (next && (next.weight !== weight || next.reps !== reps)) move(next);
    }
  }

  return (
    <div className={`page ${styles.page}`}>
      <header className={styles.head}>
        <Link to="/" className={styles.back} aria-label="Back to the exercises"><ChevronLeft size={24} strokeWidth={1.75} aria-hidden /></Link>
        <h1>{name}</h1>
        <button type="button" className={styles.next} aria-label="Next exercise" onClick={() => void navigate('/')}><span>Next</span><ArrowRight size={19} strokeWidth={1.75} aria-hidden /></button>
        <button type="button" className={styles.more} aria-label="More" onClick={() => setOpen('options')}><Ellipsis size={22} aria-hidden /></button>
      </header>

      <VolumeToday today={today} last={last} measure={measure} />

      <div className={styles.line}>
        <h2>Set {today.length + 1}</h2>
        <p className={styles.hint} aria-live="polite">{aimText(aimFor(weight, today, last))}</p>
      </div>
      <div className={styles.wheels}>
        <Wheel key={`weight ${turn} ${step}`} label="Weight" unit={station.unit === 'kg' ? 'kg' : 'on it'} start={weight} around={around}
          onChange={(value) => setPicked((now) => ({ ...now, weight: value }))} onType={() => setOpen('type')} />
        <Wheel key={`reps ${turn}`} label="Reps" unit="reps" start={reps} around={repsAround}
          onChange={(value) => setPicked((now) => ({ ...now, reps: value }))} onType={() => setOpen('type')} />
      </div>
      <button type="button" className={styles.save} aria-label={`Save set, ${setText({ weight, unit: station.unit, reps })}`} onClick={() => void save()}>Save set</button>

      {open === 'options' && (
        <OptionsSheet title={name} setCount={today.length} step={`${num(step)}${station.unit === 'kg' ? ' kg' : ''}`}
          machine={station.gymId === null ? null : station.name || (station.unit === 'kg' ? 'In kg' : 'Numbers')} onPick={setOpen} onClose={() => setOpen(null)} />
      )}
      {open === 'step' && <StepSheet step={step} onClose={() => setOpen(null)} onChange={(value) => saveSettings({ steps: { ...steps, [station.id]: value } })} />}
      {open === 'type' && (
        <NumberSheet title="Type exact numbers" action="Set the wheels" onClose={() => setOpen(null)}
          fields={[
            { label: station.unit === 'kg' ? 'Weight, kg' : 'Number', value: weight, decimals: true, min: 0, max: MAX_WEIGHT },
            { label: 'Reps', value: reps, min: 1, max: MAX_REPS },
          ]}
          onDone={([newWeight, newReps]) => { move({ weight: newWeight!, reps: newReps! }); return true; }} />
      )}
      {open === 'sets' && <SetsSheet sets={today} onClose={() => setOpen(null)} />}
      {open === 'machine' && <MachineSheet exercise={exerciseOf(station)} gymId={workout.gymId} onClose={() => setOpen(null)} onPick={(one) => void navigate(`/log/${one.id}`, { replace: true })} />}
    </div>
  );
}

/** In a few words. The numbers of last time stand just above. */
function aimText(aim: Aim): string {
  switch (aim.kind) {
    case 'first': return '';
    case 'newWeight': return 'New weight';
    case 'moreReps': return `Aim for ${aim.aim} reps`;
    case 'moreWeight': return 'Try more weight';
  }
}
