import { useState } from 'react';
import { useServices } from '../../app/TrainingContext';
import { NameField } from '../../components/NameField';
import { Sheet, useCloseSheet } from '../../components/Sheet';
import type { Gym } from '../../domain/training';

export const RenameGymSheet = ({ gym, onClose }: { gym: Gym; onClose: () => void }) => <Sheet title="Rename this gym" onClose={onClose} short><Form gym={gym} /></Sheet>;

function Form({ gym }: { gym: Gym }) {
  const { service, run } = useServices();
  const close = useCloseSheet();
  const [name, setName] = useState(gym.name);
  return (
    <form onSubmit={(e) => { e.preventDefault(); void run(service.renameGym(gym, name)).then((worked) => { if (worked) close(); }); }}>
      <NameField label="Name" value={name} onChange={setName} />
      <button className="button primary" style={{ width: '100%', marginTop: 16 }} disabled={!name.trim()}>Save</button>
    </form>
  );
}
