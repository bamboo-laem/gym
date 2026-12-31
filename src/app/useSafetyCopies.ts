import { useEffect, useState } from 'react';
import type { CopyInfo } from '../application/ports';
import { useServices } from './TrainingContext';

/** Newest first. Undefined while loading. Copies are made rarely, so this reads once for each value of `again`. */
export function useSafetyCopies(again?: unknown): CopyInfo[] | undefined {
  const { safety } = useServices();
  const [copies, setCopies] = useState<CopyInfo[]>();
  useEffect(() => {
    let wanted = true;
    const show = (found: CopyInfo[]) => { if (wanted) setCopies(found); };
    safety.listCopies().then(show, (error: unknown) => {
      console.error(error);
      show([]);
    });
    return () => { wanted = false; };
  }, [safety, again]);
  return copies;
}
