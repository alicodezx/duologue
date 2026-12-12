import { useDeferredValue, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { MonthlyChart } from '@/components/charts/MonthlyChart';
import { Block, Chapter, Method } from '@/components/shared/Chapter';
import { Emoji, EmojiText } from '@/components/shared/Emoji';
import { termTrend } from '@/features/explore/termTrend';
import { fmtDate, fmtDuration, fmtInt, fmtMonthKey, plural } from '@/utils/format';
import { useDash } from './DashboardContext';

const PICTO = /\p{Extended_Pictographic}/u;

/** First and last day of a 'YYYY-MM' month, as wall-clock UTC timestamps. */
function monthRange(key: string): [number, number] {
  const [y, m] = key.split('-').map(Number);
  return [Date.UTC(y, m - 1, 1), Date.UTC(y, m, 0)];
}

export function TrendsChapter() {
  const { a, messages, explore } = useDash();
  const names = a.names;
  const keys = useMemo(() => a.rhythm.monthly.map((m) => m.key), [a]);
  const T = a.trends;

  // Suggestions: the most used words, then emoji, so the page opens on something real.
  const suggestions = useMemo(
    () => [...a.voices.topWords.slice(0, 6).map(([w]) => w), ...a.emoji.top.slice(0, 3).map(([e]) => e)],
    [a],
  );
  const [term, setTerm] = useState(suggestions[0] ?? '');
  const query = useDeferredValue(term);
  const trend = useMemo(() => termTrend(messages, names, keys, query), [messages, names, keys, query]);

  const openMonth = (key: string, t?: string) => {
    const [from, to] = monthRange(key);
    explore({
      ...(t ? (PICTO.test(t) ? { emoji: t } : { text: t }) : {}),
      from, to, sort: 'oldest',
      label: t ? `“${t}” in ${fmtMonthKey(key)}` : fmtMonthKey(key),
    });
  };

  const enoughMonths = keys.length >= 2;

  return (
    <Chapter
      id="trends"
      index={8}
      title="How it changed"
      lede="Follow any word or emoji through the months, and see how reply times, conversation starters and follow-ups shifted along the way."
    >
      <Block title="Word trends" note="Type a word, phrase or emoji to see how often each of you used it, month by month.">
        <label className="relative block max-w-xl">
          <span className="sr-only">Word, phrase or emoji</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-2" aria-hidden />
          <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Try a word, a nickname or an emoji" className="field w-full pl-10 text-base" />
        </label>
        {suggestions.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-ink-2">Try:</span>
            {suggestions.map((s) => (
              <button key={s} type="button" aria-label={`Show trend for ${s}`} aria-pressed={s === term} onClick={() => setTerm(s)}
                className={`min-h-[36px] rounded-full px-3 transition-colors ${s === term ? 'bg-ink text-paper' : 'bg-raised hover:bg-paper-2'}`}>
                <EmojiText text={s} />
              </button>
            ))}
          </div>
        )}

        <div className="mt-6" aria-live="polite">
          {!trend || !query.trim() ? null : trend.messages === 0 ? (
            <p className="panel p-6 text-ink-2">
              <EmojiText text={`“${trend.term}”`} /> doesn’t appear in this chat.
            </p>
          ) : (
            <>
              <p className="mb-4 max-w-2xl text-[1.05rem] leading-relaxed">
                <span className="font-semibold">{PICTO.test(trend.term) ? <Emoji e={trend.term} /> : `“${trend.term}”`}</span> was used{' '}
                <span className="num font-semibold">{plural(trend.total[0] + trend.total[1], 'time')}</span>:{' '}
                <span className="text-a font-semibold">{names[0]}</span> <span className="num">{fmtInt(trend.total[0])}</span>,{' '}
                <span className="text-b font-semibold">{names[1]}</span> <span className="num">{fmtInt(trend.total[1])}</span>.
                {trend.first && (
                  <>
                    {' '}First by {names[trend.first.who]} on{' '}
                    <button type="button" className="link" onClick={() => explore({ focus: trend.first!.index, label: `The first “${trend.term}”` })}>
                      {fmtDate(trend.first.ts)}
                    </button>
                    .
                  </>
                )}
                {trend.peak && ` Most used in ${fmtMonthKey(trend.peak.key)} (${plural(trend.peak.count, 'time')}).`}
              </p>
              {enoughMonths && (
                <MonthlyChart
                  months={keys}
                  series={[trend.months.map((m) => m[0]), trend.months.map((m) => m[1])]}
                  names={names}
                  kind="line"
                  unit={`uses of “${trend.term}”`}
                  format={(v) => fmtInt(v)}
                  label={`Uses of ${trend.term} per month for ${names[0]} and ${names[1]}.`}
                  onMonth={(k) => openMonth(k, trend.term)}
                />
              )}
            </>
          )}
        </div>
      </Block>

      {enoughMonths && (
        <>
          <Block className="mt-12" title="Share of messages" note="Each person’s share of the month’s messages. Click a month to read it.">
            <MonthlyChart
              months={keys}
              series={[a.rhythm.monthly.map((m) => m.counts[0]), a.rhythm.monthly.map((m) => m.counts[1])]}
              names={names} kind="share" unit="share of messages" format={(v) => fmtInt(v)}
              label={`Share of messages per month for ${names[0]} and ${names[1]}.`}
              onMonth={(k) => openMonth(k)}
            />
          </Block>

          <div className="mt-12 grid gap-12 lg:grid-cols-2">
            <Block title="Typical reply time" note="The median reply inside a conversation, each month. Gaps are months with fewer than 3 replies.">
              <MonthlyChart
                months={keys} series={[T.replyMedian.map((m) => m[0]), T.replyMedian.map((m) => m[1])]}
                names={names} kind="line" unit="typical reply" format={(v) => fmtDuration(v)}
                label={`Typical reply time per month for ${names[0]} and ${names[1]}.`}
              />
            </Block>
            <Block title="Who starts conversations" note="Conversations each person started, each month.">
              <MonthlyChart
                months={keys} series={[T.starts.map((m) => m[0]), T.starts.map((m) => m[1])]}
                names={names} kind="bars" unit="conversations started" format={(v) => fmtInt(v)}
                label={`Conversations started per month by ${names[0]} and ${names[1]}.`}
              />
            </Block>
          </div>

          <Block className="mt-12" title="Follow-ups" note={`Messages sent after waiting ${Math.round(a.waiting.followUpMs / 60_000)} minutes or more with no reply, each month.`}>
            <MonthlyChart
              months={keys} series={[T.followUps.map((m) => m[0]), T.followUps.map((m) => m[1])]}
              names={names} kind="bars" unit="follow-ups" format={(v) => fmtInt(v)}
              label={`Follow-ups per month by ${names[0]} and ${names[1]}.`}
            />
          </Block>
        </>
      )}

      <Method>
        <p>Word trends count whole words and phrases, ignoring case, so “love” does not match “lovely”. Emoji are counted every time they appear, and ❤ and ❤️ count as the same.</p>
        <p>Reply times count only replies inside a conversation (a gap shorter than the conversation gap setting), the same rule as the Replies page.</p>
        <p>A follow-up is a message sent after {Math.round(a.waiting.followUpMs / 60_000)} minutes or more with no reply in between, counted in the month it was sent.</p>
      </Method>
    </Chapter>
  );
}
