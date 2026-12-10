import type { ReactNode } from 'react';

interface Props {
  id: string;
  /** Chapter number in the story; chapters are a real sequence, so numbering carries meaning. */
  index: number;
  title: string;
  lede?: ReactNode;
  children: ReactNode;
}

export function Chapter({ id, index, title, lede, children }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-32 xl:scroll-mt-24 border-t hairline pt-10 pb-20 md:pt-14">
      <header className="mb-10 grid gap-y-3 md:grid-cols-[4rem_1fr]">
        <span aria-hidden className="display-num text-2xl text-ink-3 md:pt-2">
          {String(index).padStart(2, '0')}
        </span>
        <div>
          <h2 id={`${id}-title`} className="text-[clamp(2rem,4.2vw,3.1rem)] leading-[1.05]">
            {title}
          </h2>
          {lede && <div className="prose-measure mt-4 text-[1.075rem] text-ink-2">{lede}</div>}
        </div>
      </header>
      <div className="md:pl-16">{children}</div>
    </section>
  );
}

/** A labelled sub-block inside a chapter. */
export function Block({ title, note, children, className = '' }: { title: string; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h3 className="font-sans text-[0.95rem] font-semibold tracking-normal text-ink">{title}</h3>
      {note && <p className="mt-1 text-sm text-ink-2">{note}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

/** Collapsible methodology notes. Native <details> keeps it keyboard and screen-reader friendly. */
export function Method({ children, summary = 'How this is measured' }: { children: ReactNode; summary?: string }) {
  return (
    <details className="group mt-8 border-t hairline pt-3 text-sm text-ink-2">
      <summary className="inline-flex min-h-[44px] list-none items-center gap-2 font-medium text-ink hover:text-cobalt-ink [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="inline-block transition-transform group-open:rotate-90">›</span>
        {summary}
      </summary>
      <div className="prose-measure space-y-2 pb-2 pl-4">{children}</div>
    </details>
  );
}
