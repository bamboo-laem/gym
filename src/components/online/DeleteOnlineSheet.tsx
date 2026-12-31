import { useState } from 'react';
import { useOnline } from '../../app/useOnline';
import type { SentCode } from '../../application/online/ports';
import { Sheet, useCloseSheet } from '../Sheet';
import { useToast } from '../Toast';
import { CodeForm } from './CodeForm';
import styles from './Online.module.css';
import { reasonOf } from './onlineText';

export const DeleteOnlineSheet = ({ email, onClose }: { email: string; onClose: () => void }) =>
  <Sheet title="Delete the online backup" onClose={onClose}><DeleteOnline email={email} /></Sheet>;

function DeleteOnline({ email }: { email: string }) {
  const { online } = useOnline();
  const toast = useToast();
  const close = useCloseSheet();
  const [sent, setSent] = useState<SentCode | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    setProblem('');
    try {
      setSent(await online!.sendDeleteCode());
    } catch (error) {
      setProblem(reasonOf(error));
      setBusy(false);
    }
  }

  async function finish(code: string) {
    await online!.deleteOnline(sent!, code);
    toast('Online backup deleted');
    close();
  }

  if (sent) return <CodeForm email={email} action="Delete the online backup" danger onCode={finish} onResend={async () => setSent(await online!.sendDeleteCode())} />;
  return (
    <div className={styles.form}>
      <p className={styles.text}>This deletes the copy that is online, for every device that uses it. It cannot be undone.</p>
      <p className={styles.text}>The workouts on this phone stay. After this, they are only here. To be sure it is you, a code is sent to {email}.</p>
      {problem && <p className="failed" role="alert">{problem}</p>}
      <button type="button" className={`button primary ${styles.main}`} disabled={busy} onClick={() => void start()}>{busy ? 'One moment…' : 'Email me a code'}</button>
    </div>
  );
}
