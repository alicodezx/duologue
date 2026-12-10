import type { Pair, PeriodCount, TimelineEvent } from '@/features/analytics/types';
import { fmtInt, fmtMonthKey } from '@/utils/format';
import { monthKey } from '@/utils/time';
import { EChart } from './EChart';
import { axis, baseText, escapeHtml, palette, tipRow, tooltip } from './chartTheme';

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
          grid: { left: 44, right: 16, top: 26, bottom: many ? 64 : 30 },
          tooltip: {
            ...tooltip(p),
            trigger: 'axis',
            axisPointer: { type: 'line', lineStyle: { color: p.ink3 } },
            formatter: (items: { dataIndex: number }[]) => {
              const m = months[items[0].dataIndex];
              const total = m.counts[0] + m.counts[1];
              return (
                `<div style="margin-bottom:4px;opacity:.75">${escapeHtml(fmtMonthKey(m.key))}</div>` +
                tipRow(p.a, names[0], fmtInt(m.counts[0])) +
                tipRow(p.b, names[1], fmtInt(m.counts[1])) +
                `<div style="margin-top:4px;opacity:.75">${fmtInt(total)} total · click to read</div>`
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
          yAxis: { type: 'value', ...axis(p), axisLine: { show: false }, axisLabel: { ...baseText(p), formatter: (v: number) => fmtInt(v) } },
          dataZoom: many
            ? [
                { type: 'inside', start: 0, end: 100 },
                {
                  type: 'slider', height: 22, bottom: 8, borderColor: p.rule, backgroundColor: p.paper2,
                  fillerColor: 'rgba(127,127,127,0.12)', dataBackground: { lineStyle: { color: p.ink3 }, areaStyle: { color: p.rule } },
                  selectedDataBackground: { lineStyle: { color: p.a }, areaStyle: { color: p.aSoft } },
                  handleStyle: { color: p.paper, borderColor: p.ink3 }, moveHandleSize: 0, textStyle: baseText(p),
                  labelFormatter: (i: number) => fmtMonthKey(keys[i] ?? '', true),
                },
              ]
            : [],
          series: [
            {
              name: names[0], type: 'line', data: months.map((m) => m.counts[0]), symbol: 'circle', symbolSize: 5, showSymbol: false,
              lineStyle: { color: p.a, width: 2 }, itemStyle: { color: p.a },
              emphasis: { focus: 'series' },
              markLine: {
                silent: true,
                symbol: 'none',
                lineStyle: { color: p.ink3, type: [3, 3], width: 1 },
                label: { ...baseText(p), position: 'end', formatter: (d: { data: { up: boolean } }) => (d.data.up ? '▲' : '▼') },
                data: shifts.map((s) => ({ xAxis: monthKey(s.start), up: s.type === 'surge' })),
              },
            },
            {
              name: names[1], type: 'line', data: months.map((m) => m.counts[1]), symbol: 'circle', symbolSize: 5, showSymbol: false,
              lineStyle: { color: p.b, width: 2, type: [6, 3] }, itemStyle: { color: p.b },
              emphasis: { focus: 'series' },
            },
          ],
        };
      }}
    />
  );
}
