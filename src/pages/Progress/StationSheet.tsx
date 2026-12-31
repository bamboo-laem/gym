import { Check } from 'lucide-react';
import { useState } from 'react';
import { useTraining } from '../../app/TrainingContext';
import { Drawing } from '../../components/Drawing';
import { Row } from '../../components/Row';
import { SearchField } from '../../components/SearchField';
import { Sheet, useCloseSheet } from '../../components/Sheet';
import { placeOf } from '../../components/stationText';
import { searchExercises } from '../../domain/catalog';
import type { Station } from '../../domain/training';

interface Props {
  /** The last used first. */
  stations: Station[];
  current: string;
  onPick: (stationId: string) => void;
  onClose: () => void;
}

export const StationSheet = ({ onClose, ...rest }: Props) => <Sheet title="Which exercise?" onClose={onClose}><List {...rest} /></Sheet>;

function List({ stations, current, onPick }: Omit<Props, 'onClose'>) {
  const { exerciseOf, gyms } = useTraining();
  const close = useCloseSheet();
  const [typed, setTyped] = useState('');
  const found = searchExercises(stations.map((station) => ({ station, exercise: exerciseOf(station), name: exerciseOf(station).name })), typed);
  return (
    <>
      <SearchField label="Find an exercise" value={typed} onChange={setTyped} />
      {found.map(({ station, exercise }) => (
        <Row key={station.id} title={exercise.name} detail={placeOf(station, exercise, gyms)} drawing={<Drawing of={exercise.equipment} />}
          end={station.id === current && <Check size={20} aria-label="Shown now" />} onClick={() => { onPick(station.id); close(); }} />
      ))}
      {!found.length && <p className="muted" style={{ padding: '20px 4px' }}>You have not logged that one yet.</p>}
    </>
  );
}
