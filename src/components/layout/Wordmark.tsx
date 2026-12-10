/** The Duologue mark: two offset bars meeting at a spine — one line from each person. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg aria-hidden width="22" height="18" viewBox="0 0 22 18" className="shrink-0">
        <rect x="0" y="1" width="10" height="4.5" rx="2.25" fill="var(--color-cobalt)" />
        <rect x="12" y="7" width="10" height="4.5" rx="2.25" fill="var(--color-marigold)" />
        <rect x="3" y="13" width="7" height="4.5" rx="2.25" fill="var(--color-cobalt)" />
        <rect x="10.5" y="0" width="1" height="18" fill="currentColor" opacity="0.35" />
      </svg>
      <span className="font-display text-[1.3rem] leading-none tracking-[-0.01em]">Duologue</span>
    </span>
  );
}
