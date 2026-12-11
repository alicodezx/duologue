import { useMemo, useState } from 'react';
import type { DayCount, Pair } from '@/features/analytics/types';
import { fmtDateLong, fmtInt, plural } from '@/utils/format';
import { DAY } from '@/utils/time';
import { EChart } from './EChart';
import { baseText, CHART_PANEL, palette, ramp, tipHead, tipRow, tooltip } from './chartTheme';

interface Props {
  daily: DayCount[];
  names: Pair<string>;
  onDay?: (day: number) => void;
}

const iso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

/** One year of days, like a contribution graph. Year picker on top; click a day to read it. */
export function CalendarHeatmap({ daily, names, onDay }: Props) {
  const years = useMemo(() => [...new Set(daily.map((d) => new Date(d.day * DAY).getUTCFullYear()))], [daily]);
  const [year, setYear] = useState(() => years[years.length - 1]);
  const byIso = useMemo(() => new Map(daily.map((d) => [iso(d.day), d])), [daily]);
  const inYear = useMemo(() => daily.filter((d) => new Date(d.day * DAY).getUTCFullYear() === year), [daily, year]);
  const max = useMemo(() => {
    // Cap the colour scale at the 97th percentile so one huge day doesn't wash out the rest.
    const s = daily.map((d) => d.total).sort((a, b) => a - b);
    return Math.max(1, s[Math.floor(s.length * 0.97)] ?? 1);
  }, [daily]);
  // Every day of the year gets a cell (empty days in the lightest step), so all cells share one shape.
  const yearDays = useMemo(() => {
    const start = Date.UTC(year, 0, 1) / DAY;
    const end = Date.UTC(year + 1, 0, 1) / DAY;
    return Array.from({ length: end - start }, (_, i) => start + i);
  }, [year]);
  const activeDays = inYear.length;
  const total = inYear.reduce((n, d) => n + d.total, 0);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="seg" role="group" aria-label="Year">
          {years.map((y) => (
            <button key={y} type="button" aria-pressed={y === year} onClick={() => setYear(y)} className="num">
              {y}
            </button>
          ))}
        </div>
        <p className="num text-sm text-ink-2">
          {plural(total, 'message')} on {plural(activeDays, 'day')} in {year}
        </p>
      </div>
      <div className={`${CHART_PANEL} overflow-x-auto`}>
        <div className="min-w-[760px]">
          <EChart
            height={170}
            label={`Calendar of messages per day in ${year}. ${activeDays} active days.`}
            deps={[inYear, yearDays, year, max, names]}
            events={{ click: (p) => p.data?.[1] > 0 && onDay?.(Math.floor(Date.parse(p.data[0]) / DAY)) }}
            option={() => {
              const p = palette();
              return {
                tooltip: {
                  ...tooltip(p),
                  formatter: (it: { data: [string, number] }) => {
                    const d = byIso.get(it.data[0]);
                    if (!d) return '';
                    return (
                      tipHead(fmtDateLong(d.day * DAY)) +
                      tipRow(p.a, names[0], fmtInt(d.counts[0])) +
                      tipRow(p.b, names[1], fmtInt(d.counts[1]))
                    );
                  },
                },
                visualMap: { show: false, min: 1, max, inRange: { color: ramp(p).slice(1) }, outOfRange: { color: p.paper2 } },
                calendar: {
                  range: String(year),
                  top: 22, left: 34, right: 6, bottom: 4,
                  cellSize: ['auto', 15],
                  splitLine: { show: false },
                  itemStyle: { color: p.surface, borderColor: p.surface, borderWidth: 0 },
                  dayLabel: { ...baseText(p), firstDay: 1, nameMap: ['S', 'M', 'T', 'W', 'T', 'F', 'S'], margin: 8 },
                  monthLabel: { ...baseText(p), margin: 8 },
                  yearLabel: { show: false },
                },
                series: [
                  {
                    type: 'heatmap', coordinateSystem: 'calendar', data: yearDays.map((day) => [iso(day), byIso.get(iso(day))?.total ?? 0]),
                    itemStyle: { borderColor: p.surface, borderWidth: 3, borderRadius: 4 },
                    emphasis: { itemStyle: { borderColor: p.ink, borderWidth: 2 } },
                  },
                ],
              };
            }}
          />
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-2 text-xs text-ink-2" aria-hidden>
        <span>Fewer</span>
        {ramp().map((c) => (
          <span key={c} className="size-3 rounded-[4px]" style={{ background: c }} />
        ))}
        <span className="num">{fmtInt(max)}+ a day</span>
      </div>
    </div>
  );
}
