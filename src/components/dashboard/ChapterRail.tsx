import { useEffect, useRef, useState } from 'react';

export const CHAPTERS = [
  ['overview', 'Overview'],
  ['rhythm', 'When'],
  ['replies', 'Replies'],
  ['voices', 'Voices'],
  ['emoji', 'Emoji'],
  ['awards', 'Awards'],
  ['timeline', 'Timeline'],
  ['explore', 'Read it back'],
  ['method', 'Method & privacy'],
] as const;

function useActiveChapter() {
  const [active, setActive] = useState<string>(CHAPTERS[0][0]);
  useEffect(() => {
    const els = CHAPTERS.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-20% 0px -70% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

/** Chapter navigation: a vertical rail on wide screens, a scrolling strip under the header on small ones. */
export function ChapterRail() {
  const active = useActiveChapter();
  const strip = useRef<HTMLOListElement>(null);
  // Keep the active chip visible in the mobile strip (horizontal scroll only, never moves the page).
  useEffect(() => {
    const ol = strip.current;
    const chip = ol?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!ol || !chip || ol.offsetParent === null) return;
    ol.scrollTo({ left: chip.offsetLeft - ol.clientWidth / 2 + chip.offsetWidth / 2, behavior: 'smooth' });
  }, [active]);
  return (
    <>
      <nav aria-label="Chapters" className="sticky top-24 hidden self-start xl:block">
        <ol className="space-y-0.5 border-l hairline">
          {CHAPTERS.map(([id, label], i) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={active === id ? 'true' : undefined}
                className={`-ml-px flex min-h-[36px] items-center gap-3 border-l-2 pl-4 text-sm transition-colors ${
                  active === id ? 'border-ink font-semibold text-ink' : 'border-transparent text-ink-2 hover:text-ink'
                }`}
              >
                <span className="num w-4 text-xs text-ink-3">{i + 1}</span>
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <nav aria-label="Chapters" className="sticky top-16 z-20 -mx-[clamp(1.25rem,4vw,2.5rem)] border-b hairline bg-paper/95 backdrop-blur-[6px] xl:hidden">
        <ol ref={strip} className="relative flex gap-1 overflow-x-auto px-[clamp(1.25rem,4vw,2.5rem)] py-2 [scrollbar-width:none]">
          {CHAPTERS.map(([id, label]) => (
            <li key={id} className="shrink-0">
              <a
                href={`#${id}`}
                aria-current={active === id ? 'true' : undefined}
                className={`flex min-h-[36px] items-center rounded-full px-3 text-sm whitespace-nowrap ${
                  active === id ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
