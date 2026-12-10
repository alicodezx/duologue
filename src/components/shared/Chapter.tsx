import type { CSSProperties, ReactNode } from 'react';
import { RiseText } from './RiseText';
import { useReveal } from '@/hooks/useReveal';

interface Props {
  id: string;
  /** Position in the story (kept as a data attribute; not shown). */
  index: number;
  title: string;
  lede?: ReactNode;
  children: ReactNode;
}

export function Chapter({ id, index, title, lede, children }: Props) {
  const body = useReveal<HTMLDivElement>();
  return (
    <section id={id} data-chapter={index} aria-labelledby={`${id}-title`} className="scroll-mt-32 pt-12 pb-16 md:pt-16">
      <header className="mb-10 md:mb-12">
        <h2 id={`${id}-title`} tabIndex={-1} className="text-[clamp(2.1rem,5.4vw,4rem)] outline-none" aria-label={title}>
          <span aria-hidden>
            <RiseText text={title} />
          </span>
        </h2>
        {lede && (
          <div className="anim-rise prose-measure mt-4 text-[1.1rem] leading-relaxed text-ink-2" style={{ '--d': '220ms' } as CSSProperties}>
            {lede}
          </div>
        )}
      </header>
      <div ref={body}>{children}</div>
    </section>
  );
}

/** A labelled sub-block inside a chapter. */
export function Block({ title, note, children, className = '' }: { title: string; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h3 className="text-[1.15rem] tracking-[-0.015em] text-ink">{title}</h3>
      {note && <p className="mt-1 text-sm text-ink-2">{note}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

/** Collapsible methodology notes. Native <details> keeps it keyboard and screen-reader friendly. */
export function Method({ children, summary = 'How this is measured' }: { children: ReactNode; summary?: string }) {
  return (
    <details className="group mt-8 rounded-[var(--radius-ctl)] bg-paper-2 px-4 text-sm text-ink-2">
      <summary className="inline-flex min-h-[44px] list-none items-center gap-2 font-medium text-ink [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="inline-block transition-transform group-open:rotate-90">›</span>
        {summary}
      </summary>
      <div className="prose-measure space-y-2 pb-4 pl-4">{children}</div>
    </details>
  );
}
