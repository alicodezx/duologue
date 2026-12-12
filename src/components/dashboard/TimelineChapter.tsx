import { useMemo, useState } from 'react';
import { Chapter, Method } from '@/components/shared/Chapter';
import { MessageQuote } from '@/components/shared/MessageQuote';
import { short } from '@/components/shared/Person';
import type { TimelineEvent } from '@/features/analytics/types';
import { periodStats } from '@/features/explore/period';
import { positionOf } from '@/features/explore/search';
import { fmtDate, fmtDateLong, fmtDec, fmtInt, fmtMonthKey, plural } from '@/utils/format';
import { DAY, monthKey } from '@/utils/time';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { OnThisDay } from './OnThisDay';
import { useDash } from './DashboardContext';
import { gapLabel } from './RepliesChapter';
import { Emoji } from '@/components/shared/Emoji';

/** Events that cover a whole month: labelled by month, not by the 1st. */
const MONTH_EVENTS = new Set<TimelineEvent['type']>(['peakMonth', 'surge', 'slump']);

function describe(e: TimelineEvent): { title: string; when: string; detail: string } {
  switch (e.type) {
    case 'first':
      return { title: 'The first message', when: fmtDate(e.start), detail: 'Where the export begins.' };
    case 'last':
      return { title: 'The latest message', when: fmtDate(e.start), detail: 'Where the export ends.' };
    case 'peakDay':
      return { title: 'The busiest day', when: fmtDate(e.start), detail: `${plural(e.value, 'message')} in one day.` };
    case 'peakMonth':
      return { title: 'A peak month', when: fmtMonthKey(monthKey(e.start)), detail: `${plural(e.value, 'message')}, among the busiest months.` };
    case 'longSession':
      return { title: 'A marathon conversation', when: fmtDate(e.start), detail: `${plural(e.value, 'message')} without a long break.` };
    case 'silence':
      return { title: 'A long silence', when: `${fmtDate(e.start)} to ${fmtDate(e.end)}`, detail: `${plural(e.value, 'day')} without a message.` };
    case 'surge':
      return { title: 'Things pick up', when: fmtMonthKey(monthKey(e.start)), detail: `${fmtDec(e.value)}× the average of the three months before.` };
    case 'slump':
      return { title: 'A quieter month', when: fmtMonthKey(monthKey(e.start)), detail: `${fmtInt(Math.round(e.value * 100))}% of the average of the three months before.` };
    case 'streak':
      return { title: 'The longest streak', when: `${fmtDate(e.start)} to ${fmtDate(e.end)}`, detail: `${plural(e.value, 'day')} in a row with messages.` };
    case 'milestone':
      return { title: `Message number ${fmtInt(e.value)}`, when: fmtDate(e.start), detail: `The ${fmtInt(e.value)}th message between you.` };
    case 'anniversary':
      return { title: `${e.value === 1 ? 'One year' : `${e.value} years`} since the first message`, when: fmtDate(e.start), detail: 'An anniversary of the very first message.' };
  }
}

export function TimelineChapter() {
  const { a } = useDash();
  const [open, setOpen] = useState<number | null>(null);
  const events = a.timeline;
  // Wide screens show the chosen moment in a panel beside the list (the busiest day until one is
  // picked), so the right half of the page isn't empty. Narrow screens open it inline.
  const wide = useMediaQuery('(min-width: 1024px)');
  const fallback = Math.max(0, events.findIndex((e) => e.type === 'peakDay'));
  const shown = wide ? (open ?? fallback) : open;
  const years = useMemo(() => events.map((e) => new Date(e.start).getUTCFullYear()), [events]);

  return (
    <Chapter
      id="timeline"
      index={7}
      title="The story so far"
      lede="Moments picked out by the numbers: peaks, marathons, silences and turning points. Open one to see that stretch in detail."
    >
      <OnThisDay />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
      <ol className="relative">
        <span aria-hidden className="absolute top-2 bottom-2 left-[6rem] w-px bg-rule md:left-[8.25rem]" />
        {events.map((e, k) => {
          const d = describe(e);
          const newYear = k === 0 || years[k] !== years[k - 1];
          const isOpen = shown === k;
          return (
            <li key={`${e.type}-${e.start}`} className="relative">
              {newYear && (
                <p className="num pt-6 pb-2 font-display text-2xl text-ink-3" aria-hidden>
                  {years[k]}
                </p>
              )}
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen && !wide ? null : k)}
                className="group grid min-h-[56px] w-full grid-cols-[4.5rem_1.5rem_1fr] items-start gap-x-3 py-3 text-left md:grid-cols-[6.75rem_1.5rem_1fr]"
              >
                <span className="num pt-0.5 text-right text-xs text-ink-2">
                  {MONTH_EVENTS.has(e.type) ? fmtMonthKey(monthKey(e.start), true).replace(/ \d+$/, '') : fmtDate(e.start).replace(/ \d{4}$/, '')}
                </span>
                <span aria-hidden className="relative flex justify-center pt-1">
                  <span
                    className={`size-3 rounded-full border-2 transition-colors ${
                      e.type === 'silence' ? 'border-ink-3 bg-paper' : e.type === 'slump' ? 'border-ink-2 bg-paper' : 'border-ink bg-ink'
                    } ${isOpen ? 'ring-4 ring-one-soft' : ''}`}
                  />
                </span>
                <span>
                  <span className="block font-semibold group-hover:underline">{d.title}</span>
                  <span className="num block text-sm text-ink-2">
                    {d.when}. {d.detail}
                  </span>
                </span>
              </button>
              {isOpen && !wide && <EventDetail e={e} />}
            </li>
          );
        })}
      </ol>
      {wide && shown !== null && events[shown] && (
        <aside className="panel sticky top-36 p-6" aria-live="polite">
          <p className="num text-sm text-ink-2">{describe(events[shown]).when}</p>
          <h3 className="mt-1 text-[1.4rem]">{describe(events[shown]).title}</h3>
          <p className="num mt-1 mb-5 text-sm text-ink-2">{describe(events[shown]).detail}</p>
          <EventDetail key={shown} e={events[shown]} inPanel />
        </aside>
      )}
      </div>
      <Method summary="How moments are chosen">
        <p>Peaks are the busiest day and months. Marathons are the conversations with the most messages, where a conversation ends after {gapLabel(a.options.sessionGapMs)} of silence.</p>
        <p>Silences are gaps of seven days or more. A month counts as picking up when it has at least 1.6× the average of the three months before, or as quieter at 0.4× or less, and only when those months averaged 30+ messages.</p>
        <p>Milestones mark the 1,000th, 5,000th, 10,000th (and so on) message between the two of you, and each yearly anniversary of the first message.</p>
        <p>Nothing here reads meaning into what was said: the moments come from counts and timing alone.</p>
      </Method>
    </Chapter>
  );
}

