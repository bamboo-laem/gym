import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useServices, useTraining } from '../app/TrainingContext';
import { useToday } from '../app/useToday';
import { useWatch } from '../app/useWatch';
import { bestSet } from '../domain/strength';
import type { Exercise, Station, Unit } from '../domain/training';
import styles from './MachineSheet.module.css';
import { NameField } from './NameField';
import { Sheet, useCloseSheet } from './Sheet';
import { ago, dayOf, num, plural } from './text';

interface Props {
  exercise: Exercise;
  gymId: string;
  onPick: (station: Station) => void;
  onClose: () => void;
}

/** Asks which machine it is, because each keeps its own history. */
export function MachineSheet({ onClose, ...rest }: Props) {
  const { library } = useTraining();
  const machines = library.stations.filter((station) => station.exerciseId === rest.exercise.id && station.gymId === rest.gymId);
  // Decided once, so that the sheet does not change under a finger when the new machine is saved.
  const [adding, setAdding] = useState(machines.length === 0);
  return (
    <Sheet key={String(adding)} title={rest.exercise.name} onClose={onClose} short>
      {adding ? <NewMachine {...rest} others={machines} /> : <Machines {...rest} machines={machines} onAdd={() => setAdding(true)} />}
    </Sheet>
  );
}

const UNIT_NAMES: Record<Unit, string> = { kg: 'With kg', number: 'With numbers' };

function Machines({ machines, onPick, onAdd }: Pick<Props, 'onPick'> & { machines: Station[]; onAdd: () => void }) {
  const { repository } = useServices();
  const today = useToday();
  const latest = useWatch(repository.watchLatest);
  const close = useCloseSheet();
  return (
    <>
      <p className={styles.question}>Which machine are you on?</p>
      <div className={styles.machines}>
        {machines.map((station) => {
          const sets = latest?.find((one) => one[0]!.stationId === station.id);
          const best = sets && bestSet(sets);
          return (
            <button key={station.id} type="button" className={styles.machine} onClick={() => { onPick(station); close(); }}>
              <span className={styles.name}>{station.name || UNIT_NAMES[station.unit]}</span>
              <span className={styles.weight}>{best ? (station.unit === 'kg' ? `${num(best.weight)} kg` : `No. ${num(best.weight)}`) : '–'}</span>
              <span className={styles.reps}>{best ? `for ${plural(best.reps, 'rep')}` : 'Not used yet'}</span>
              <span className="muted">{best ? ago(dayOf(best.at), today) : UNIT_NAMES[station.unit]}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="plus" onClick={onAdd}><Plus size={22} strokeWidth={1.75} aria-hidden />A different machine</button>
    </>
  );
}

function NewMachine({ exercise, gymId, others, onPick }: Omit<Props, 'onClose'> & { others: Station[] }) {
  const { service, run } = useServices();
  const close = useCloseSheet();
  const [name, setName] = useState('');

  async function add(unit: Unit) {
    const adding = service.addMachine(exercise, gymId, unit, name);
    if (!(await run(adding))) return;
    onPick(await adding);
    close();
  }

  return (
    <>
      {others.length > 0 && <NameField label="A name to tell it apart" value={name} placeholder="For example, by the window" onChange={setName} />}
      <p className={styles.question}>What is printed on its weights?</p>
      <div className={styles.machines}>
        {(['kg', 'number'] as const).map((unit) => (
          <button key={unit} type="button" className={styles.machine} onClick={() => void add(unit)}>
            <span className={styles.weight}>{unit === 'kg' ? '40 kg' : '1, 2, 3'}</span>
            <span className={styles.reps}>{unit === 'kg' ? 'Kilograms' : 'Just numbers'}</span>
          </button>
        ))}
      </div>
    </>
  );
}
