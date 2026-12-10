import { fmtHour, fmtInt, WEEKDAYS } from '@/utils/format';
import { EChart } from './EChart';
import { baseText, CHART_PANEL, palette, ramp, tipHead, tooltip } from './chartTheme';

/** When the conversation happens: weekday × hour, both people combined. */
export function DayHourHeatmap({ grid }: { grid: number[][] }) {
  const data: [number, number, number][] = [];
  let max = 1;
  grid.forEach((row, d) =>
    row.forEach((v, h) => {
      data.push([h, d, v]);
      max = Math.max(max, v);
    }),
  );
  return (
    <div className={`${CHART_PANEL} overflow-x-auto`}>
      <div className="min-w-[640px]">
        <EChart
          height={250}
          label="Heatmap of messages by weekday and hour of day."
          deps={[grid]}
          option={() => {
            const p = palette();
            return {
              grid: { left: 40, right: 4, top: 4, bottom: 26 },
              tooltip: {
                ...tooltip(p),
                formatter: (it: { data: [number, number, number] }) =>
                  tipHead(`${WEEKDAYS[it.data[1]]}s, ${fmtHour(it.data[0])}`) + `<b style="font-weight:650">${fmtInt(it.data[2])}</b> messages`,
              },
              xAxis: {
                type: 'category', data: Array.from({ length: 24 }, (_, h) => h), axisLine: { show: false }, axisTick: { show: false },
                axisLabel: { ...baseText(p), interval: 2, formatter: (h: string) => fmtHour(Number(h)).replace(' ', '') },
                splitArea: { show: false },
              },
              yAxis: {
                type: 'category', data: WEEKDAYS.map((d) => d.slice(0, 3)), inverse: true, axisLine: { show: false }, axisTick: { show: false },
                axisLabel: baseText(p),
              },
              visualMap: { show: false, min: 0, max, inRange: { color: ramp(p) } },
              series: [
                {
                  type: 'heatmap', data,
                  itemStyle: { borderColor: p.surface, borderWidth: 2, borderRadius: 5 },
                  emphasis: { itemStyle: { borderColor: p.ink, borderWidth: 2 } },
                },
              ],
            };
          }}
        />
      </div>
    </div>
  );
}
