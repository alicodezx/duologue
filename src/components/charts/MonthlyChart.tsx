import type { Pair } from '@/features/analytics/types';
import { fmtMonthKey } from '@/utils/format';
import { ChartLegend } from './ChartLegend';
import { EChart } from './EChart';
import { alpha, axis, baseText, CHART_PANEL, lineSeries, palette, tipHead, tipRow, tooltip } from './chartTheme';

interface Props {
  /** 'YYYY-MM' keys. */
  months: string[];
  /** One value per month for each person; null leaves a gap (not enough data that month). */
  series: Pair<(number | null)[]>;
  names: Pair<string>;
  /** 'line': two lines. 'bars': side-by-side columns. 'share': each person's share of the month, stacked to 100%. */
  kind: 'line' | 'bars' | 'share';
  /** Text alternative for the chart. */
  label: string;
  /** Formats a value for the axis and tooltip. */
  format: (v: number) => string;
  /** First line of the tooltip after the month name. */
  unit?: string;
  height?: number;
  onMonth?: (key: string) => void;
}

/** A two-person monthly series, styled like every other chart in the app. */
export function MonthlyChart({ months, series, names, kind, label, format, unit, height = 240, onMonth }: Props) {
  const total = (i: number) => (series[0][i] ?? 0) + (series[1][i] ?? 0);
  const shown: Pair<(number | null)[]> =
    kind === 'share'
      ? [series[0].map((v, i) => (total(i) ? (v ?? 0) / total(i) : null)), series[1].map((v, i) => (total(i) ? (v ?? 0) / total(i) : null))]
      : series;
  const many = months.length > 18;

  return (
    <div className={CHART_PANEL}>
      <ChartLegend names={names} kind={kind === 'line' ? 'line' : 'bar'} />
      <EChart
        height={height}
        label={label}
        deps={[months, series, names, kind]}
        events={onMonth ? { click: (p) => onMonth(months[p.dataIndex]) } : undefined}
        option={() => {
          const p = palette();
          return {
            grid: { left: 52, right: kind === 'line' ? 22 : 8, top: 16, bottom: 28 },
            tooltip: {
              ...tooltip(p),
              trigger: 'axis',
              axisPointer: kind === 'line' ? { type: 'line', lineStyle: { color: p.ink3, width: 1 } } : { type: 'shadow', shadowStyle: { color: alpha(p.ink, 0.05) } },
              formatter: (items: { dataIndex: number }[]) => {
                const i = items[0].dataIndex;
                const v = (w: 0 | 1) => (series[w][i] == null ? '—' : kind === 'share' ? `${Math.round((shown[w][i] ?? 0) * 100)}% (${format(series[w][i]!)})` : format(series[w][i]!));
                return (
                  tipHead(`${fmtMonthKey(months[i])}${unit ? `, ${unit}` : ''}`) +
                  tipRow(p.a, names[0], v(0)) +
                  tipRow(p.b, names[1], v(1)) +
                  (onMonth ? `<div style="margin-top:6px;opacity:.7;font-size:11.5px">Click to read that month.</div>` : '')
                );
              },
            },
            xAxis: {
              type: 'category', data: months, boundaryGap: kind !== 'line', ...axis(p), splitLine: { show: false },
              axisLabel: { ...baseText(p), formatter: (k: string) => fmtMonthKey(k, true), hideOverlap: true },
            },
            yAxis: {
              type: 'value', ...axis(p), axisLine: { show: false },
              ...(kind === 'share' ? { max: 1, interval: 0.5 } : { minInterval: 1 }),
              axisLabel: { ...baseText(p), formatter: (v: number) => (kind === 'share' ? `${Math.round(v * 100)}%` : format(v)) },
            },
            series: [0, 1].map((w) =>
              kind === 'line'
                ? { name: names[w], data: shown[w], connectNulls: false, ...lineSeries(p, w ? p.b : p.a, w === 1), showSymbol: months.length < 3 }
                : {
                    name: names[w], type: 'bar', data: shown[w], stack: kind === 'share' ? 'share' : undefined,
                    barMaxWidth: kind === 'share' ? 28 : 14, barGap: '12%',
                    itemStyle: {
                      color: w ? p.b : p.a,
                      borderRadius: kind === 'share' ? (w ? [4, 4, 0, 0] : [0, 0, 0, 0]) : [4, 4, 0, 0],
                      borderColor: p.surface, borderWidth: kind === 'share' ? 1 : 0,
                      decal: w === 1 ? { symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [3, 2], rotation: -Math.PI / 4, color: alpha(p.surface, 0.4) } : undefined,
                    },
                  },
            ),
            ...(many && kind !== 'line' ? { dataZoom: [{ type: 'inside', start: 0, end: 100 }] } : {}),
          };
        }}
      />
    </div>
  );
}
