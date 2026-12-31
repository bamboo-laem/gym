import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import { useServices, useTraining } from '../../app/TrainingContext';
import { Row } from '../../components/Row';
import { Sheet, useCloseSheet } from '../../components/Sheet';
import type { Workout } from '../../domain/training';
import { GymSheet } from './GymSheet';

interface Props {
  workout: Workout;
  onClose: () => void;
}

export function ChangeGymSheet({ workout, onClose }: Props) {
  const { service, run } = useServices();
  const [adding, setAdding] = useState(false);
  const change = (gymId: string) => run(service.changeGym(workout, gymId));
  return adding
    ? <GymSheet action="Train here" onClose={onClose} onChosen={(gym) => change(gym.id)} />
    : <Sheet title="Which gym is this?" onClose={onClose} short><Gyms current={workout.gymId} change={change} onAdd={() => setAdding(true)} /></Sheet>;
}

function Gyms({ current, change, onAdd }: { current: string; change: (gymId: string) => Promise<boolean>; onAdd: () => void }) {
  const { library } = useTraining();
  const close = useCloseSheet();
  return (
    <>
      <div>
        {library.gyms.map(({ id, name }) => (
          <Row key={id} title={name} end={id === current && <Check size={20} aria-label="Chosen" />}
            onClick={() => void change(id).then((worked) => { if (worked) close(); })} />
        ))}
      </div>
      <button type="button" className="plus" onClick={onAdd}><Plus size={22} strokeWidth={1.75} aria-hidden />Somewhere new</button>
    </>
  );
}
