import type { ReactNode } from 'react';
import styles from './Row.module.css';

interface Props {
  drawing?: ReactNode;
  title: string;
  /** Quiet, under the title. */
  detail?: string;
  /** Quiet, at the end. */
  end?: ReactNode;
  onClick: () => void;
}

/** A line in a group that opens or picks something. */
export const Row = ({ drawing, title, detail, end, onClick }: Props) => (
  <button type="button" className={styles.row} onClick={onClick}>
    {drawing}
    <span className={styles.text}>
      <span className={styles.title}>{title}</span>
      {detail && <span className={styles.detail}>{detail}</span>}
    </span>
    {end && <span className={styles.end}>{end}</span>}
  </button>
);
