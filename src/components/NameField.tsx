import { useId, type InputHTMLAttributes } from 'react';
import styles from './NameField.module.css';

const KINDS: Record<'name' | 'email' | 'code', InputHTMLAttributes<HTMLInputElement>> = {
  name: { type: 'text', maxLength: 60, autoComplete: 'off' },
  email: { type: 'email', maxLength: 254, autoComplete: 'email', autoCapitalize: 'none' },
  code: { type: 'text', maxLength: 14, inputMode: 'numeric', autoComplete: 'one-time-code' },
};

interface Props {
  label: string;
  value: string;
  kind?: keyof typeof KINDS;
  placeholder?: string;
  /** What is wrong with it, under the field. */
  problem?: string;
  onChange: (value: string) => void;
}

export function NameField({ label, value, kind = 'name', placeholder, problem = '', onChange }: Props) {
  const id = useId();
  return (
    <div>
      <label className={styles.field}>
        <span className="label">{label}</span>
        <input {...KINDS[kind]} value={value} placeholder={placeholder} enterKeyHint="done" aria-invalid={problem !== ''} aria-describedby={id}
          onChange={(e) => onChange(e.target.value)} />
      </label>
      <p id={id} role="alert" className={problem && 'failed'}>{problem}</p>
    </div>
  );
}
