import type { Pair } from '@/features/analytics/types';
import { fmtPct } from '@/utils/format';

interface Props {
  values: Pair<number>;
  /** Accessible description, e.g. "Messages sent". */
  label: string;
  height?: number;
  showShares?: boolean;
  animate?: boolean;
}

/**
 * The spine: one bar split where the two people meet. A thin centre tick marks 50/50,
 * so a lean to either side reads at a glance.
 */
export function SplitBar({ values, label, height = 14, showShares = true, animate = true }: Props) {
  const total = values[0] + values[1];
  const a = total ? values[0] / total : 0.5;
  return (
    <div>
      <div
        role="img"
        aria-label={`${label}: ${fmtPct(a)} and ${fmtPct(1 - a)}`}
        className="relative flex w-full overflow-hidden rounded-full bg-paper-2"
        style={{ height }}
      >
        <div className={`h-full bg-one ${animate ? 'bar-grow' : ''}`} style={{ width: `${a * 100}%`, ['--origin' as string]: 'right' }} />
        <div className={`h-full bg-two ${animate ? 'bar-grow' : ''}`} style={{ width: `${(1 - a) * 100}%`, ['--origin' as string]: 'left' }} />
      </div>
      {showShares && (
        <div className="num mt-1.5 flex justify-between text-sm">
          <span className="text-a font-semibold">{fmtPct(a)}</span>
          <span className="text-b font-semibold">{fmtPct(1 - a)}</span>
        </div>
      )}
    </div>
  );
}
