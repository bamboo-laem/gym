import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useRegisterSW } from 'virtual:pwa-register/react';
import styles from './Shell.module.css';
import { useTrainingIfLoaded } from './TrainingContext';
import { useKeepSafe } from './useKeepSafe';

const TABS = [['/', 'Workout'], ['/week', 'Week'], ['/progress', 'Progress'], ['/history', 'History']] as const;

/** Logging belongs to the workout, also in the tabs. */
const isIn = (tab: string, path: string) => (tab === '/' ? path === '/' || path.startsWith('/log/') : path.startsWith(tab));

/** How often a phone that stays open looks for a new version. */
const CHECK_MS = 60 * 60 * 1000;

export function Shell() {
  const loaded = useTrainingIfLoaded() !== undefined;
  const { pathname } = useLocation();
  useKeepSafe();
  const { needRefresh: [ready], updateServiceWorker } = useRegisterSW({
    onRegisteredSW: (_, registration) => { if (registration) setInterval(() => void registration.update().catch(() => {}), CHECK_MS); },
  });
  useEffect(() => { document.documentElement.dataset.ready = String(loaded); }, [loaded]);

  return (
    <div className={styles.shell}>
      {/* Reading from the phone takes a moment. Nothing is shown then, because a flash of "loading" is worse. */}
      <main className={styles.screen}>{loaded && <Outlet />}</main>
      {ready && (
        <button type="button" className={styles.update} onClick={() => void updateServiceWorker(true)}>A new version is ready. <b>Update</b></button>
      )}
      <nav className={styles.tabs} aria-label="Screens">
        {TABS.map(([to, label]) => <Link key={to} to={to} aria-current={isIn(to, pathname) ? 'page' : undefined}>{label}</Link>)}
      </nav>
    </div>
  );
}
