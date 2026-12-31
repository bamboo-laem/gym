import { useState } from 'react';
import { useOnline } from '../../app/useOnline';
import { Row } from '../Row';
import { onlineSummary } from './onlineText';
import { SignInSheet } from './SignInSheet';

/** For a phone without workouts, which may belong to someone who has them online. */
export function SignInRow() {
  const { online, status } = useOnline();
  const [open, setOpen] = useState(false);
  if (!online || status.is === 'loading') return null;
  return (
    <div>
      <Row title="Sign in to the online backup" detail={status.is === 'on' ? onlineSummary(status) : 'Bring your workouts to this phone'} onClick={() => setOpen(true)} />
      {open && <SignInSheet onClose={() => setOpen(false)} />}
    </div>
  );
}
