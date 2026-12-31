import { shouldInstallFirst } from '../../app/device';
import { useSafetyCopies } from '../../app/useSafetyCopies';
import { SignInRow } from '../../components/online/SignInRow';
import { RestoreFile } from '../../components/RestoreFile';
import { SafetyCopyList } from '../../components/SafetyCopyList';
import styles from './Welcome.module.css';

/** For an app without anything in it: either new, or one that lost its workouts. */
export function Welcome() {
  const copies = useSafetyCopies();
  if (!copies) return null;
  return (
    <>
      {shouldInstallFirst && (
        <p className={styles.note}>Put this on your Home Screen first: tap Share, then “Add to Home Screen”, and open it from there. Workouts logged here in Safari would not come along.</p>
      )}
      {copies.length > 0 && (
        <section>
          <h2 className="label">There were workouts here before</h2>
          <div className="group"><SafetyCopyList copies={copies} /></div>
        </section>
      )}
      <h2 className="label">Used this before?</h2>
      <div className="group"><SignInRow /><RestoreFile /></div>
    </>
  );
}
