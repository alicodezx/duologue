import { useDash } from './DashboardContext';
import { comparisonName, comparisonPeriod, periodLabel } from '@/features/analytics/periods';

/**
 * How a figure changed against the period before the chosen one: "↑ 18% on 2024". Shown only while a
 * period is chosen and the period before it had messages. Neutral wording: more isn't better.
 */
export function Delta({ now, before, className = '' }: { now: number; before: number | undefined; className?: string }) {
  const { range, baseline } = useDash();
  if (!range || !baseline || before === undefined || !Number.isFinite(before)) return null;
  const vs = comparisonName(range);
  const dates = periodLabel(comparisonPeriod(range));
  if (before === 0) return now > 0 ? <span className={`text-xs opacity-80 ${className}`}>new since {vs}</span> : null;
  const change = (now - before) / before;
  const pct = Math.round(Math.abs(change) * 100);
  return (
    <span className={`num text-xs opacity-80 ${className}`} title={`Compared with ${dates}`}>
      {pct < 1 ? `About the same as ${vs}` : `${change > 0 ? '↑' : '↓'} ${pct}% on ${vs}`}
    </span>
  );
}
