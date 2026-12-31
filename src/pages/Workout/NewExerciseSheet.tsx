import { useState } from 'react';
import { useServices, useTraining } from '../../app/TrainingContext';
import { Choices } from '../../components/Choices';
import { NameField } from '../../components/NameField';
import { Sheet } from '../../components/Sheet';
import { EQUIPMENT_NAMES, MUSCLE_NAMES } from '../../components/text';
import { EQUIPMENT, MUSCLES, type Equipment, type Exercise, type Muscle } from '../../domain/training';

interface Props {
  name: string;
  onAdded: (exercise: Exercise) => void;
  onClose: () => void;
}

export const NewExerciseSheet = ({ onClose, ...rest }: Props) => <Sheet title="A new exercise" onClose={onClose}><Form {...rest} /></Sheet>;

function Form({ name: typed, onAdded }: Omit<Props, 'onClose'>) {
  const { service, run } = useServices();
  const { library } = useTraining();
  const [name, setName] = useState(typed);
  const [muscle, setMuscle] = useState<Muscle>();
  const [equipment, setEquipment] = useState<Equipment>();
  const ready = name.trim() !== '' && muscle && equipment;

  async function add() {
    if (!ready) return;
    const adding = service.addExercise(name, muscle, equipment, library);
    if (await run(adding)) onAdded(await adding);
  }

  return (
    <form className="pinned-form" onSubmit={(e) => { e.preventDefault(); void add(); }}>
      <NameField label="Name" value={name} onChange={setName} />
      <Choices label="What does it train most?" options={MUSCLES.map((one) => [one, MUSCLE_NAMES[one]] as const)} value={muscle} onChange={setMuscle} />
      <Choices label="What do you use?" options={EQUIPMENT.map((one) => [one, EQUIPMENT_NAMES[one]] as const)} value={equipment} onChange={setEquipment} />
      <div className="pinned"><button className="button primary" disabled={!ready}>Add exercise</button></div>
    </form>
  );
}
