import { Delete } from 'lucide-react';
import { useState } from 'react';
import styles from './NumberSheet.module.css';
import { Sheet, useCloseSheet } from './Sheet';

export interface NumberField {
  label: string;
  value: number;
  /** Without this, only whole numbers can be typed. */
  decimals?: boolean;
  min: number;
  max: number;
}

interface Props {
  title: string;
  action: string;
  fields: NumberField[];
  /** Resolves to whether the sheet can close. */
  onDone: (values: number[]) => boolean | Promise<boolean>;
  /** Something else that can be done with what is being typed over. */
  extra?: { label: string; onClick: () => Promise<boolean> };
  onClose: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'Delete'];
const LONGEST = 6;

/** Types exact numbers on keys of its own. The phone's keyboard would cover the sheet, and slide in and out. */
export const NumberSheet = ({ title, onClose, ...rest }: Props) => <Sheet title={title} onClose={onClose} short><Keys {...rest} /></Sheet>;

function press(typed: string, key: string, decimals: boolean): string {
  if (key === 'Delete') return typed.slice(0, -1);
  if (key === '.') return !decimals || typed.includes('.') ? typed : `${typed || '0'}.`;
  if (typed.length >= LONGEST || /\.\d\d$/.test(typed)) return typed;
  return typed === '0' ? key : typed + key;
}

function Keys({ action, fields, onDone, extra }: Omit<Props, 'title' | 'onClose'>) {
  const close = useCloseSheet();
  const [typed, setTyped] = useState(() => fields.map(({ value }) => String(value)));
  const [at, setAt] = useState(0);
  // The first key replaces what was there.
  const [fresh, setFresh] = useState(true);
  const [problem, setProblem] = useState('');

  function type(key: string) {
    const { decimals = false } = fields[at]!;
    setTyped(typed.map((text, i) => (i === at ? press(fresh && key !== 'Delete' ? '' : text, key, decimals) : text)));
    setFresh(false);
    setProblem('');
  }

  async function done() {
    const values = typed.map(Number);
    const wrong = fields.findIndex(({ min, max }, i) => typed[i] === '' || !(values[i]! >= min && values[i]! <= max));
    if (wrong >= 0) {
      const { label, min, max } = fields[wrong]!;
      setAt(wrong);
      setFresh(true);
      setProblem(`${label} can be from ${min} to ${max}.`);
      return;
    }
    if (await onDone(values)) close();
  }

  return (
    <div onKeyDown={(e) => {
      const key = e.key === 'Backspace' ? 'Delete' : e.key === ',' ? '.' : e.key;
      if (KEYS.includes(key)) type(key);
    }}>
      <div className={styles.fields}>
        {fields.map(({ label }, i) => (
          <button key={label} type="button" aria-pressed={i === at} aria-label={`${label}: ${typed[i] || 'empty'}`} onClick={() => { setAt(i); setFresh(true); }}>
            <span className="muted">{label}</span><b>{typed[i]}</b>
          </button>
        ))}
      </div>
      <p className={styles.problem} role="alert">{problem}</p>
      <div className={styles.keys}>
        {KEYS.map((key) => (
          <button key={key} type="button" disabled={key === '.' && !fields[at]!.decimals} aria-label={key === '.' ? 'Point' : key} onClick={() => type(key)}>
            {key === 'Delete' ? <Delete size={22} strokeWidth={1.75} aria-hidden /> : key}
          </button>
        ))}
      </div>
      <button type="button" className={`button primary ${styles.done}`} onClick={() => void done()}>{action}</button>
      {extra && <button type="button" className={styles.extra} onClick={() => void extra.onClick().then((worked) => { if (worked) close(); })}>{extra.label}</button>}
    </div>
  );
}
