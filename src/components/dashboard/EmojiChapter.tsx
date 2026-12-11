import { EmojiTrend } from '@/components/charts/EmojiTrend';
import { Block, Chapter, Method } from '@/components/shared/Chapter';
import { Name, short } from '@/components/shared/Person';
import { SplitBar } from '@/components/shared/SplitBar';
import type { Who } from '@/features/analytics/types';
import { fmtDec, fmtInt, fmtPct, plural } from '@/utils/format';
import { useDash } from './DashboardContext';
import { Emoji } from '@/components/shared/Emoji';

export function EmojiChapter() {
  const { a, explore } = useDash();
  const E = a.emoji;
  const names = a.names;
  const totals: [number, number] = [E.people[0].total, E.people[1].total];
  const sum = totals[0] + totals[1];
  const pick = (e: string) => explore({ emoji: e, label: `Messages with ${e}` });

  if (!sum) {
    return (
      <Chapter id="emoji" index={5} title="In emoji" lede="No emoji in this chat. Every feeling was spelled out in words.">
        <span />
      </Chapter>
    );
  }

  const top = E.top[0];
  const per100 = (w: Who) => (a.people[w].messages ? (E.people[w].total / a.people[w].messages) * 100 : 0);
  const more: Who = totals[0] >= totals[1] ? 0 : 1;

  return (
    <Chapter
      id="emoji"
      index={5}
      title="In emoji"
      lede={
        <>
          <span className="num">{fmtInt(sum)}</span> emoji in all. <Name who={more}>{names[more]}</Name> sent{' '}
          {fmtPct(totals[more] / sum)} of them.
        </>
      }
    >
      <div className="grid items-end gap-10 md:grid-cols-[auto_1fr]">
        {top && (
          <button type="button" onClick={() => pick(top[0])} className="group text-left" aria-label={`${top[0]}, used ${plural(top[1], 'time')}. Find messages.`}>
            <span className="block text-[clamp(5.5rem,14vw,9.5rem)] leading-none transition-transform group-hover:-rotate-6"><Emoji e={top[0]} /></span>
            <span className="num mt-3 block text-sm text-ink-2">
              The favourite, used <strong className="text-ink">{fmtInt(top[1])}</strong> times
            </span>
          </button>
        )}
        <ol className="flex flex-wrap gap-x-5 gap-y-4 pb-2">
          {E.top.slice(1, 12).map(([e, n], i) => (
            <li key={e}>
              <button type="button" onClick={() => pick(e)} className="flex min-h-[44px] items-baseline gap-1.5 hover:opacity-80" aria-label={`${e}, ${plural(n, 'time')}`}>
                <span className="num text-xs text-ink-3">{i + 2}</span>
                <span className="text-[2rem] leading-none"><Emoji e={e} /></span>
                <span className="num text-sm text-ink-2">{fmtInt(n)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-10 grid gap-3 md:grid-cols-2">
        <Block title="Who uses more" className="panel p-6">
          <div className="num mb-2 flex justify-between text-sm">
            <span><Name who={0}>{short(names[0])}</Name> {fmtInt(totals[0])}</span>
            <span>{fmtInt(totals[1])} <Name who={1}>{short(names[1])}</Name></span>
          </div>
          <SplitBar values={totals} label="Share of emoji" />
          <p className="num mt-4 text-sm text-ink-2">
            Per 100 messages: <span className="text-a">{fmtDec(per100(0))}</span> vs <span className="text-b">{fmtDec(per100(1))}</span>. Messages with
            at least one emoji: <span className="text-a">{fmtPct(E.people[0].messagesWithEmoji / Math.max(1, a.people[0].messages))}</span> vs{' '}
            <span className="text-b">{fmtPct(E.people[1].messagesWithEmoji / Math.max(1, a.people[1].messages))}</span>.
          </p>
        </Block>
        <div className="grid grid-cols-2 gap-3">
          <Callout label="Go-to laugh" item={E.topLaugh} onPick={pick} />
          <Callout label="Go-to heart" item={E.topHeart} onPick={pick} />
        </div>
      </div>

      <div className="mt-10 grid gap-12 md:grid-cols-2">
        {([0, 1] as const).map((w) => {
          const list = E.people[w].top.slice(0, 10);
          const max = list[0]?.[1] ?? 1;
          return (
            <Block key={w} title={`${names[w]}’s top ten`}>
              {list.length ? (
                <ol className="space-y-1.5">
                  {list.map(([e, n]) => (
                    <li key={e}>
                      <button type="button" onClick={() => pick(e)} className="grid min-h-[36px] w-full grid-cols-[2.25rem_1fr_3.5rem] items-center gap-3 text-left" aria-label={`${e}, ${plural(n, 'time')}`}>
                        <span className="text-2xl leading-none"><Emoji e={e} /></span>
                        <span className="h-2 rounded-full bg-paper-2">
                          <span className={`bar-grow block h-full rounded-full ${w ? 'bg-two' : 'bg-one'}`} style={{ width: `${(n / max) * 100}%` }} />
                        </span>
                        <span className="num text-right text-sm text-ink-2">{fmtInt(n)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-ink-2">No emoji sent.</p>
              )}
            </Block>
          );
        })}
      </div>

      {E.combos.length > 0 && (
        <Block className="mt-10" title="Emoji that travel together" note="Pairs of different emoji that appear in the same message.">
          <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {E.combos.slice(0, 9).map(([[x, y], n]) => (
              <li key={x + y} className="flex items-center justify-between border-b hairline py-2">
                <span className="text-2xl"><Emoji e={x} /><Emoji e={y} /></span>
                <span className="num text-sm text-ink-2">{plural(n, 'time')}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {a.rhythm.monthly.length > 2 && (
        <Block className="mt-10" title="Emoji over time" note="Emoji per 100 messages, month by month.">
          <EmojiTrend months={a.rhythm.monthly} monthly={E.monthly} names={names} />
        </Block>
      )}

      <Method>
        <p>Each emoji is counted as one character cluster, so skin tones, flags and combined emoji (like families) each count once. ❤ and ❤️ are treated as the same.</p>
        <p>Emoji artwork is Fluent Emoji 3D by Microsoft (MIT licence), served from this site. Flags and emoji newer than the set show in your device's own style.</p>
      </Method>
    </Chapter>
  );
}

function Callout({ label, item, onPick }: { label: string; item: [string, number] | null; onPick: (e: string) => void }) {
  return (
    <div className="panel p-6">
      <p className="text-sm text-ink-2">{label}</p>
      {item ? (
        <button type="button" onClick={() => onPick(item[0])} className="mt-2 block text-left">
          <span className="block text-5xl leading-none"><Emoji e={item[0]} /></span>
          <span className="num mt-2 block text-sm">{plural(item[1], 'time')}</span>
        </button>
      ) : (
        <p className="mt-2 text-sm text-ink-3">None used</p>
      )}
    </div>
  );
}
