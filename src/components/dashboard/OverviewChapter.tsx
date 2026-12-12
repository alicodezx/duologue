import type { CSSProperties } from 'react';
import { Play } from 'lucide-react';
import { Block, Chapter } from '@/components/shared/Chapter';
import { MirrorRows, type MirrorRow } from '@/components/shared/MirrorRows';
import { MEDIA_TYPES, type MediaType } from '@/features/parser/mediaType';
import { Counter } from '@/components/shared/Counter';
import { MessageQuote } from '@/components/shared/MessageQuote';
import { Name, short } from '@/components/shared/Person';
import { positionOf } from '@/features/explore/search';
import type { MessageKind } from '@/features/parser/messageTypes';
import { fmtDate, fmtDec, fmtInt, fmtPct, fmtSpan, plural } from '@/utils/format';
import { useDash } from './DashboardContext';
import { Delta } from './Delta';

const KIND_LABEL: Partial<Record<MessageKind, string>> = {
  text: 'Text', media: 'Media (not in export)', deleted: 'Deleted', empty: 'Empty or unsupported', viewOnce: 'View once',
  contact: 'Contact cards', location: 'Locations', poll: 'Polls', call: 'Missed calls',
};

export function OverviewChapter() {
  const { a, baseline, messages, explore, setStoryOpen } = useDash();
  const o = a.overview;
  const [p0, p1] = a.people;
  const msg = (i: number | null) => (i === null ? null : messages[positionOf(messages, i)] ?? null);
  const first = msg(o.firstIndex);
  const last = msg(o.lastIndex);
  const longest = msg(o.longestIndex);
  const kinds = Object.entries(o.kinds).sort((x, y) => y[1]! - x[1]!) as [MessageKind, number][];

  const bo = baseline?.overview;
  const stats: { label: string; total: string; split?: [string, string]; now: number; before?: number }[] = [
    { label: 'Words', total: fmtInt(o.totalWords), split: [fmtInt(p0.words), fmtInt(p1.words)], now: o.totalWords, before: bo?.totalWords },
    { label: 'Characters', total: fmtInt(o.totalChars), split: [fmtInt(p0.chars), fmtInt(p1.chars)], now: o.totalChars, before: bo?.totalChars },
    { label: 'Days with messages', total: fmtInt(o.activeDays), split: [fmtInt(p0.activeDays), fmtInt(p1.activeDays)], now: o.activeDays, before: bo?.activeDays },
    { label: 'Messages per active day', total: fmtDec(o.avgPerActiveDay), now: o.avgPerActiveDay, before: bo?.avgPerActiveDay },
    { label: 'Messages per calendar day', total: fmtDec(o.avgPerCalendarDay), now: o.avgPerCalendarDay, before: bo?.avgPerCalendarDay },
    { label: 'Words per text message', total: fmtDec(o.avgWordsPerMessage), split: [fmtDec(p0.avgWords), fmtDec(p1.avgWords)], now: o.avgWordsPerMessage, before: bo?.avgWordsPerMessage },
  ];

  return (
    <Chapter id="overview" index={1} title="The shape of it">
      <p className="max-w-[44rem] text-[clamp(1.3rem,2.4vw,1.75rem)] leading-snug font-medium tracking-[-0.01em]">
        Over <span className="whitespace-nowrap">{fmtSpan(o.spanDays)}</span>, <Name who={0}>{p0.name}</Name> and{' '}
        <Name who={1}>{p1.name}</Name> exchanged <Counter value={o.totalMessages} className="num" /> messages: about{' '}
        <span className="num">{fmtDec(o.avgPerCalendarDay)}</span> a day, from {first ? fmtDate(first.ts) : '—'} to{' '}
        {last ? fmtDate(last.ts) : '—'}.
      </p>

      <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" className="btn btn-primary group" onClick={() => setStoryOpen(true)}>
          <Play className="size-4 fill-current transition-transform duration-300 group-hover:scale-110" aria-hidden /> Play your story
        </button>
        <p className="text-sm text-ink-2">The highlights, one screen at a time, ending with an image you can share.</p>
      </div>

      <div className="mt-10 grid gap-3 md:grid-cols-2">
        {([0, 1] as const).map((w) => {
          const p = a.people[w];
          const share = o.totalMessages ? p.messages / o.totalMessages : 0;
          return (
            <div key={w} className={`${w === 0 ? 'bubble-one' : 'bubble-two md:text-right'} anim-pop flex flex-col gap-2 p-6 md:p-8`} style={{ '--pd': `${w * 160}ms` } as CSSProperties}>
              <p className="text-lg font-semibold">{p.name}</p>
              <p className="display-num text-[clamp(3.2rem,8vw,6rem)]">
                <Counter value={p.messages} />
              </p>
              <p className="num text-[0.95rem] font-medium">messages, {fmtPct(share)} of the chat</p>
              <Delta now={p.messages} before={baseline?.people[w].messages} />
            </div>
          );
        })}
      </div>

      <dl className="mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-panel)] bg-rule sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-1 bg-raised p-6">
            <dt className="text-sm text-ink-2">{s.label}</dt>
            <dd className="num text-[1.75rem] leading-tight font-bold tracking-[-0.02em] [font-stretch:112%]">{s.total}</dd>
            <dd><Delta now={s.now} before={s.before} className="text-ink-2" /></dd>
            {s.split && (
              <dd className="num flex gap-4 text-sm">
                <span className="text-a">{short(p0.name)} {s.split[0]}</span>
                <span className="text-b">{short(p1.name)} {s.split[1]}</span>
              </dd>
            )}
          </div>
        ))}
      </dl>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <div className="space-y-8">
          {first && (
            <div>
              <h3 className="mb-3 text-[1.15rem]">Where it starts</h3>
              <MessageQuote m={first} names={a.names} clamp={200} />
            </div>
          )}
          {last && (
            <div>
              <h3 className="mb-3 text-[1.15rem]">The latest</h3>
              <MessageQuote m={last} names={a.names} clamp={200} />
            </div>
          )}
          <div>
            <h3 className="text-[1.15rem]">What was sent</h3>
            <ul className="panel mt-3 divide-y divide-rule px-5">
              {kinds.map(([k, n]) => (
                <li key={k} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <span>{KIND_LABEL[k] ?? k}</span>
                  <span className="num flex items-center gap-3">
                    <span className="h-1.5 rounded-full bg-ink-3" style={{ width: `${Math.max(2, (n / o.totalMessages) * 120)}px` }} aria-hidden />
                    <span className="w-14 text-right font-semibold">{fmtInt(n)}</span>
                    <span className="w-10 text-right text-ink-2">{fmtPct(n / o.totalMessages)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="space-y-8">
          {longest && (
            <div>
              <h3 className="mb-3 text-[1.15rem]">
                The longest message, at <span className="num">{fmtInt(Math.max(p0.longestChars, p1.longestChars))}</span> characters
              </h3>
              <MessageQuote m={longest} names={a.names} clamp={320} align="start" />
              <button type="button" className="link mt-3 min-h-[44px] text-sm" onClick={() => explore({ sort: 'longest', label: 'Longest messages' })}>
                Browse the longest messages
              </button>
            </div>
          )}
        </div>
      </div>

      <MediaBreakdown />
    </Chapter>
  );
}

/**
 * Media per person, by type, as far as the export says. Android "Without media" exports write
 * every attachment as "<Media omitted>", so for those only the totals are shown, with the reason.
 */
function MediaBreakdown() {
  const { a, explore } = useDash();
  const [p0, p1] = a.people;
  if (p0.media + p1.media === 0) return null;
  const n = (w: 0 | 1, t: MediaType) => a.people[w].mediaTypes[t] ?? 0;
  const known = MEDIA_TYPES.filter(([t]) => n(0, t) + n(1, t) > 0);
  const unknown = n(0, 'unknown') + n(1, 'unknown');
  const rows: MirrorRow[] = known.map(([t, label]) => ({ key: t, label, values: [n(0, t), n(1, t)] }));
  if (unknown && known.length) rows.push({ key: 'unknown', label: 'Type not given', values: [n(0, 'unknown'), n(1, 'unknown')] });
  if (!known.length) rows.push({ key: 'all', label: 'All media', values: [p0.media, p1.media] });
  const display = (r: MirrorRow): [string, string] => [fmtInt(r.values[0]), fmtInt(r.values[1])];
  // Android "Without media" exports label almost nothing; say so up front rather than in passing.
  const mostlyUnknown = unknown > (p0.media + p1.media) / 2;

  return (
    <Block
      className="mt-12"
      title="Media, by type"
      note={
        known.length && !mostlyUnknown
          ? 'Photos, voice notes and other attachments each person sent, as labelled in the export.'
          : 'Attachments each person sent.'
      }
    >
      <MirrorRows caption="Media sent, by type" rows={rows.map((r) => ({ ...r, display: display(r), onSelect: () => explore({ kind: 'media', label: 'Media' }) }))} labelWidth="11rem" />
      {unknown > 0 && (
        <p className="prose-measure mt-4 text-sm text-ink-2">
          {mostlyUnknown
            ? `This export doesn’t say what most attachments were: Android exports made “Without media” write every photo, voice note and sticker as “Media omitted”${known.length ? `, so ${plural(unknown, 'attachment')} have no type` : ''}. `
            : `${plural(unknown, 'attachment')} ${unknown === 1 ? 'has' : 'have'} no type in the export. `}
          For a full breakdown, export the chat from an iPhone, or on Android choose “Include media” and open the .txt file from inside the download.
        </p>
      )}
    </Block>
  );
}
