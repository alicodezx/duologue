import { useMemo } from 'react';
import { MessageQuote } from '@/components/shared/MessageQuote';
import { fmtDateLong, plural } from '@/utils/format';
import { useDash } from './DashboardContext';

const DAY_MONTH = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });

/**
 * Today's date in earlier years: how much was said and a taste of it. Message times are wall-clock
 * values stored as UTC, so they are compared with today's date on the viewer's own calendar.
 */
export function OnThisDay() {
  const { a, messages, explore } = useDash();
  const today = new Date();
  const month = today.getMonth();
  const date = today.getDate();
  const thisYear = today.getFullYear();

  const years = useMemo(() => {
    const byYear = new Map<number, typeof messages>();
    for (const m of messages) {
      if (m.kind === 'system' || (m.sender !== a.names[0] && m.sender !== a.names[1])) continue;
      const d = new Date(m.ts);
      if (d.getUTCMonth() !== month || d.getUTCDate() !== date || d.getUTCFullYear() >= thisYear) continue;
      const list = byYear.get(d.getUTCFullYear()) ?? [];
      list.push(m);
      byYear.set(d.getUTCFullYear(), list);
    }
    return [...byYear.entries()].sort((x, y) => y[0] - x[0]);
  }, [messages, a.names, month, date, thisYear]);

  const label = DAY_MONTH.format(today);

  return (
    <section aria-labelledby="on-this-day" className="mb-12">
      <h3 id="on-this-day" className="text-[1.15rem] tracking-[-0.015em]">
        On this day, {label}
      </h3>
      {years.length === 0 ? (
        <p className="mt-1 text-sm text-ink-2">Nothing was said on {label} in earlier years. Come back on another day.</p>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {years.map(([year, list]) => {
            const ago = thisYear - year;
            const preview = list.filter((m) => m.kind === 'text').slice(0, 2);
            const dayStart = Date.UTC(year, month, date);
            return (
              <article key={year} className="panel p-5">
                <p className="text-sm text-ink-2">
                  {ago === 1 ? 'A year ago' : `${ago} years ago`}, {fmtDateLong(dayStart)}
                </p>
                <p className="display-num mt-1 text-[1.8rem] leading-none">{plural(list.length, 'message')}</p>
                <div className="mt-4 space-y-3">
                  {preview.map((m) => (
                    <MessageQuote key={m.i} m={m} names={a.names} clamp={140} align="start" />
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-quiet mt-4 text-sm"
                  onClick={() => explore({ from: dayStart, to: dayStart, sort: 'oldest', label: `On this day in ${year}` })}
                >
                  Read that day
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
