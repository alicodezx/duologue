import { useEffect, useState } from 'react';
import { prefersReducedMotion, useInView } from '@/hooks/useInView';

interface Props {
  value: number;
  format?: (n: number) => string;
  className?: string;
  duration?: number;
}

/** Counts up once when first scrolled into view. The final value is always the exact figure. */
export function Counter({ value, format = (n) => Math.round(n).toLocaleString('en-US'), className, duration = 1100 }: Props) {
  const [ref, seen] = useInView<HTMLSpanElement>('0px');
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));

  useEffect(() => {
    if (!seen) return;
    if (prefersReducedMotion()) {
      setShown(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setShown(p === 1 ? value : value * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, value, duration]);

  return (
    <span ref={ref} className={className} aria-label={format(value)}>
      <span aria-hidden>{format(shown)}</span>
    </span>
  );
}
