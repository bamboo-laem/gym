import { useState } from 'react';
import styles from './StepSheet.module.css';
import { NumberSheet } from '../../components/NumberSheet';
import { Sheet, useCloseSheet } from '../../components/Sheet';
import { num } from '../../components/text';
import { LARGEST_STEP, SMALLEST_STEP, STEPS } from '../../domain/wheel';

interface Props {
  step: number;
  onChange: (step: number) => void;
  onClose: () => void;
}

export function StepSheet({ step, onChange, onClose }: Props) {
  const [typing, setTyping] = useState(false);
  return typing ? (
    <NumberSheet title="Your own step" action="Use this step" onClose={onClose}
      fields={[{ label: 'Step', value: step, decimals: true, min: SMALLEST_STEP, max: LARGEST_STEP }]}
      onDone={([value]) => { onChange(value!); return true; }} />
  ) : (
    <Sheet title="Weight goes up in steps of" onClose={onClose} short><Steps step={step} onChange={onChange} onOther={() => setTyping(true)} /></Sheet>
  );
}

function Steps({ step, onChange, onOther }: Omit<Props, 'onClose'> & { onOther: () => void }) {
  const close = useCloseSheet();
  const isOwn = !STEPS.some((one) => one === step);
  return (
    <div className={styles.steps}>
      {STEPS.map((one) => <button key={one} type="button" aria-pressed={one === step} onClick={() => { onChange(one); close(); }}>{num(one)}</button>)}
      <button type="button" aria-pressed={isOwn} onClick={onOther}>{isOwn ? num(step) : 'Other'}</button>
    </div>
  );
}
