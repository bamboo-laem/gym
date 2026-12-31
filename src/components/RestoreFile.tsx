import { useRef, useState } from 'react';
import { useServices, useTraining } from '../app/TrainingContext';
import type { Snapshot } from '../application/ports';
import { ConfirmSheet } from './ConfirmSheet';
import { Row } from './Row';
import { plural } from './text';

/** Picks a backup file, checks it, and asks before it replaces anything. */
export function RestoreFile() {
  const { safety, run } = useServices();
  const { workouts } = useTraining();
  const [found, setFound] = useState<Snapshot | null>(null);
  const [problem, setProblem] = useState('');
  const picker = useRef<HTMLInputElement>(null);

  async function open(file: File | undefined) {
    if (!file) return;
    setProblem('');
    try {
      // Loaded when needed, because its checks bring in a large library.
      const { readBackup } = await import('../application/backup');
      setFound(readBackup(await file.text()));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'That file could not be read.');
    }
  }

  return (
    <div>
      <Row title="Restore from a file" detail={problem || 'Bring back a backup you saved'} onClick={() => picker.current!.click()} />
      <span role="alert" className="hidden-text">{problem}</span>
      <input ref={picker} type="file" accept=".json,application/json" hidden aria-label="Backup file"
        onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
      {found && (
        <ConfirmSheet title="Restore this backup?" action="Restore" onClose={() => setFound(null)} onConfirm={() => run(safety.restore(found), 'Backup restored')}>
          It has {plural(found.workouts.length, 'workout')} and {plural(found.sets.length, 'set')}.
          {workouts.length > 0 && ' It replaces everything in the app now. A safety copy of that is made first.'}
        </ConfirmSheet>
      )}
    </div>
  );
}