function EventDetail({ e, inPanel = false }: { e: TimelineEvent; inPanel?: boolean }) {
  const { a, messages, explore } = useDash();
  const single = e.type === 'first' || e.type === 'last' || e.type === 'milestone';
  const range = e.type === 'silence' ? null : ([e.start, e.end] as const);
  const hasStats = range !== null && !single;
  const stats = useMemo(() => (hasStats ? periodStats(messages, a.names, e.start, e.end) : null), [messages, a.names, e.start, e.end, hasStats]);
  const m = e.index !== undefined ? messages[positionOf(messages, e.index)] : undefined;

  return (
    <div className={inPanel ? 'fade-in' : 'fade-in mb-4 ml-[6rem] border-l-2 border-ink py-2 pl-5 md:ml-[9.25rem]'}>
      {single && m && <MessageQuote m={m} names={a.names} clamp={240} align="start" />}
      {e.type === 'silence' && m && (
        <div>
          <p className="mb-3 text-sm text-ink-2">The message that broke the silence:</p>
          <MessageQuote m={m} names={a.names} clamp={240} align="start" />
        </div>
      )}
      {stats && (
        <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
          {([0, 1] as const).map((w) => (
            <div key={w}>
              <dt className="text-xs text-ink-2">{short(a.names[w])} sent</dt>
              <dd className={`num text-xl font-semibold ${w ? 'text-b' : 'text-a'}`}>{fmtInt(stats.counts[w])}</dd>
            </div>
          ))}
          <div>
            <dt className="text-xs text-ink-2">Words</dt>
            <dd className="num text-xl font-semibold">{fmtInt(stats.words[0] + stats.words[1])}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-2">Days with messages</dt>
            <dd className="num text-xl font-semibold">{fmtInt(stats.activeDays)}</dd>
          </div>
          {stats.topEmoji.length > 0 && (
            <div className="col-span-2">
              <dt className="text-xs text-ink-2">Top emoji then</dt>
              <dd className="mt-1 flex gap-2 text-2xl">{stats.topEmoji.map(([x]) => <Emoji key={x} e={x} />)}</dd>
            </div>
          )}
          {stats.topWords.length > 0 && (
            <div className="col-span-2">
              <dt className="text-xs text-ink-2">Words of the moment</dt>
              <dd className="mt-1 text-sm">{stats.topWords.map(([x]) => x).join(', ')}</dd>
            </div>
          )}
        </dl>
      )}
      {range && (
        <button
          type="button"
          className="btn btn-quiet mt-5 text-sm"
          onClick={() =>
            explore(
              single && e.index !== undefined
                ? { focus: e.index, label: describe(e).title }
                : { from: range[0], to: range[1], sort: 'oldest', label: `${describe(e).title}: ${e.start === e.end ? fmtDateLong(e.start) : describe(e).when}` },
            )
          }
        >
          Read these messages
        </button>
      )}
      {e.type === 'silence' && (
        <button type="button" className="btn btn-quiet mt-5 text-sm" onClick={() => explore({ from: e.start - DAY, to: e.end + DAY, sort: 'oldest', label: 'Either side of the silence' })}>
          Read either side
        </button>
      )}
    </div>
  );
}
