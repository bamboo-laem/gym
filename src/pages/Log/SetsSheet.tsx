import { useState } from 'react';
import { EditSetSheet } from '../../components/EditSetSheet';
import { SetList } from '../../components/SetList';
import { Sheet } from '../../components/Sheet';
import type { WorkSet } from '../../domain/training';

/** Today's sets. The sheet for one set opens on top of this one. */
export function SetsSheet({ sets, onClose }: { sets: WorkSet[]; onClose: () => void }) {
  const [editing, setEditing] = useState<WorkSet | null>(null);
  return (
    <Sheet title="Sets today" onClose={onClose}>
      {sets.length ? <SetList sets={sets} onEdit={setEditing} /> : <p>No sets yet.</p>}
      {editing && <EditSetSheet set={editing} onClose={() => setEditing(null)} />}
    </Sheet>
  );
}
