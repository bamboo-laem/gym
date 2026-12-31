import { ChevronDown, ChevronLeft } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useServices, useTraining } from '../../app/TrainingContext';
import { saveSettings, useSettings } from '../../app/useSettings';
import { MachineSheet } from '../../components/MachineSheet';
import { NumberSheet } from '../../components/NumberSheet';
import { EQUIPMENT_NAMES, num, plural, setText, weightText } from '../../components/text';
import { aimFor, suggestSet, type Aim } from '../../domain/nextSet';
import { measureOf, totalOf, type Session } from '../../domain/session';
import { MAX_REPS, MAX_WEIGHT, type Equipment, type Station, type Workout, type WorkSet } from '../../domain/training';
import { repsAround, weightsAround } from '../../domain/wheel';
import styles from './LogSets.module.css';
import { SetsSheet } from './SetsSheet';
import { StepSheet } from './StepSheet';
import { VolumeChart } from './VolumeChart';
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
  const [open, setOpen] = useState<'step' | 'type' | 'sets' | 'machine' | null>(null);
  const busyUntil = useRef(0);
  const move = (to: { weight: number; reps: number }) => { setPicked(to); setTurn((n) => n + 1); };
  const around = useCallback((weight: number) => weightsAround(weight, step), [step]);

  const measure = measureOf([...past.flatMap(({ sets }) => sets), ...today]);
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
        {station.gymId === null
          ? <span className={styles.on}>{EQUIPMENT_NAMES[equipment]}</span>
          : <button type="button" className={styles.on} onClick={() => setOpen('machine')} aria-label="Change machine"><span>{station.name || (station.unit === 'kg' ? 'In kg' : 'Numbers')}</span><ChevronDown size={14} aria-hidden /></button>}
      </header>

      <VolumeChart past={past} total={totalOf(today, measure)} measure={measure} />

      <div className={styles.line}>
        <h2>Set {today.length + 1}</h2>
        <p className={styles.hint} aria-live="polite">{aimText(aimFor(weight, today, last), weightText(weight, station.unit))}</p>
      </div>
      <div className={styles.line}>
        <button type="button" onClick={() => setOpen('step')}>Steps of {num(step)}{station.unit === 'kg' ? ' kg' : ''}</button>
        <button type="button" onClick={() => setOpen('type')}>Type it</button>
      </div>
      <div className={styles.wheels}>
        <Wheel key={`weight ${turn} ${step}`} label="Weight" unit={station.unit === 'kg' ? 'kg' : 'on it'} start={weight} around={around}
          onChange={(value) => setPicked((now) => ({ ...now, weight: value }))} onType={() => setOpen('type')} />
        <Wheel key={`reps ${turn}`} label="Reps" unit="reps" start={reps} around={repsAround}
          onChange={(value) => setPicked((now) => ({ ...now, reps: value }))} onType={() => setOpen('type')} />
      </div>
      <button type="button" className={styles.save} onClick={() => void save()}>Save {setText({ weight, unit: station.unit, reps })}</button>
      <div className={styles.line}>
        <button type="button" disabled={!today.length} onClick={() => setOpen('sets')}>Edit sets</button>
        <button type="button" onClick={() => void navigate('/')}>Next exercise</button>
      </div>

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

function aimText(aim: Aim, weight: string): string {
  switch (aim.kind) {
    case 'first': return 'Your first time. Start light.';
    case 'newWeight': return `${weight} is new since last time`;
    case 'moreReps': return `Last time ${plural(aim.last, 'rep')}. Aim for ${aim.aim}.`;
    case 'moreWeight': return `${aim.last} reps last time. Try more weight.`;
  }
}
