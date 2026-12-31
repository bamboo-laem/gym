import { Search, X } from 'lucide-react';
import styles from './SearchField.module.css';

export const SearchField = ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => (
  <div className={styles.search}>
    <Search size={18} aria-hidden />
    <input type="text" value={value} placeholder={label} aria-label={label} autoComplete="off" autoCorrect="off" enterKeyHint="search"
      onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    {value && <button type="button" aria-label="Clear" onClick={() => onChange('')}><X size={18} aria-hidden /></button>}
  </div>
);
