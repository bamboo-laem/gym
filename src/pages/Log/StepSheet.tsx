import { useState } from 'react';
import styles from './StepSheet.module.css';
import { NumberSheet } from '../../components/NumberSheet';
import { Sheet, useCloseSheet } from '../../components/Sheet';
import { num } from '../../components/text';
import { LARGEST_STEP, SMALLEST_STEP, STEPS } from '../../domain/wheel';

interface Props {
  /** Null while the wheel stops at the weights that are used. */
  step: number | null;
  /** Whether enough of those are known to offer them. */
  hasStops: boolean;
  onChange: (step: number | null) => void;
  onClose: () => void;
}

export function StepSheet({ step, hasStops, onChange, onClose }: Props) {
  const [typing, setTyping] = useState(false);
  return typing ? (
    <NumberSheet title="Your own step" action="Use this step" onClose={onClose}
      fields={[{ label: 'Step', value: step ?? 1, decimals: true, min: SMALLEST_STEP, max: LARGEST_STEP }]}
      onDone={([value]) => { onChange(value!); return true; }} />
  ) : (
    <Sheet title="Weight goes up in steps of" onClose={onClose} short><Steps step={step} hasStops={hasStops} onChange={onChange} onOther={() => setTyping(true)} /></Sheet>
  );
}

function Steps({ step, hasStops, onChange, onOther }: Omit<Props, 'onClose'> & { onOther: () => void }) {
  const close = useCloseSheet();
  const isOwn = step !== null && !STEPS.some((one) => one === step);
  return (
    <div className={styles.steps}>
      {hasStops && <button type="button" className={styles.whole} aria-pressed={step === null} onClick={() => { onChange(null); close(); }}>The weights you use here</button>}
      {STEPS.map((one) => <button key={one} type="button" aria-pressed={one === step} onClick={() => { onChange(one); close(); }}>{num(one)}</button>)}
      <button type="button" aria-pressed={isOwn} onClick={onOther}>{isOwn ? num(step) : 'Other'}</button>
    </div>
  );
}
