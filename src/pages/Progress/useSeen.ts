import { useEffect, useRef, useState } from 'react';

/** True from when an element is on the screen, or a little below it. So that a long list loads only what is looked at. */
export function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [isSeen, setSeen] = useState(false);
  useEffect(() => {
    if (isSeen) return;
    const element = ref.current!;
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) setSeen(true); },
      { root: element.closest('.page'), rootMargin: '0px 0px 50% 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [isSeen]);
  return [ref, isSeen] as const;
}
