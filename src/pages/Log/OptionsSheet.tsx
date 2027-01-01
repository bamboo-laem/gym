import { Pencil, Replace, SlidersHorizontal } from 'lucide-react';
import { Row } from '../../components/Row';
import { Sheet } from '../../components/Sheet';
import { Tappable } from '../../components/Tappable';
import styles from './OptionsSheet.module.css';

interface Props {
  title: string;
  setCount: number;
  step: string;
  /** Null for free weights, which are the same everywhere. */
  machine: string | null;
  onPick: (what: 'sets' | 'step' | 'machine') => void;
  onClose: () => void;
}

/** What is needed now and then while logging, so that the screen itself stays clean. */
export const OptionsSheet = ({ title, setCount, step, machine, onPick, onClose }: Props) => (
  <Sheet title={title} onClose={onClose} short>
    <div className={styles.rows}>
      {setCount > 0 && <Row drawing={<Pencil size={20} strokeWidth={1.75} aria-hidden />} title="Fix a set" end={<Tappable text={`${setCount} today`} />} onClick={() => onPick('sets')} />}
      <Row drawing={<SlidersHorizontal size={20} strokeWidth={1.75} aria-hidden />} title="Weight steps" end={<Tappable text={step} />} onClick={() => onPick('step')} />
      {machine !== null && <Row drawing={<Replace size={20} strokeWidth={1.75} aria-hidden />} title="Machine" end={<Tappable text={machine} />} onClick={() => onPick('machine')} />}
    </div>
  </Sheet>
);
