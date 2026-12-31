import { useSafetyCopies } from '../../app/useSafetyCopies';
import { SafetyCopyList } from '../../components/SafetyCopyList';
import { Sheet, useCloseSheet } from '../../components/Sheet';

export const CopiesSheet = ({ onClose }: { onClose: () => void }) => <Sheet title="Safety copies" onClose={onClose}><Copies /></Sheet>;

function Copies() {
  const copies = useSafetyCopies();
  const close = useCloseSheet();
  if (!copies) return null;
  return copies.length
    ? <SafetyCopyList copies={copies} onRestored={close} />
    : <p className="muted">There are none yet. The first is made on a day you have workouts.</p>;
}
