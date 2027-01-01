import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { num } from '../../components/text';
import { prefersCalm } from '../../components/prefersCalm';
import styles from './Wheel.module.css';

/** Closer than this to an end, the wheel gets new notches once it stands still. */
const NEAR_END = 20;
const STILL_MS = 160;

interface Props {
  label: string;
  /** Shown beside the chosen number. */
  unit: string;
  /** Where it starts. To move it from outside, give it a new key. */
  start: number;
  /** The numbers around one, from small to large. */
  around: (value: number) => number[];
  onChange: (value: number) => void;
  /** Called when the chosen number is tapped, to type it instead. */
  onType: () => void;
}

/** A column of numbers that is turned with a finger. It scrolls natively, so that it feels like the phone's own. */
export function Wheel({ label, unit, start, around, onChange, onType }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [middle, setMiddle] = useState(start);
  const [chosen, setChosen] = useState(start);
  const values = useMemo(() => around(middle), [around, middle]);
  const at = values.indexOf(chosen);
  const still = useRef(0);
  const place = useRef(start);

  const rowHeight = () => (box.current!.firstElementChild as HTMLElement).offsetHeight;

  // Before the screen is drawn, so that new notches never show as a jump. Again when the row height changes.
  useLayoutEffect(() => {
    const element = box.current!;
    const put = () => { element.scrollTop = values.indexOf(place.current) * rowHeight(); };
    put();
    // It also reports once at the start, when a turn may have begun already.
    let height = rowHeight();
    const observer = new ResizeObserver(() => {
      if (rowHeight() === height) return;
      height = rowHeight();
      put();
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearTimeout(still.current);
    };
  }, [values]);

  function follow() {
    const index = Math.min(values.length - 1, Math.max(0, Math.round(box.current!.scrollTop / rowHeight())));
    const value = values[index]!;
    if (value !== place.current) {
      place.current = value;
      setChosen(value);
      onChange(value);
    }
    clearTimeout(still.current);
    still.current = window.setTimeout(() => {
      const more = around(value);
      const wantsMore = index < NEAR_END ? more[0]! < values[0]! : index > values.length - NEAR_END && more.at(-1)! > values.at(-1)!;
      if (wantsMore) setMiddle(value);
    }, STILL_MS);
  }

  const turnTo = (index: number) => box.current!.scrollTo({
    top: Math.min(values.length - 1, Math.max(0, index)) * rowHeight(), behavior: prefersCalm() ? 'instant' : 'smooth',
  });

  function onKeyDown(e: KeyboardEvent) {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (by) turnTo(values.indexOf(place.current) + by);
    else if (e.key === 'Enter') onType();
    else return;
    e.preventDefault();
  }

  return (
    <div ref={box} className={styles.wheel} role="spinbutton" tabIndex={0} aria-label={label} aria-valuenow={chosen} aria-valuetext={`${num(chosen)} ${unit}`}
      onScroll={follow} onKeyDown={onKeyDown}>
      {values.map((value, i) => (
        <div key={value} className={i === at ? styles.chosen : undefined} aria-hidden onClick={() => (i === at ? onType() : turnTo(i))}>
          {num(value)}{i === at && <small>{unit}</small>}
        </div>
      ))}
    </div>
  );
}
