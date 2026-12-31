import { saveSettings, useSettings } from '../../app/useSettings';
import { Sheet } from '../../components/Sheet';
import { THEMES, type Theme } from '../../data/settingsStore';
import styles from './ThemeSheet.module.css';

export const THEME_NAMES: Record<Theme, string> = { slate: 'Slate blue', sage: 'Sage', rose: 'Dusty rose' };

/** Applies at once, so that the app behind the sheet shows it. */
export function ThemeSheet({ onClose }: { onClose: () => void }) {
  const { theme } = useSettings();
  return (
    <Sheet title="Theme" onClose={onClose} short>
      <div className={styles.themes}>
        {THEMES.map((one) => (
          <button key={one} type="button" data-swatch={one} aria-pressed={one === theme} className={styles.theme} onClick={() => saveSettings({ theme: one })}>
            <span className={styles.bars} aria-hidden><i /><i /><i /><i /></span>
            {THEME_NAMES[one]}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
