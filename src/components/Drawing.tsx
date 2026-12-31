import type { ReactNode } from 'react';
import type { Equipment } from '../domain/training';

const accent = { stroke: 'var(--drawing, var(--accent))' };
const quiet = { stroke: 'var(--drawing, var(--text-2))' };

const LINES: Record<Equipment, ReactNode> = {
  dumbbell: <><path {...quiet} d="M11 16h10" /><path {...accent} d="M8 9.5h3v13H8zM21 9.5h3v13h-3zM5 12.5v7M27 12.5v7" /></>,
  barbell: <><path {...quiet} d="M2 16h5M10 16h12M25 16h5" /><path {...accent} d="M7 7h3v18H7zM22 7h3v18h-3zM13 11.5v9M19 11.5v9" /></>,
  machine: <><path {...quiet} d="M5 28V4h22v24M16 4v6M10 19h12v4.5H10zM10 23.5h12V28H10z" /><path {...accent} d="M10 10h12v4.5H10zM10 14.5h12V19H10z" /></>,
  cable: <><path {...quiet} d="M4 28V4h18v11M2 28h7" /><path {...accent} d="M14 20c0-3 2-5 4-5h8c2 0 4 2 4 5" /></>,
  body: <><path {...accent} d="M16 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" /><path {...quiet} d="M7 15l9-2 9 2M16 13v8M16 21l-5 8M16 21l5 8" /></>,
};

/** The equipment, always beside words that say the same. */
export const Drawing = ({ of, size = 30 }: { of: Equipment; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{LINES[of]}</svg>
);
