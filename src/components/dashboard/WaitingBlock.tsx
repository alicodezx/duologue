import { Block } from '@/components/shared/Chapter';
import { positionOf } from '@/features/explore/search';
import type { ReplyEvent, Who } from '@/features/analytics/types';
import { fmtDate, fmtDuration, fmtPct, plural } from '@/utils/format';
import { useDash } from './DashboardContext';

/** Follow-ups (writing again before a reply) and the longest waits, per person. */
export function WaitingBlock() {
  const { a, messages, explore } = useDash();
  const W = a.waiting;
  const minutes = Math.round(W.followUpMs / 60_000);
  const when = (ev: ReplyEvent) => fmtDate(messages[positionOf(messages, ev.index)]?.ts ?? 0);
  const open = (ev: ReplyEvent, label: string) => explore({ focus: ev.index, label });

  return (
    <Block
      className="mt-12"
      title="Waiting and following up"
      note={`A follow-up is a message sent after ${minutes} minutes or more with no reply in between. A wait runs from someone’s last message to the other person’s next one, however long that takes.`}
    >
      <div className="grid gap-3 md:grid-cols-2">
        {([0, 1] as Who[]).map((w) => {
          const p = W.people[w];
          return (
            <div key={w} className="panel p-6">
              <p className={`text-sm font-semibold ${w ? 'text-b' : 'text-a'}`}>{a.names[w]}</p>
              <p className="display-num mt-2 text-[2.6rem] leading-none">{plural(p.followUps, 'follow-up')}</p>
              <p className="mt-2 text-sm text-ink-2">
                in {fmtPct(p.followUpShare)} of their turns. Typical wait for the next message: {fmtDuration(p.medianWait)}.
              </p>
              {p.longestFollowUp && (
                <p className="mt-4 text-sm">
                  Longest wait before following up:{' '}
                  <button type="button" className="link font-semibold" onClick={() => open(p.longestFollowUp!, `${a.names[w]} follows up`)}>
                    {fmtDuration(p.longestFollowUp.ms)}
                  </button>{' '}
                  <span className="text-ink-2">on {when(p.longestFollowUp)}</span>
                </p>
              )}
              {p.longestWaits.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm">Longest waits for a reply</p>
                  <ol className="mt-1 divide-y divide-rule">
                    {p.longestWaits.map((ev) => (
                      <li key={ev.index}>
                        <button
                          type="button"
                          onClick={() => open(ev, `The reply ${a.names[w]} waited for`)}
                          className="group flex min-h-[40px] w-full items-center justify-between gap-3 text-left text-sm"
                        >
                          <span className="num font-semibold group-hover:underline">{fmtDuration(ev.ms)}</span>
                          <span className="num text-ink-2">answered {when(ev)}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Block>
  );
}
