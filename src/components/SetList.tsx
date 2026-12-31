import type { WorkSet } from '../domain/training';
import styles from './SetList.module.css';
import { setText } from './text';

/** Numbered sets. A tap on one changes it. */
export const SetList = ({ sets, onEdit }: { sets: readonly WorkSet[]; onEdit: (set: WorkSet) => void }) => (
  <ol className={styles.sets}>
    {sets.map((set, i) => (
      <li key={set.id}>
        <button type="button" onClick={() => onEdit(set)}>
          <span className={styles.nth}>{i + 1}</span>
          <span className={styles.what}>{setText(set)}</span>
          <span className="muted">Change</span>
        </button>
      </li>
    ))}
  </ol>
);
