import { ChevronRight } from 'lucide-react';
import styles from './Tappable.module.css';

/** The end of a row, with the arrow that says it can be tapped. */
export const Tappable = ({ text }: { text: string }) => <span className={styles.end}>{text}<ChevronRight size={18} strokeWidth={1.75} aria-hidden /></span>;
