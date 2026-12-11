import { Chapter } from '@/components/shared/Chapter';
import { short } from '@/components/shared/Person';
import { fmtDate, fmtDateLong, fmtDuration, fmtHour, fmtInt, fmtMonthKey, plural } from '@/utils/format';
import { DAY } from '@/utils/time';
import { AWARD_COPY } from './awardCopy';
import { useDash } from './DashboardContext';
import { gapLabel } from './RepliesChapter';

export function AwardsChapter() {
  const { a, explore } = useDash();
  const gap = gapLabel(a.options.sessionGapMs);
  const won = [0, 0];
  a.awards.forEach((w) => w.winner !== null && won[w.winner]++);

  const s = a.sessions;
  const longest = s.longestByMessages[0];
  const night = s.latestNight;
  const day = a.rhythm.topDays[0];
  const month = [...a.rhythm.monthly].sort((x, y) => y.counts[0] + y.counts[1] - x.counts[0] - x.counts[1])[0];
  const hourTotals = a.rhythm.hourly.map((h) => h[0] + h[1]);
  const peakHour = hourTotals.indexOf(Math.max(...hourTotals));
  const streak = a.rhythm.longestStreak;
  const openRange = (from: number, to: number, label: string) => explore({ from, to, sort: 'oldest', label });

  const facts = [
    longest && {
      title: 'The marathon',
      value: `${plural(longest.messages, 'message')}`,
      note: `Your longest conversation without a ${gap} break, on ${fmtDate(longest.start)}, lasting ${fmtDuration(longest.end - longest.start)}.`,
      open: () => openRange(longest.start, longest.end, 'The longest conversation'),
    },
    day && {
      title: 'The big day',
      value: `${plural(day.total, 'message')}`,
      note: `${fmtDateLong(day.day * DAY)} is the busiest day on record.`,
      open: () => openRange(day.day * DAY, day.day * DAY + DAY - 1, `Messages on ${fmtDateLong(day.day * DAY)}`),
    },
    night && {
      title: 'The late one',
      value: `${fmtInt(night.nightMessages)} after midnight`,
      note: `The conversation with the most messages between midnight and 5 am, starting ${fmtDate(night.start)}.`,
      open: () => openRange(night.start, night.end, 'The late-night conversation'),
    },
    streak && streak.length > 1 && {
      title: 'The streak',
      value: `${plural(streak.length, 'day')} running`,
      note: `Not a single day off from ${fmtDate(streak.startDay * DAY)} to ${fmtDate(streak.endDay * DAY)}.`,
      open: null,
    },
    month && {
      title: 'Peak month',
      value: fmtMonthKey(month.key),
      note: `${plural(month.counts[0] + month.counts[1], 'message')}, the most of any month.`,
      open: () => {
        const [y, m] = month.key.split('-').map(Number);
        openRange(Date.UTC(y, m - 1, 1), Date.UTC(y, m, 1) - 1, `Messages in ${fmtMonthKey(month.key)}`);
      },
    },
    {
      title: 'Prime time',
      value: fmtHour(peakHour),
      note: `The hour with the most messages: ${fmtInt(hourTotals[peakHour])} of them.`,
      open: null,
    },
  ].filter(Boolean) as { title: string; value: string; note: string; open: (() => void) | null }[];

  return (
    <Chapter
      id="awards"
      index={6}
      title="The awards"
      lede={
        <>
          {a.awards.length} titles, each decided by one stated rule. <span className="text-a font-semibold">{short(a.names[0])}</span> takes{' '}
          <span className="num">{won[0]}</span>, <span className="text-b font-semibold">{short(a.names[1])}</span> takes{' '}
          <span className="num">{won[1]}</span>. A gap under 2% is too close to call.
        </>
      }
    >
      <ol className="grid gap-3 md:grid-cols-2">
        {a.awards.map((w) => {
          const c = AWARD_COPY[w.id];
          const total = w.values[0] + w.values[1];
          return (
            <li key={w.id} className="panel flex flex-col justify-between gap-6 p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[1.5rem] leading-tight">{c.title}</h3>
                  <span
                    className={`shrink-0 px-3 py-1 text-sm font-semibold ${
                      w.winner === null ? 'rounded-full bg-paper-2 text-ink-2' : w.winner ? 'bubble-two' : 'bubble-one'
                    }`}
                  >
                    {w.winner === null ? 'Tie' : short(a.names[w.winner])}
                  </span>
                </div>
                <p className="mt-2 text-[0.98rem]">
                  {w.winner === null ? (
                    <span className="text-ink-2">Too close to call: you’re level on this one.</span>
                  ) : (
                    <>
                      {a.names[w.winner]} {c.for}.
                    </>
                  )}
                </p>
                <p className="mt-2 text-sm text-ink-2">{c.formula(gap)}</p>
              </div>
              <div className="grid grid-cols-[1fr_1fr] gap-3">
                {([0, 1] as const).map((who) => {
                  const share = total ? w.values[who] / total : 0.5;
                  const isWinner = w.winner === who;
                  return (
                    <div key={who} className={who ? 'text-right' : ''}>
                      <p className={`num text-lg ${isWinner ? 'font-semibold' : 'text-ink-2'} ${who ? 'text-b' : 'text-a'}`}>{c.format(w.values[who])}</p>
                      <div className={`mt-1.5 flex h-1.5 ${who ? 'justify-start' : 'justify-end'} rounded-full bg-paper-2`}>
                        <span
                          className={`bar-grow block h-full rounded-full ${who ? 'bg-two' : 'bg-one'} ${isWinner ? '' : 'opacity-45'}`}
                          style={{ width: `${(w.lowerWins ? 1 - share : share) * 100}%`, ['--origin' as string]: who ? 'left' : 'right' }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-ink-2">{short(a.names[who])}</p>
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>

      <h3 className="mt-20 text-[clamp(1.6rem,3vw,2.2rem)]">Records</h3>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {facts.map((f) => (
          <div key={f.title} className="panel p-6">
            <p className="text-sm font-semibold">{f.title}</p>
            <p className="num mt-2 font-display text-[1.6rem] leading-tight">{f.value}</p>
            <p className="mt-2 text-sm text-ink-2">{f.note}</p>
            {f.open && (
              <button type="button" onClick={f.open} className="link mt-2 min-h-[40px] text-sm">
                Read it
              </button>
            )}
          </div>
        ))}
      </div>
    </Chapter>
  );
}
