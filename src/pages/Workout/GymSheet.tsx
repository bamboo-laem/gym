import { useState } from 'react';
import { useServices, useTraining } from '../../app/TrainingContext';
import { NameField } from '../../components/NameField';
import { Sheet, useCloseSheet } from '../../components/Sheet';
import type { Gym } from '../../domain/training';

interface Props {
  action: string;
  /** Resolves to whether it worked. */
  onChosen: (gym: Gym) => Promise<boolean>;
  onClose: () => void;
}

export const GymSheet = ({ onClose, ...rest }: Props) => <Sheet title="A new gym" onClose={onClose} short><Form {...rest} /></Sheet>;

function Form({ action, onChosen }: Omit<Props, 'onClose'>) {
  const { service, run } = useServices();
  const { library } = useTraining();
  const close = useCloseSheet();
  const [name, setName] = useState('');

  async function add() {
    const adding = service.addGym(name, library);
    if ((await run(adding)) && (await onChosen(await adding))) close();
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void add(); }}>
      <NameField label="Name" value={name} placeholder="For example, City gym" onChange={setName} />
      <button className="button primary" style={{ width: '100%', marginTop: 16 }} disabled={!name.trim()}>{action}</button>
    </form>
  );
}
