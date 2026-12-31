import { useEffect, useState, type ReactNode } from 'react';
import { NameField } from '../NameField';
import styles from './Online.module.css';
import { reasonOf } from './onlineText';

interface Props {
  email: string;
  action: string;
  danger?: boolean;
  /** Fails with a reason that is shown. */
  onCode: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  /** Other things to do instead. */
  children?: ReactNode;
}

const RESEND_AFTER_S = 30;

export function CodeForm({ email, action, danger = false, onCode, onResend, children }: Props) {
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_AFTER_S);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function submit() {
    if (busy) return;
    if (!/^\d{6,10}$/.test(code)) return setProblem('Type the code from the email. It has only digits.');
    setBusy(true);
    setProblem('');
    try {
      await onCode(code);
    } catch (error) {
      setProblem(reasonOf(error));
      setBusy(false);
    }
  }

  async function resend() {
    setWait(RESEND_AFTER_S);
    setProblem('');
    setCode('');
    try {
      await onResend();
    } catch (error) {
      setProblem(reasonOf(error));
    }
  }

  return (
    <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <p className={styles.text}>A code is on its way to <b>{email}</b>. It works for 10 minutes. If you do not see it, look in your spam folder.</p>
      <NameField label="Code" value={code} kind="code" problem={problem} onChange={(value) => { setCode(value.replace(/\D/g, '')); setProblem(''); }} />
      <button className={`button primary ${danger ? 'danger' : ''} ${styles.main}`} disabled={busy}>{busy ? 'One moment…' : action}</button>
      <div className={styles.others}>
        <button type="button" disabled={wait > 0} onClick={() => void resend()}>{wait > 0 ? `Send another code in ${wait} s` : 'Send another code'}</button>
        {children}
      </div>
    </form>
  );
}
