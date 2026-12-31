import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, RouterProvider } from 'react-router';
import { applyLook } from './app/applyLook';
import { ErrorScreen, RouteError } from './app/ErrorScreen';
import { Shell } from './app/Shell';
import { TrainingProvider } from './app/TrainingContext';
import { OnlineBackup } from './application/online/onlineBackup';
import { SafetyService } from './application/safetyService';
import { TrainingService } from './application/trainingService';
import { ToastProvider } from './components/Toast';
import { DexieGymRepository } from './data/dexieGymRepository';
import { DexieOnlineStore } from './data/dexieOnlineStore';
import { DexieSafetyCopies } from './data/dexieSafetyCopies';
import { HttpBackupServer } from './data/httpBackupServer';
import { HistoryPage } from './pages/History/HistoryPage';
import { PastWorkoutPage } from './pages/History/PastWorkoutPage';
import { LogPage } from './pages/Log/LogPage';
import { ProgressPage } from './pages/Progress/ProgressPage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { WeekPage } from './pages/Week/WeekPage';
import { WorkoutPage } from './pages/Workout/WorkoutPage';
import './theme/tokens.css';
import './theme/base.css';

// The one place that decides what is behind each port.
const repository = new DexieGymRepository();
const safety = new SafetyService(repository, new DexieSafetyCopies());
const service = new TrainingService(repository, safety, () => crypto.randomUUID());

// Without an address in the build there is no online backup, and nothing in the app mentions one.
const address = import.meta.env.VITE_BACKUP_URL as string | undefined;
const online = address
  ? new OnlineBackup({
    repository, safety, store: new DexieOnlineStore(), server: new HttpBackupServer(address),
    alone: (work) => navigator.locks.request('gym-tracker.online', work),
  })
  : null;

// Hash routes work on any static host without rules for its server.
const router = createHashRouter([{
  element: <Shell />,
  errorElement: <RouteError />,
  children: [
    { path: '/', element: <WorkoutPage /> },
    { path: '/log/:stationId', element: <LogPage /> },
    { path: '/week', element: <WeekPage /> },
    { path: '/progress/:stationId?', element: <ProgressPage /> },
    { path: '/history', element: <HistoryPage /> },
    { path: '/history/:workoutId', element: <PastWorkoutPage /> },
    { path: '/settings', element: <SettingsPage /> },
    { path: '*', element: <WorkoutPage /> },
  ],
}]);

applyLook();
// Asks the browser not to clear the workouts when the phone runs low on space.
void navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorScreen>
      <ToastProvider>
        <TrainingProvider repository={repository} service={service} safety={safety} online={online}>
          <RouterProvider router={router} />
        </TrainingProvider>
      </ToastProvider>
    </ErrorScreen>
  </StrictMode>,
);
