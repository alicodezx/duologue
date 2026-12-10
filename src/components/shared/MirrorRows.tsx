import type { ReactNode } from 'react';
import type { Pair } from '@/features/analytics/types';

export interface MirrorRow {
  key: string;
  label: ReactNode;
  values: Pair<number>;
  /** Text shown beside each bar; defaults to the raw value. */
  display?: Pair<string>;
  onSelect?: () => void;
}

interface Props {
  rows: MirrorRow[];
  /** Accessible caption. */
  caption: string;
  /** 'shared': one scale for every bar. 'row': each row compares its own two values (for rows in different units). */
  scale?: 'shared' | 'row';
  rowHeight?: 'tight' | 'normal';
  labelWidth?: string;
}

/**
 * The duet layout: person A grows leftwards from a centre label, person B rightwards,
 * like the two sides of a chat. Rendered as a table for screen readers.
 */
export function MirrorRows({ rows, caption, scale = 'shared', rowHeight = 'normal', labelWidth = '6.5rem' }: Props) {
  const max = Math.max(1e-9, ...rows.flatMap((r) => r.values));
  const denom = (r: MirrorRow): Pair<number> => {
    const m = scale === 'row' ? Math.max(1e-9, r.values[0], r.values[1]) : max;
    return [m, m];
  };
  const tight = rowHeight === 'tight';

  return (
    <table className="w-full border-collapse">
      <caption className="sr-only">{caption}</caption>
      <tbody>
        {rows.map((r, idx) => {
          const content = (
            <>
              <td className="w-1/2 pr-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="num text-a shrink-0 text-xs font-semibold">{r.display?.[0] ?? r.values[0]}</span>
                  <span
                    className={`bar-grow block rounded-l-[2px] bg-cobalt ${tight ? 'h-2.5' : 'h-3.5'}`}
                    style={{ width: `${(r.values[0] / denom(r)[0]) * 78}%`, ['--origin' as string]: 'right', ['--delay' as string]: `${idx * 18}ms` }}
                  />
                </div>
              </td>
              <th
                scope="row"
                className={`text-center font-normal whitespace-nowrap ${tight ? 'text-[11px] text-ink-2' : 'text-sm'}`}
                style={{ width: labelWidth, minWidth: labelWidth }}
              >
                {r.label}
              </th>
              <td className="w-1/2 pl-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`bar-grow block rounded-r-[2px] bg-marigold ${tight ? 'h-2.5' : 'h-3.5'}`}
                    style={{ width: `${(r.values[1] / denom(r)[1]) * 78}%`, ['--delay' as string]: `${idx * 18}ms` }}
                  />
                  <span className="num text-b shrink-0 text-xs font-semibold">{r.display?.[1] ?? r.values[1]}</span>
                </div>
              </td>
            </>
          );
          return (
            <tr
              key={r.key}
              className={`${tight ? 'h-[18px]' : 'h-8'} ${r.onSelect ? 'cursor-pointer hover:bg-paper-2' : ''}`}
              onClick={r.onSelect}
              tabIndex={r.onSelect ? 0 : undefined}
              onKeyDown={r.onSelect ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), r.onSelect!()) : undefined}
            >
              {content}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
