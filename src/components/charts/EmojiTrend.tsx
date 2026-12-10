import type { Pair, PeriodCount } from '@/features/analytics/types';
import { fmtDec, fmtInt, fmtMonthKey } from '@/utils/format';
import { EChart } from './EChart';
import { axis, baseText, escapeHtml, palette, tipRow, tooltip } from './chartTheme';

/** Emoji per 100 messages each month, so busy months don't look emoji-heavy just for being busy. */
export function EmojiTrend({ months, monthly, names }: { months: PeriodCount[]; monthly: Pair<number>[]; names: Pair<string> }) {
  const rate = (w: 0 | 1) => months.map((m, i) => (m.counts[w] ? (monthly[i][w] / m.counts[w]) * 100 : null));
  return (
    <EChart
      height={240}
      label={`Emoji per 100 messages each month for ${names[0]} and ${names[1]}.`}
      deps={[months, monthly, names]}
      option={() => {
        const p = palette();
        const series = [rate(0), rate(1)];
        return {
          grid: { left: 40, right: 12, top: 16, bottom: 28 },
          tooltip: {
            ...tooltip(p),
            trigger: 'axis',
            formatter: (items: { dataIndex: number }[]) => {
              const i = items[0].dataIndex;
              const v = (w: 0 | 1) => (series[w][i] == null ? '—' : `${fmtDec(series[w][i]!)} (${fmtInt(monthly[i][w])})`);
              return `<div style="margin-bottom:4px;opacity:.75">${escapeHtml(fmtMonthKey(months[i].key))} · per 100 messages</div>` + tipRow(p.a, names[0], v(0)) + tipRow(p.b, names[1], v(1));
            },
          },
          xAxis: {
            type: 'category', data: months.map((m) => m.key), boundaryGap: false, ...axis(p), splitLine: { show: false },
            axisLabel: { ...baseText(p), formatter: (k: string) => fmtMonthKey(k, true), hideOverlap: true },
          },
          yAxis: { type: 'value', ...axis(p), axisLine: { show: false } },
          series: [0, 1].map((w) => ({
            name: names[w], type: 'line', data: series[w], showSymbol: false, connectNulls: false, smooth: 0.2,
            lineStyle: { color: w ? p.b : p.a, width: 2, type: w ? [6, 3] : 'solid' }, itemStyle: { color: w ? p.b : p.a },
          })),
        };
      }}
    />
  );
}
