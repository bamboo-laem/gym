import type { Snapshot } from './ports';

// Apart from readBackup, whose checks bring in a large library that is not needed to start the app.

/** Rises together with the version of the database. */
export const BACKUP_VERSION = 1;
export const BACKUP_APP = 'gym-tracker';

export const writeBackup = (snapshot: Snapshot, now: Date): string =>
  JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...snapshot });
