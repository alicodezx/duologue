import type { CSSProperties } from 'react';
import { ReplyHistogram } from '@/components/charts/ReplyHistogram';
import { Block, Chapter, Method } from '@/components/shared/Chapter';
import { Name, short } from '@/components/shared/Person';
import { SplitBar } from '@/components/shared/SplitBar';
import type { ReplyEvent, Who } from '@/features/analytics/types';
import { fmtDec, fmtDuration, fmtInt, fmtPct } from '@/utils/format';
import { HOUR } from '@/utils/time';
import { useDash } from './DashboardContext';
import { WaitingBlock } from './WaitingBlock';
import { Delta } from './Delta';

export const gapLabel = (ms: number) => `${ms / HOUR} hour${ms === HOUR ? '' : 's'}`;
const WITHIN_LABELS = ['a minute', '5 minutes', 'an hour', '24 hours'];

export function RepliesChapter() {
  const { a, baseline, explore } = useDash();
  const R = a.replies;
  const names = a.names;
  const gap = gapLabel(a.options.sessionGapMs);
  const enough = R.people.every((p) => p.count >= 5);
  const faster: Who | null = !enough || R.people[0].median === R.people[1].median ? null : R.people[0].median < R.people[1].median ? 0 : 1;

  const openReply = (ev: ReplyEvent | null) => ev && explore({ focus: ev.index, label: 'A reply, in context' });

  const rows: { label: string; get: (w: Who) => string }[] = [
    { label: 'Typical (median)', get: (w) => fmtDuration(R.people[w].median) },
    { label: 'Average (mean)', get: (w) => fmtDuration(R.people[w].mean) },
    { label: '9 in 10 replies within', get: (w) => fmtDuration(R.people[w].p90) },
    { label: 'Replies counted', get: (w) => fmtInt(R.people[w].count) },
    { label: 'Messages per turn', get: (w) => fmtDec(R.people[w].avgTurnSize) },
    { label: 'Turns with 3+ messages in a row', get: (w) => fmtPct(R.people[w].turns ? R.people[w].bigTurns / R.people[w].turns : 0) },
  ];

  return (
    <Chapter
      id="replies"
      index={3}
      title="How fast you answer"
      lede={
        faster === null ? (
          !enough ? (
            'There are too few back-and-forth replies to compare speeds fairly.'
          ) : R.people[0].p90 === R.people[1].p90 ? (
            'You reply at exactly the same typical speed.'
          ) : (
            (() => {
              const slow: Who = R.people[0].p90 > R.people[1].p90 ? 0 : 1;
              const quick: Who = slow === 0 ? 1 : 0;
              return (
                <>
                  A typical reply takes you both <span className="num">{fmtDuration(R.people[0].median)}</span>. The slower replies tell you
                  apart: 9 in 10 of <Name who={quick}>{names[quick]}</Name>’s arrive within{' '}
                  <span className="num">{fmtDuration(R.people[quick].p90)}</span>, against{' '}
                  <span className="num">{fmtDuration(R.people[slow].p90)}</span> for <Name who={slow}>{names[slow]}</Name>.
                </>
              );
            })()
          )
        ) : (
          <>
            <Name who={faster}>{names[faster]}</Name> usually replies faster. Typical replies take{' '}
            <span className="num">{fmtDuration(R.people[faster].median)}</span>, against{' '}
            <span className="num">{fmtDuration(R.people[faster === 0 ? 1 : 0].median)}</span>.
          </>
        )
      }
    >
      <div className="grid grid-cols-2 gap-3">
        {([0, 1] as const).map((w) => (
          <div key={w} className={`${w ? 'bubble-two text-right' : 'bubble-one'} anim-pop flex flex-col gap-2 p-5 md:p-8`} style={{ '--pd': `${w * 160}ms` } as CSSProperties}>
            <p className="text-[0.95rem] font-semibold">{short(names[w])} typically replies in</p>
            <p className="display-num text-[clamp(2.4rem,7vw,5rem)]">{fmtDuration(R.people[w].median)}</p>
            <Delta now={R.people[w].median} before={baseline?.replies.people[w].median} />
          </div>
        ))}
      </div>

      <div className="panel mt-3 px-5 py-2 md:px-6">
      <table className="w-full text-sm">
        <caption className="sr-only">Reply statistics per person</caption>
        <thead>
          <tr className="text-ink-2">
            <th scope="col" className="w-1/3 py-2 text-left font-normal">
              <span className="sr-only">Measure</span>
            </th>
            <th scope="col" className="py-2 text-right font-semibold text-a">{names[0]}</th>
            <th scope="col" className="py-2 text-right font-semibold text-b">{names[1]}</th>
          </tr>
        </thead>
        <tbody className="num">
          {rows.map((r) => (
            <tr key={r.label} className="border-t hairline">
              <th scope="row" className="py-2.5 text-left font-normal text-ink-2">{r.label}</th>
              <td className="py-2.5 text-right">{r.get(0)}</td>
              <td className="py-2.5 text-right">{r.get(1)}</td>
            </tr>
          ))}
          <tr className="border-t hairline">
            <th scope="row" className="py-2.5 text-left font-normal text-ink-2">Fastest and slowest</th>
            {([0, 1] as const).map((w) => (
              <td key={w} className="py-2.5 text-right">
                <button type="button" className="link inline-flex min-h-[32px] min-w-[24px] items-center justify-end" onClick={() => openReply(R.people[w].fastest)}>
                  {R.people[w].fastest ? fmtDuration(R.people[w].fastest!.ms) : '—'}
                </button>
                <span className="mx-1 text-ink-3">/</span>
                <button type="button" className="link inline-flex min-h-[32px] min-w-[24px] items-center justify-end" onClick={() => openReply(R.people[w].slowest)}>
                  {R.people[w].slowest ? fmtDuration(R.people[w].slowest!.ms) : '—'}
                </button>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      </div>

      <Block className="mt-12" title="How replies are spread" note="Each person's replies as a share of all their replies, so different volumes compare fairly.">
        <ReplyHistogram bins={R.bins} histograms={[R.people[0].histogram, R.people[1].histogram]} names={names} maxMs={a.options.sessionGapMs} />
      </Block>

      <div className="mt-12 grid gap-14 lg:grid-cols-2">
        <Block title="When one stops, how soon does the other answer?" note="Every handover, including those after a long silence.">
          <ul className="space-y-4">
            {R.within.map((w, i) => {
              const share = R.handovers ? w.count / R.handovers : 0;
              return (
                <li key={w.limitMs}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span>Within {WITHIN_LABELS[i]}</span>
                    <span className="num font-semibold">{fmtPct(share)}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-2">
                    <div className="bar-grow h-full bg-ink" style={{ width: `${share * 100}%` }} />
                  </div>
                  <p className="num mt-1 text-xs text-ink-2">
                    <span className="text-a">{short(names[0])} {fmtInt(w.counts[0])}</span>
                    <span className="ml-3 text-b">{short(names[1])} {fmtInt(w.counts[1])}</span>
                    <span className="ml-3">of {fmtInt(R.handovers)}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </Block>

        <div className="space-y-12">
          <Block title="Who starts the conversation" note={`A conversation starts with the first message after ${gap} of silence.`}>
            <Pairline values={a.sessions.initiated} />
          </Block>
          <Block title="Who has the last word" note="The final message before the next silence.">
            <Pairline values={a.sessions.lastWord} />
          </Block>
          <p className="text-sm text-ink-2">
            <span className="num">{fmtInt(a.sessions.count)}</span> conversations in total, typically{' '}
            <span className="num">{fmtInt(a.sessions.medianMessages)}</span> messages long.
          </p>
        </div>
      </div>

      <WaitingBlock />

      <Method>
        <p>
          Messages in a row from the same person count as one <em>turn</em>. A <em>reply</em> is the first message of a turn that answers
          the other person’s turn. Reply time runs from the last message of their turn to the first message of yours.
        </p>
        <p>
          A gap of {gap} or more ends a conversation. A message after that is a new start, not a slow reply, so it is left out of
          reply times. Change the gap with the conversation-gap setting at the top of the page.
        </p>
        <p>
          The “within a minute / an hour” shares use every handover, including those after a long silence. That is why “within 24 hours”
          can be below 100%.
        </p>
        <p>Exports record time to the minute on most phones, so many replies read as 0 seconds.</p>
      </Method>
    </Chapter>
  );
}

function Pairline({ values }: { values: [number, number] }) {
  const { a } = useDash();
  return (
    <div>
      <div className="num mb-2 flex justify-between text-sm">
        <span>
          <Name who={0}>{short(a.names[0])}</Name> {fmtInt(values[0])}
        </span>
        <span>
          {fmtInt(values[1])} <Name who={1}>{short(a.names[1])}</Name>
        </span>
      </div>
      <SplitBar values={values} label="Split" showShares={true} />
    </div>
  );
}
