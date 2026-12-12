import { useId } from 'react';

/** The Duologue mark: two chat bubbles, one from each side, overlapping where the conversation happens. */
/** `compact`: on phones, show just the two bubbles (the name stays available to screen readers). */
export function Wordmark({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const clip = useId();
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg aria-hidden width="26" height="22" viewBox="0 0 26 22" className="shrink-0">
        <defs>
          <clipPath id={clip}>
            <path d="M26 14a8 8 0 0 0-8-8h-3a8 8 0 0 0 0 16h8.5a2.5 2.5 0 0 0 2.5-2.5Z" />
          </clipPath>
        </defs>
        <path d="M0 8a8 8 0 0 1 8-8h3a8 8 0 0 1 0 16H2.5A2.5 2.5 0 0 1 0 13.5Z" fill="var(--color-one)" />
        <path d="M26 14a8 8 0 0 0-8-8h-3a8 8 0 0 0 0 16h8.5a2.5 2.5 0 0 0 2.5-2.5Z" fill="var(--color-two)" />
        {/* The overlap is drawn, not blended, so it reads the same on light and dark pages. */}
        <path d="M0 8a8 8 0 0 1 8-8h3a8 8 0 0 1 0 16H2.5A2.5 2.5 0 0 1 0 13.5Z" fill="#16161d" fillOpacity="0.55" clipPath={`url(#${clip})`} />
      </svg>
      <span className={`font-display text-[1.25rem] leading-none font-extrabold tracking-[-0.03em] [font-stretch:125%] ${compact ? 'max-sm:sr-only' : ''}`}>duologue</span>
    </span>
  );
}
