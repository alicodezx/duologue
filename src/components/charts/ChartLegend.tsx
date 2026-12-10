import type { Pair } from '@/features/analytics/types';

const HATCH =
  'repeating-linear-gradient(-45deg, var(--color-two-chart) 0 3px, color-mix(in srgb, var(--color-two-chart) 60%, var(--color-raised)) 3px 5px)';

/**
 * Legend for the two-person charts. Each key repeats the chart's own mark (solid vs dashed line,
 * solid vs hatched bar) so identity never rests on colour alone. Names stay in text ink.
 */
export function ChartLegend({ names, kind }: { names: Pair<string>; kind: 'line' | 'bar' }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-hidden>
      {names.map((n, w) => (
        <li key={w} className="flex items-center gap-2">
          {kind === 'line' ? (
            <svg width="22" height="8" viewBox="0 0 22 8" className="shrink-0">
              <line x1="1" y1="4" x2="21" y2="4" strokeWidth="2.5" strokeLinecap="round"
                stroke={`var(--color-${w ? 'two' : 'one'}-chart)`} strokeDasharray={w ? '5 4' : undefined} />
            </svg>
          ) : (
            <span className="size-3 shrink-0 rounded-[4px_4px_1px_1px]" style={{ background: w ? HATCH : 'var(--color-one-chart)' }} />
          )}
          <span className="font-medium text-ink">{n}</span>
        </li>
      ))}
    </ul>
  );
}
