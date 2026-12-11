import type { Pair, PeriodCount, TimelineEvent } from '@/features/analytics/types';
import { fmtInt, fmtMonthKey } from '@/utils/format';
import { monthKey } from '@/utils/time';
import { ChartLegend } from './ChartLegend';
import { EChart } from './EChart';
import { alpha, axis, baseText, CHART_PANEL, lineSeries, palette, tipHead, tipRow, tooltip } from './chartTheme';

interface Props {
  months: PeriodCount[];
  names: Pair<string>;
  /** Surge/slump events, shaded behind the lines. */
  shifts: TimelineEvent[];
  onMonth?: (key: string) => void;
}

/** Monthly messages per person: two lines, different dash patterns so they don't rely on colour alone. */
export function ActivityChart({ months, names, shifts, onMonth }: Props) {
  const keys = months.map((m) => m.key);
  return (
    <div className={CHART_PANEL}>
      <ChartLegend names={names} kind="line" />
      <EChart
        height={300}
        label={`Messages per month for ${names[0]} and ${names[1]}, ${fmtMonthKey(keys[0] ?? '')} to ${fmtMonthKey(keys[keys.length - 1] ?? '')}.`}
        deps={[months, names, shifts]}
        events={{ click: (p) => onMonth?.(keys[p.dataIndex]) }}
        option={() => {
          const p = palette();
          const many = keys.length > 18;
          return {
            animationDuration: 700,
            grid: { left: 46, right: 12, top: 28, bottom: many ? 70 : 30 },
            tooltip: {
              ...tooltip(p),
              trigger: 'axis',
              axisPointer: { type: 'line', lineStyle: { color: p.ink3, width: 1 } },
              formatter: (items: { dataIndex: number }[]) => {
                const m = months[items[0].dataIndex];
                const total = m.counts[0] + m.counts[1];
                return (
                  tipHead(fmtMonthKey(m.key)) +
                  tipRow(p.a, names[0], fmtInt(m.counts[0])) +
                  tipRow(p.b, names[1], fmtInt(m.counts[1])) +
                  `<div style="margin-top:6px;opacity:.7;font-size:11.5px">${fmtInt(total)} in total. Click to read them.</div>`
                );
              },
            },
            xAxis: {
              type: 'category',
              data: keys,
              boundaryGap: false,
              ...axis(p),
              splitLine: { show: false },
              axisLabel: { ...baseText(p), formatter: (k: string) => fmtMonthKey(k, true), hideOverlap: true },
            },
            yAxis: { type: 'value', minInterval: 1, ...axis(p), axisLine: { show: false }, axisLabel: { ...baseText(p), formatter: (v: number) => fmtInt(v) } },
            dataZoom: many
              ? [
                  { type: 'inside', start: 0, end: 100 },
                  {
                    type: 'slider', height: 22, bottom: 8, left: 46, right: 12, borderColor: 'transparent', borderRadius: 11,
                    backgroundColor: p.paper2, fillerColor: alpha(p.ink, 0.05),
                    dataBackground: { lineStyle: { color: p.ink3, width: 1 }, areaStyle: { color: 'transparent' } },
                    selectedDataBackground: { lineStyle: { color: p.ink2, width: 1 }, areaStyle: { color: 'transparent' } },
                    handleIcon: 'path://M3,0 h2 a3,3 0 0 1 3,3 v18 a3,3 0 0 1 -3,3 h-2 a3,3 0 0 1 -3,-3 v-18 a3,3 0 0 1 3,-3 z',
                    handleSize: '85%', handleStyle: { color: p.ink, borderWidth: 0 }, moveHandleSize: 0, brushSelect: false, textStyle: baseText(p),
                    labelFormatter: (i: number) => fmtMonthKey(keys[i] ?? '', true),
                  },
                ]
              : [],
            series: [
              {
                name: names[0], data: months.map((m) => m.counts[0]), ...lineSeries(p, p.a, false), showSymbol: keys.length < 3,
                markLine: {
                  silent: true,
                  symbol: 'none',
                  lineStyle: { color: p.ink3, type: 'solid', width: 1, opacity: 0.55 },
                  label: { ...baseText(p), color: p.ink, position: 'end', distance: 6, formatter: (d: { data: { up: boolean } }) => (d.data.up ? '▲' : '▼') },
                  data: shifts.map((s) => ({ xAxis: monthKey(s.start), up: s.type === 'surge' })),
                },
              },
              {
                name: names[1], data: months.map((m) => m.counts[1]), ...lineSeries(p, p.b, true), showSymbol: keys.length < 3,
              },
            ],
          };
        }}
      />
    </div>
  );
}
