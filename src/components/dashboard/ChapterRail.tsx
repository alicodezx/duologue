import { useLayoutEffect, useRef, useState } from 'react';
import { CHAPTERS, useChapter } from './chapters';

/**
 * Chapter tabs: one sticky strip of pills under the header. The ink pill slides to the
 * chosen chapter on a spring, so switching pages shows where you moved from and to.
 */
export function ChapterRail() {
  const active = useChapter();
  const strip = useRef<HTMLOListElement>(null);
  const [pill, setPill] = useState({ x: 0, w: 0, ready: false });

  useLayoutEffect(() => {
    const measure = (animate: boolean) => {
      const ol = strip.current;
      const link = ol?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!ol || !link) return;
      setPill((p) => ({ x: link.offsetLeft, w: link.offsetWidth, ready: animate && p.w > 0 }));
      ol.scrollTo({ left: link.offsetLeft - ol.clientWidth / 2 + link.offsetWidth / 2, behavior: 'smooth' });
    };
    measure(true);
    const onResize = () => measure(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [active]);

  return (
    <nav aria-label="Chapters" className="sticky top-16 z-20 bg-paper/90 backdrop-blur-md">
      <div className="wrap">
        <ol ref={strip} className="relative flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
          <span
            aria-hidden
            className="pointer-events-none absolute top-2 left-0 h-[38px] rounded-full bg-ink"
            style={{
              width: pill.w,
              transform: `translateX(${pill.x}px)`,
              opacity: pill.w ? 1 : 0,
              transition: pill.ready ? 'transform 560ms var(--spring), width 560ms var(--spring)' : 'none',
            }}
          />
          {CHAPTERS.map(({ id, label }) => (
            <li key={id} className="shrink-0">
              <a
                href={`#/${id}`}
                aria-current={active === id ? 'page' : undefined}
                className={`relative z-[1] flex min-h-[38px] items-center rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors duration-300 ${
                  active === id ? 'text-paper' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {label}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
