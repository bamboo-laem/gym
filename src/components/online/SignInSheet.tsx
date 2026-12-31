import { useState } from 'react';
import { deviceName } from '../../app/device';
import { readPendingCode, savePendingCode } from '../../app/pendingCode';
import { useOnline } from '../../app/useOnline';
import { NameField } from '../NameField';
import { Sheet, useCloseSheet } from '../Sheet';
import { useToast } from '../Toast';
import { CodeForm } from './CodeForm';
import styles from './Online.module.css';
import { reasonOf } from './onlineText';

/** Turns the online backup on, or brings one back. Both are the same: an address, and the code sent to it. */
export const SignInSheet = ({ onClose }: { onClose: () => void }) => <Sheet title="Online backup" onClose={onClose}><SignIn /></Sheet>;

function SignIn() {
  const { online, status } = useOnline();
  const toast = useToast();
  const close = useCloseSheet();
  const [sent, setSent] = useState(readPendingCode);
  const [email, setEmail] = useState(sent?.email ?? (status.is === 'on' ? status.email : ''));

  async function send(to: string) {
    const { challenge } = await online!.sendCode(to);
    const code = { email: to, challenge, askedAt: Date.now() };
    savePendingCode(code);
    setSent(code);
  }

  async function signIn(code: string) {
    const { isNew } = await online!.signIn(sent!.email, sent!, code, deviceName);
    savePendingCode(null);
    toast(isNew ? 'Online backup is on' : 'Signed in. Getting your workouts.');
    close();
  }

  function changeEmail() {
    savePendingCode(null);
    setSent(null);
  }

  if (!sent) return <EmailForm email={email} onChange={setEmail} onSend={send} />;
  return (
    <CodeForm email={sent.email} action="Sign in" onCode={signIn} onResend={() => send(sent.email)}>
      <button type="button" onClick={changeEmail}>Use another email</button>
    </CodeForm>
  );
}

function EmailForm({ email, onChange, onSend }: { email: string; onChange: (email: string) => void; onSend: (email: string) => Promise<void> }) {
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setProblem('Type your whole email address.');
    setBusy(true);
    setProblem('');
    try {
      await onSend(email.trim());
    } catch (error) {
      setProblem(reasonOf(error));
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <p className={styles.text}>Your workouts are copied online by themselves, and come back when you sign in on another phone. There is no password: a code is emailed to you.</p>
      <NameField label="Your email" value={email} kind="email" problem={problem} onChange={(value) => { onChange(value); setProblem(''); }} />
      <button className={`button primary ${styles.main}`} disabled={busy}>{busy ? 'One moment…' : 'Email me a code'}</button>
      <ul className={styles.facts}>
        <li>For now it only works for the person who runs this app.</li>
        <li>Used this before? Type the same email. What is on this phone is kept too.</li>
        <li>The person who runs this app could read the copy.</li>
      </ul>
    </form>
  );
}
