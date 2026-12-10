import { useMemo } from 'react';
import { ActivityChart } from '@/components/charts/ActivityChart';
import { CalendarHeatmap } from '@/components/charts/CalendarHeatmap';
import { DayHourHeatmap } from '@/components/charts/DayHourHeatmap';
import { Block, Chapter } from '@/components/shared/Chapter';
import { MirrorRows } from '@/components/shared/MirrorRows';
import { Name } from '@/components/shared/Person';
import { fmtDate, fmtDateLong, fmtDuration, fmtHour, fmtInt, fmtMonthKey, fmtSpan, WEEKDAYS } from '@/utils/format';
import { DAY } from '@/utils/time';
import { useDash } from './DashboardContext';

const argmax = (xs: number[]) => xs.reduce((best, v, i) => (v > xs[best] ? i : best), 0);

export function RhythmChapter() {
  const { a, explore } = useDash();
  const r = a.rhythm;
  const names = a.names;

  const facts = useMemo(() => {
    const hourTotals = r.hourly.map((h) => h[0] + h[1]);
    const dayTotals = r.weekday.map((d) => d[0] + d[1]);
    const monthTop = [...r.monthly].sort((x, y) => y.counts[0] + y.counts[1] - (x.counts[0] + x.counts[1]))[0];
    const yearTop = [...r.yearly].sort((x, y) => y.counts[0] + y.counts[1] - (x.counts[0] + x.counts[1]))[0];
    return { hour: argmax(hourTotals), weekday: argmax(dayTotals), monthTop, yearTop };
  }, [r]);

  const shifts = a.timeline.filter((e) => e.type === 'surge' || e.type === 'slump');
  const silence = r.silences[0];
  const streak = r.longestStreak;
  const openDay = (day: number) =>
    explore({ from: day * DAY, to: day * DAY + DAY - 1, sort: 'oldest', label: `Messages on ${fmtDateLong(day * DAY)}` });
  const openMonth = (key: string) => {
    const [y, m] = key.split('-').map(Number);
    explore({ from: Date.UTC(y, m - 1, 1), to: Date.UTC(y, m, 1) - 1, sort: 'oldest', label: `Messages in ${fmtMonthKey(key)}` });
  };

  return (
    <Chapter
      id="rhythm"
      index={2}
      title="When you talk"
      lede={
        <>
          The busiest hour is <strong className="text-ink">{fmtHour(facts.hour)}</strong>, the busiest day{' '}
          <strong className="text-ink">{WEEKDAYS[facts.weekday]}</strong>
          {facts.monthTop && (
            <>
              , and no month beat <strong className="text-ink">{fmtMonthKey(facts.monthTop.key)}</strong> with{' '}
              <span className="num">{fmtInt(facts.monthTop.counts[0] + facts.monthTop.counts[1])}</span> messages
            </>
          )}
          .
        </>
      }
    >
      <Block
        title="Messages per month"
        note={
          shifts.length
            ? '▲ and ▼ mark months that rose or fell sharply against the three months before. Click any month to read it.'
            : 'Click any month to read its messages.'
        }
      >
        <div className="mb-2 flex gap-5 text-sm" aria-hidden>
          <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-one" /> {names[0]}</span>
          <span className="flex items-center gap-2"><span className="h-0.5 w-5 border-t-2 border-dashed border-two" /> {names[1]}</span>
        </div>
        <ActivityChart months={r.monthly} names={names} shifts={shifts} onMonth={openMonth} />
      </Block>

      <Block className="mt-16" title="Every day, at a glance" note="Darker days had more messages. Click a day to read it.">
        <CalendarHeatmap daily={r.daily} names={names} onDay={openDay} />
      </Block>

      <div className="mt-16 grid gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Block title="Around the clock" note={<>Messages by hour: <Name who={0}>{names[0]}</Name> left, <Name who={1}>{names[1]}</Name> right.</>}>
          <MirrorRows
            caption="Messages per hour of day for each person"
            rowHeight="tight"
            labelWidth="3.4rem"
            rows={r.hourly.map((v, h) => ({ key: String(h), label: fmtHour(h), values: v, display: [fmtInt(v[0]), fmtInt(v[1])] }))}
          />
        </Block>

        <div className="space-y-14">
          <Block title="Through the week">
            <MirrorRows
              caption="Messages per weekday for each person"
              labelWidth="6.5rem"
              rows={r.weekday.map((v, d) => ({ key: WEEKDAYS[d], label: WEEKDAYS[d], values: v, display: [fmtInt(v[0]), fmtInt(v[1])] }))}
            />
          </Block>

          <Block title="Busiest days">
            <ol className="panel divide-y divide-rule px-5">
              {r.topDays.slice(0, 5).map((d) => (
                <li key={d.day}>
                  <button
                    type="button"
                    onClick={() => openDay(d.day)}
                    className="group flex min-h-[44px] w-full items-center justify-between gap-4 py-2 text-left hover:bg-paper-2"
                  >
                    <span className="text-sm group-hover:underline">{fmtDateLong(d.day * DAY)}</span>
                    <span className="num text-sm">
                      <span className="text-a">{fmtInt(d.counts[0])}</span>
                      <span className="mx-1.5 text-ink-3">+</span>
                      <span className="text-b">{fmtInt(d.counts[1])}</span>
                      <span className="ml-3 font-semibold">{fmtInt(d.total)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </Block>
        </div>
      </div>

      <Block className="mt-16" title="Weekday by hour" note="Both people combined. Darker cells are busier.">
        <DayHourHeatmap grid={r.grid} />
      </Block>

      <div className="mt-16 grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-panel)] bg-rule sm:grid-cols-2 lg:grid-cols-4">
        {silence && (
          <Fact label="Longest silence" value={fmtDuration(silence.to - silence.from)} note={`${fmtDate(silence.from)} to ${fmtDate(silence.to)}`} />
        )}
        {streak && (
          <Fact
            label="Longest daily streak"
            value={`${fmtInt(streak.length)} days`}
            note={`${fmtDate(streak.startDay * DAY)} to ${fmtDate(streak.endDay * DAY)}`}
          />
        )}
        {facts.yearTop && (
          <Fact label="Biggest year" value={facts.yearTop.key} note={`${fmtInt(facts.yearTop.counts[0] + facts.yearTop.counts[1])} messages`} />
        )}
        <Fact
          label="Active days"
          value={`${fmtInt(a.overview.activeDays)} of ${fmtInt(a.overview.spanDays)}`}
          note={`Something was said on ${Math.round((a.overview.activeDays / Math.max(1, a.overview.spanDays)) * 100)}% of days in ${fmtSpan(a.overview.spanDays)}`}
        />
      </div>

      {r.yearly.length > 1 && (
        <Block className="mt-14" title="Year by year">
          <MirrorRows
            caption="Messages per year for each person"
            labelWidth="4rem"
            rows={r.yearly.map((y) => ({ key: y.key, label: <span className="num">{y.key}</span>, values: y.counts, display: [fmtInt(y.counts[0]), fmtInt(y.counts[1])] }))}
          />
        </Block>
      )}
    </Chapter>
  );
}

export function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="bg-raised p-6">
      <p className="text-sm text-ink-2">{label}</p>
      <p className="num mt-1 font-display text-[1.75rem] leading-tight">{value}</p>
      {note && <p className="num mt-1 text-sm text-ink-2">{note}</p>}
    </div>
  );
}
