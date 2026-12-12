import type { Pair, PeriodCount } from '@/features/analytics/types';
import { fmtDec, fmtInt, fmtMonthKey } from '@/utils/format';
import { ChartLegend } from './ChartLegend';
import { EChart } from './EChart';
import { axis, baseText, CHART_PANEL, lineSeries, palette, tipHead, tipRow, tooltip } from './chartTheme';

/** Emoji per 100 messages each month, so busy months don't look emoji-heavy just for being busy. */
export function EmojiTrend({ months, monthly, names }: { months: PeriodCount[]; monthly: Pair<number>[]; names: Pair<string> }) {
  const rate = (w: 0 | 1) => months.map((m, i) => (m.counts[w] ? (monthly[i][w] / m.counts[w]) * 100 : null));
  return (
    <div className={CHART_PANEL}>
      <ChartLegend names={names} kind="line" />
      <EChart
        height={240}
        label={`Emoji per 100 messages each month for ${names[0]} and ${names[1]}.`}
        deps={[months, monthly, names]}
        option={() => {
          const p = palette();
          const series = [rate(0), rate(1)];
          return {
            grid: { left: 40, right: 22, top: 16, bottom: 28 },
            tooltip: {
              ...tooltip(p),
              trigger: 'axis',
              axisPointer: { type: 'line', lineStyle: { color: p.ink3, width: 1 } },
              formatter: (items: { dataIndex: number }[]) => {
                const i = items[0].dataIndex;
                const v = (w: 0 | 1) => (series[w][i] == null ? '—' : `${fmtDec(series[w][i]!)} (${fmtInt(monthly[i][w])})`);
                return tipHead(`${fmtMonthKey(months[i].key)}, emoji per 100 messages`) + tipRow(p.a, names[0], v(0)) + tipRow(p.b, names[1], v(1));
              },
            },
            xAxis: {
              type: 'category', data: months.map((m) => m.key), boundaryGap: false, ...axis(p), splitLine: { show: false },
              axisLabel: { ...baseText(p), formatter: (k: string) => fmtMonthKey(k, true), hideOverlap: true },
            },
            yAxis: { type: 'value', ...axis(p), axisLine: { show: false } },
            series: [0, 1].map((w) => ({
              name: names[w], data: series[w], connectNulls: false, ...lineSeries(p, w ? p.b : p.a, w === 1),
            })),
          };
        }}
      />
    </div>
  );
}
