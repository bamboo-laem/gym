import styles from './Choices.module.css';

interface Props<T extends string> {
  label: string;
  options: readonly (readonly [value: T, name: string])[];
  value: T | undefined;
  onChange: (value: T) => void;
}

/** One of a few. */
export const Choices = <T extends string>({ label, options, value, onChange }: Props<T>) => (
  <fieldset className={styles.choices}>
    <legend className="label">{label}</legend>
    <div className={styles.options}>
      {options.map(([option, name]) => (
        <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>{name}</button>
      ))}
    </div>
  </fieldset>
);
