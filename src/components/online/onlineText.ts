import type { OnlineStatus } from '../../application/online/onlineBackup';
import { Refused, Unreachable } from '../../application/online/ports';

type On = Extract<OnlineStatus, { is: 'on' }>;

const timeOf = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** In a few words, for a row. */
export function onlineSummary({ sync, doneAt }: On): string {
  switch (sync) {
    case 'done': return `Everything is backed up, ${timeOf(doneAt!)}`;
    case 'saving': return 'Backing up…';
    case 'waiting': return 'Your last changes go up in a moment';
    case 'signed-out': return 'Stopped. Sign in again to carry on';
    case 'failed': return 'The last backup did not work';
  }
}

export function onlineText({ sync, doneAt, problem }: On): string {
  const last = doneAt ? ` Everything was last backed up on ${timeOf(doneAt)}.` : '';
  switch (sync) {
    case 'done': return `Everything is backed up. Last checked on ${timeOf(doneAt!)}.`;
    case 'saving': return 'Backing up…';
    case 'waiting': return `Your last changes will be backed up in a moment.${last}`;
    case 'signed-out': return `This phone was signed out, so new changes are not backed up. Sign in again to carry on.${last}`;
    case 'failed': return `${problem ?? 'The backup did not work.'}${last}`;
  }
}

/** Why something that the user waits for did not work. */
export function reasonOf(error: unknown): string {
  if (error instanceof Unreachable) return 'No connection to the backup. Check your internet, then try again.';
  if (error instanceof Refused) return error.message;
  console.error(error);
  return 'That did not work. Try again.';
}
