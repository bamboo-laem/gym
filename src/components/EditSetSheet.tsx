import { useServices } from '../app/TrainingContext';
import { MAX_REPS, MAX_WEIGHT, type WorkSet } from '../domain/training';
import { NumberSheet } from './NumberSheet';
import { setText } from './text';

/** Corrects one saved set, or removes it. */
export function EditSetSheet({ set, onClose }: { set: WorkSet; onClose: () => void }) {
  const { service, run } = useServices();
  return (
    <NumberSheet title="Change this set" action="Save" onClose={onClose}
      fields={[
        { label: set.unit === 'kg' ? 'Weight, kg' : 'Number', value: set.weight, decimals: true, min: 0, max: MAX_WEIGHT },
        { label: 'Reps', value: set.reps, min: 1, max: MAX_REPS },
      ]}
      onDone={([weight, reps]) => run(service.changeSet(set, weight!, reps!), 'Set changed', () => service.putBackSet(set))}
      extra={{ label: 'Remove this set', onClick: () => run(service.removeSet(set), `Removed ${setText(set)}`, () => service.putBackSet(set)) }} />
  );
}
