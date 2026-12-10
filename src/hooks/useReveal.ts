import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './useInView';

/**
 * Reveals each direct child of the returned element as it scrolls into view.
 * Children that are on screen together cascade a beat apart. Children added later
 * (search results, toggled panels) are never hidden. Skipped for reduced motion.
 */
export function useReveal<T extends HTMLElement>(firstDelay = 120, step = 70) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion() || !('IntersectionObserver' in window)) return;
    const mounted = performance.now();
    const io = new IntersectionObserver(
      (entries) => {
        const base = performance.now() - mounted < 600 ? firstDelay : 0;
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e, k) => {
            const el = e.target as HTMLElement;
            el.style.setProperty('--d', `${base + k * step}ms`);
            el.dataset.in = '';
            io.unobserve(el);
          });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0 },
    );
    for (const el of Array.from(root.children) as HTMLElement[]) {
      if (el.dataset.in !== undefined) continue;
      el.dataset.reveal = '';
      io.observe(el);
    }
    return () => io.disconnect();
  }, [firstDelay, step]);
  return ref;
}
