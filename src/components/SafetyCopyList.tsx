import { useState } from 'react';
import { offerFile } from '../app/device';
import { useServices } from '../app/TrainingContext';
import type { CopyInfo, CopyReason } from '../application/ports';
import { ConfirmSheet } from './ConfirmSheet';
import { Row } from './Row';
import { dayOf, plural } from './text';
import { useToast } from './Toast';

const REASONS: Record<CopyReason, string> = {
  daily: 'The daily copy.',
  delete: 'Made before a workout was deleted.',
  restore: 'Made before a backup was restored.',
  upgrade: 'Made before the app was updated.',
};

const timeOf = ({ madeAt }: CopyInfo) => new Date(madeAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** The copies the app keeps by itself. A tap on one offers to bring it back or to save it elsewhere. */
export function SafetyCopyList({ copies, onRestored }: { copies: CopyInfo[]; onRestored?: () => void }) {
  const { safety, run } = useServices();
  const toast = useToast();
  const [chosen, setChosen] = useState<CopyInfo | null>(null);

  async function restore(copy: CopyInfo) {
    const restored = await run(safety.restoreCopy(copy.id), 'Copy restored');
    if (restored) onRestored?.();
    return restored;
  }

  async function save(copy: CopyInfo) {
    try {
      await offerFile(`gym-${dayOf(Date.parse(copy.madeAt))}.backup.json`, await safety.copyText(copy.id));
    } catch (error) {
      console.error(error);
      toast('The copy could not be saved as a file.');
    }
  }

  return (
    <>
      <div>{copies.map((copy) => <Row key={copy.id} title={timeOf(copy)} detail={REASONS[copy.reason]} end={plural(copy.workouts, 'workout')} onClick={() => setChosen(copy)} />)}</div>
      {chosen && (
        <ConfirmSheet title={timeOf(chosen)} action="Restore this copy" onClose={() => setChosen(null)} onConfirm={() => restore(chosen)}
          more={<button type="button" className="button" onClick={() => void save(chosen)}>Save as a file</button>}>
          {REASONS[chosen.reason]} It has {plural(chosen.workouts, 'workout')} and {plural(chosen.sets, 'set')}.
          Restoring it replaces what is in the app now, which is copied first.
        </ConfirmSheet>
      )}
    </>
  );
}
