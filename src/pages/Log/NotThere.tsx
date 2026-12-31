import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';

/** Long enough for a station that was saved a moment ago to arrive. */
const WAIT_MS = 1500;

/** Goes back to the exercises when there is nothing to log on: the workout has ended, or a backup replaced the exercise. */
export function NotThere() {
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  return waited && <Navigate to="/" replace />;
}
