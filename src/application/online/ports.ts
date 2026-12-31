/** A record as the server keeps it: a key such as "workout/abc", and text that only the app reads. Null once deleted. */
export interface RemoteRecord {
  key: string;
  revision: number;
  content: string | null;
}

export interface RecordChange {
  key: string;
  /** The revision that this phone last saw, or 0. The server writes nothing over a newer one. */
  base: number;
  content: string | null;
}

/** An emailed code belongs to the request that asked for it. */
export interface SentCode {
  challenge: string;
}

export interface BackupServer {
  sendCode(email: string): Promise<SentCode>;
  signIn(request: { email: string; challenge: string; code: string; deviceName: string }): Promise<{ token: string; account: string; isNew: boolean }>;
  devices(token: string): Promise<{ id: string; isThisDevice: boolean }[]>;
  /** Without a device, it signs out this one. */
  signOut(token: string, deviceId?: string): Promise<void>;
  sendDeleteCode(token: string): Promise<SentCode>;
  deleteAccount(token: string, request: { challenge: string; code: string }): Promise<void>;
  /** Answers with every record that was sent, as it is stored now. */
  push(token: string, records: RecordChange[]): Promise<{ account: string; revision: number; records: RemoteRecord[] }>;
  /** Everything that came after a revision, oldest first. */
  changes(token: string, after: number): Promise<{ account: string; records: RemoteRecord[] }>;
}

/** The server understood, and said no. The message is fit to show. */
export class Refused extends Error {
  constructor(readonly code: string, message: string, readonly retryAfterSeconds: number | null = null) {
    super(message);
  }
}

/** There was no answer, so nobody knows whether the request was carried out. */
export class Unreachable extends Error {
  constructor() {
    super('The online backup cannot be reached. Your workouts are safe on this phone, and will be backed up later.');
  }
}

export interface OnlineState {
  /** Empty when signed out. The rest is kept, so that signing in again does not start from nothing. */
  token: string;
  /** The user signed out, and it is not something to warn about. */
  isOff: boolean;
  email: string;
  account: string;
  /** Everything up to this revision has been read. */
  cursor: number;
  /** ISO time of the last moment at which everything was backed up. */
  doneAt: string | null;
}

/** What the phone knows of the online backup, kept apart from the workouts. Losing it costs one more comparison. */
export interface OnlineStore {
  readState(): Promise<OnlineState | null>;
  saveState(state: OnlineState): Promise<void>;
  /** Forgets everything, the state included. */
  clear(): Promise<void>;
  /** The records as they were last seen online. All of them, or those with these keys. */
  records(keys?: string[]): Promise<RemoteRecord[]>;
  saveRecords(records: RemoteRecord[]): Promise<void>;
  /** Forgets the records, but not the sign-in or what the user deleted. */
  forgetRecords(state: OnlineState): Promise<void>;
  /** Workouts that the user deleted. Any other that is gone was lost, and is brought back. */
  deleted(): Promise<Set<string>>;
  noteDeleted(workoutIds: string[]): Promise<void>;
  dropDeleted(workoutIds: string[]): Promise<void>;
}
