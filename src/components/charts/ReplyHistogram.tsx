import type { Pair } from '@/features/analytics/types';
import { fmtDuration, fmtInt, fmtPct } from '@/utils/format';
import { EChart } from './EChart';
import { axis, baseText, palette, tipRow, tooltip } from './chartTheme';

interface Props {
  bins: number[];
  histograms: Pair<number[]>;
  names: Pair<string>;
  /** Buckets above this bound cannot contain replies (they exceed the session gap) and are hidden. */
  maxMs: number;
}

const binLabel = (bins: number[], i: number) => {
  const hi = bins[i];
  const lo = i === 0 ? 0 : bins[i - 1];
  if (i === 0) return `≤${fmtDuration(hi)}`;
  return `${fmtDuration(lo)}–${fmtDuration(hi)}`;
};

/** Share of each person's replies in each time bucket, so people with different volumes compare fairly. */
export function ReplyHistogram({ bins, histograms, names, maxMs }: Props) {
  const last = bins.findIndex((b) => b >= maxMs);
  const n = last === -1 ? bins.length : last + 1;
  const labels = Array.from({ length: n }, (_, i) => binLabel(bins, i));
  const totals = histograms.map((h) => h.reduce((a, b) => a + b, 0) || 1);
  const shares = histograms.map((h, w) => h.slice(0, n).map((v) => v / totals[w]));

  return (
    <EChart
      height={280}
      label={`Histogram of reply times for ${names[0]} and ${names[1]}.`}
      deps={[histograms, names, n]}
      option={() => {
        const p = palette();
        return {
          grid: { left: 40, right: 8, top: 16, bottom: 44 },
          tooltip: {
            ...tooltip(p),
            trigger: 'axis',
            axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(127,127,127,0.08)' } },
            formatter: (items: { dataIndex: number }[]) => {
              const i = items[0].dataIndex;
              return (
                `<div style="margin-bottom:4px;opacity:.75">Replies in ${labels[i]}</div>` +
                tipRow(p.a, names[0], `${fmtPct(shares[0][i])} (${fmtInt(histograms[0][i])})`) +
                tipRow(p.b, names[1], `${fmtPct(shares[1][i])} (${fmtInt(histograms[1][i])})`)
              );
            },
          },
          xAxis: { type: 'category', data: labels, ...axis(p), splitLine: { show: false }, axisLabel: { ...baseText(p), interval: 0, rotate: 35 } },
          yAxis: { type: 'value', ...axis(p), axisLine: { show: false }, axisLabel: { ...baseText(p), formatter: (v: number) => fmtPct(v) } },
          series: [0, 1].map((w) => ({
            name: names[w], type: 'bar', data: shares[w], barGap: '8%', barCategoryGap: '28%',
            itemStyle: {
              color: w === 0 ? p.a : p.b,
              borderRadius: [2, 2, 0, 0],
              // Pattern cue for person B so the series differ beyond colour.
              decal: w === 1 ? { symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [2, 3], rotation: -Math.PI / 4, color: 'rgba(0,0,0,0.12)' } : undefined,
            },
          })),
        };
      }}
    />
  );
}
