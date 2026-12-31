import { useSyncExternalStore } from 'react';
import type { OnlineStatus } from '../application/online/onlineBackup';
import { useServices } from './TrainingContext';

const OFF: OnlineStatus = { is: 'off' };
const never = () => () => {};

/** The online backup and how it is doing. `online` is null in a build without a server. */
export function useOnline() {
  const { online } = useServices();
  const status = useSyncExternalStore(online?.subscribe ?? never, online?.getStatus ?? (() => OFF));
  return { online, status };
}
