import { useState } from 'react';
import { useServices } from '../../app/TrainingContext';
import { useOnline } from '../../app/useOnline';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { DeleteOnlineSheet } from '../../components/online/DeleteOnlineSheet';
import styles from '../../components/online/Online.module.css';
import { onlineText } from '../../components/online/onlineText';
import { SignInSheet } from '../../components/online/SignInSheet';
import { Row } from '../../components/Row';
import { Sheet } from '../../components/Sheet';

/** Someone who has not signed in goes straight to that. */
export function OnlineSheet({ onClose }: { onClose: () => void }) {
  // Kept as it was when opened, so that the sheet does not change into the other one while it closes.
  const [isOff] = useState(useOnline().status.is === 'off');
  return isOff ? <SignInSheet onClose={onClose} /> : <Sheet title="Online backup" onClose={onClose}><Online /></Sheet>;
}

function Online() {
  const { run } = useServices();
  const { online, status } = useOnline();
  const [asking, setAsking] = useState<'sign-in' | 'sign-out' | 'others' | 'delete' | null>(null);
  const [email] = useState(status.is === 'on' ? status.email : '');
  const isOut = status.is === 'on' && status.sync === 'signed-out';
  const close = () => setAsking(null);

  return (
    <>
      <p className={styles.email}>{email}</p>
      <p className={styles.text} role="status">{status.is === 'on' ? onlineText(status) : 'The online backup is off.'}</p>
      {status.is === 'on' && !isOut
        ? <button type="button" className={`button ${styles.main}`} disabled={status.sync === 'saving'} onClick={() => void online!.run()}>Back up now</button>
        : <button type="button" className={`button primary ${styles.main}`} onClick={() => setAsking('sign-in')}>Sign in</button>}
      {status.is === 'on' && (
        <div className={styles.rows}>
          <Row title={isOut ? 'Turn off on this phone' : 'Sign out'} onClick={() => setAsking('sign-out')} />
          {!isOut && <Row title="Sign out other devices" onClick={() => setAsking('others')} />}
          {!isOut && <Row title="Delete the online backup" onClick={() => setAsking('delete')} />}
        </div>
      )}
      {asking === 'sign-in' && <SignInSheet onClose={close} />}
      {asking === 'sign-out' && (
        <ConfirmSheet title="Sign out?" action="Sign out" onClose={close} onConfirm={() => run(online!.signOut(), 'Signed out')}>
          Your workouts stay on this phone, and the online copy stays online. New changes are not backed up until you sign in again.
        </ConfirmSheet>
      )}
      {asking === 'others' && (
        <ConfirmSheet title="Sign out other devices?" action="Sign them out" onClose={close} onConfirm={() => run(online!.signOutOthers(), 'Other devices are signed out')}>
          Every other phone or computer that uses this backup is signed out. Do this if you lost one, or if you got an email about a sign-in that was not you.
        </ConfirmSheet>
      )}
      {asking === 'delete' && <DeleteOnlineSheet email={email} onClose={close} />}
    </>
  );
}
