import { ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { offerFile } from '../../app/device';
import { useOnline } from '../../app/useOnline';
import { useServices, useTraining } from '../../app/TrainingContext';
import { saveSettings, useSettings } from '../../app/useSettings';
import { useToday } from '../../app/useToday';
import { writeBackup } from '../../application/writeBackup';
import { onlineSummary } from '../../components/online/onlineText';
import { RestoreFile } from '../../components/RestoreFile';
import { Row } from '../../components/Row';
import { ago, dayOf } from '../../components/text';
import type { Gym } from '../../domain/training';
import { CopiesSheet } from './CopiesSheet';
import { OnlineSheet } from './OnlineSheet';
import { RenameGymSheet } from './RenameGymSheet';
import styles from './SettingsPage.module.css';
import { TEXT_SIZES, TextSizeSheet } from './TextSizeSheet';
import { THEME_NAMES, ThemeSheet } from './ThemeSheet';

export function SettingsPage() {
  const { repository, run } = useServices();
  const { library } = useTraining();
  const { theme, textSize, lastBackup } = useSettings();
  const { online, status } = useOnline();
  const today = useToday();
  const [open, setOpen] = useState<'theme' | 'text' | 'online' | 'copies' | Gym | null>(null);
  const close = () => setOpen(null);

  const savedText = lastBackup ? `Last saved: ${ago(dayOf(Date.parse(lastBackup)), today).toLowerCase()}`
    : status.is === 'on' ? 'A copy that you keep yourself' : 'Your workouts are only on this device';

  async function backUp() {
    const now = new Date();
    const saved = await offerFile(`gym-${today}.backup.json`, writeBackup(await repository.readAll(), now));
    if (saved) saveSettings({ lastBackup: now.toISOString() });
  }

  return (
    <div className="page">
      <header className={styles.head}>
        <Link to="/" className={styles.back} aria-label="Back"><ChevronLeft size={24} strokeWidth={1.75} aria-hidden /></Link>
        <h1>Settings</h1>
      </header>
      <h2 className="label">Look</h2>
      <div className="group">
        <Row title="Theme" end={THEME_NAMES[theme]} onClick={() => setOpen('theme')} />
        <Row title="Text size" end={TEXT_SIZES[textSize]} onClick={() => setOpen('text')} />
      </div>
      <h2 className="label">Your workouts</h2>
      <div className="group">
        {online && <Row title="Online backup" detail={status.is === 'on' ? onlineSummary(status) : 'Keeps a copy by itself, and brings it to a new phone'} end={status.is === 'off' && 'Off'} onClick={() => setOpen('online')} />}
        <Row title="Save a backup file" detail={savedText} onClick={() => void run(backUp())} />
        <RestoreFile />
        <Row title="Safety copies" detail="Made by the app every day you open it" onClick={() => setOpen('copies')} />
      </div>
      {library.gyms.length > 0 && (
        <>
          <h2 className="label">Gyms</h2>
          <div className="group">{library.gyms.map((gym) => <Row key={gym.id} title={gym.name} end="Rename" onClick={() => setOpen(gym)} />)}</div>
        </>
      )}
      <div className={styles.end} />
      {open === 'theme' && <ThemeSheet onClose={close} />}
      {open === 'text' && <TextSizeSheet onClose={close} />}
      {open === 'online' && <OnlineSheet onClose={close} />}
      {open === 'copies' && <CopiesSheet onClose={close} />}
      {open !== null && typeof open === 'object' && <RenameGymSheet gym={open} onClose={close} />}
    </div>
  );
}
