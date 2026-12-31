import { useLayoutEffect, useRef } from 'react';
import { prefersCalm } from '../../components/prefersCalm';
import { num, weightText } from '../../components/text';
import type { Step } from '../../domain/ladder';
import { REPS, type Unit } from '../../domain/training';
import styles from './Staircase.module.css';

/** How much higher each step is. The stairs move down by as much while they are swiped, which keeps them in view. */
const RISE = 17;

interface Props {
  steps: Step[];
  unit: Unit;
  chosen: number;
  onChoose: (weight: number) => void;
}

/** Every weight as a step that fills up to 12 reps. */
export function Staircase({ steps, unit, chosen, onChoose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const stairs = useRef<HTMLDivElement>(null);
  const chosenAt = steps.findIndex(({ weight }) => weight === chosen);
  const opened = useRef(false);

  const follow = () => {
    const step = (stairs.current!.firstElementChild as HTMLElement).offsetWidth;
    stairs.current!.style.transform = `translateY(${(box.current!.scrollLeft / step) * RISE}px)`;
  };

  // Opens on the chosen weight, and slides to it after a tap.
  useLayoutEffect(() => {
    const step = stairs.current!.children[chosenAt] as HTMLElement;
    const left = step.offsetLeft - (box.current!.clientWidth - step.offsetWidth) / 2;
    box.current!.scrollTo({ left, behavior: opened.current && !prefersCalm() ? 'smooth' : 'instant' });
    opened.current = true;
    follow();
  }, [chosenAt]);

  return (
    <div ref={box} className={styles.box} onScroll={follow}>
      <div ref={stairs} className={styles.stairs} role="group" aria-label="Weights">
        {steps.map(({ weight, best }, i) => (
          <button key={weight} type="button" className={styles.step} aria-pressed={weight === chosen} style={{ bottom: i * RISE }} onClick={() => onChoose(weight)}>
            <span className={styles.weight}>{unit === 'kg' ? weightText(weight, unit) : `No. ${num(weight)}`}</span>
            <span className={styles.bar}><span style={{ width: `${Math.min(1, best / REPS.to) * 100}%` }} /></span>
            <span className={styles.reps}>{best > REPS.to ? `${best} reps` : `${best} of ${REPS.to}`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
