export type TextSize = 'small' | 'medium' | 'large';
/** Saved on phones, so never rename one. Their colors are in tokens.css. */
export const THEMES = ['slate', 'sage', 'rose'] as const;
export type Theme = (typeof THEMES)[number];

/** A code that was sent and not typed yet. An iPhone may reload the app while the user looks for it in Mail. */
export interface PendingCode {
  email: string;
  challenge: string;
  askedAt: number;
}

export interface Settings {
  theme: Theme;
  textSize: TextSize;
  /** How far one notch of the weight wheel goes, for each station that has its own. */
  steps: Record<string, number>;
  /** ISO time of the last backup file, or null if there has not been one. */
  lastBackup: string | null;
  pendingCode: PendingCode | null;
}

const KEY = 'gym-tracker.settings';
const DEFAULTS: Settings = { theme: 'slate', textSize: 'small', steps: {}, lastBackup: null, pendingCode: null };

function load(): Settings {
  try {
    const saved = { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) };
    return THEMES.includes(saved.theme) ? saved : { ...saved, theme: DEFAULTS.theme };
  } catch {
    return DEFAULTS;
  }
}

let current = load();
const listeners = new Set<() => void>();

export const settingsStore = {
  get: () => current,
  set: (change: Partial<Settings>) => {
    current = { ...current, ...change };
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      // Preferences still apply until the app closes.
    }
    listeners.forEach((listener) => listener());
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};
