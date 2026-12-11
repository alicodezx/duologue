import { useEffect, useMemo, useRef, useState, useDeferredValue } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Search, X } from 'lucide-react';
import { Chapter } from '@/components/shared/Chapter';
import { MessageQuote } from '@/components/shared/MessageQuote';
import { short } from '@/components/shared/Person';
import type { Who } from '@/features/analytics/types';
import { positionOf, searchMessages, type KindFilter, type SortOrder } from '@/features/explore/search';
import { fmtDate, fmtInt } from '@/utils/format';
import { DAY } from '@/utils/time';
import { prefersReducedMotion } from '@/hooks/useInView';
import { useDash } from './DashboardContext';
import { Emoji, EmojiText } from '@/components/shared/Emoji';

const KINDS: [KindFilter, string][] = [
  ['all', 'All'], ['links', 'Links'], ['media', 'Media'], ['deleted', 'Deleted'], ['edited', 'Edited'],
];
const SORTS: [SortOrder, string][] = [['newest', 'Newest'], ['oldest', 'Oldest'], ['longest', 'Longest']];
/** Messages shown on each side of a message opened in context. */
const CONTEXT = 6;

const isoDay = (ts: number) => new Date(ts).toISOString().slice(0, 10);
const parseDay = (s: string, end = false) => (s ? Date.parse(s) + (end ? DAY - 1 : 0) : undefined);

export function ExploreChapter() {
  const { a, messages, request, requestId } = useDash();
  const [text, setText] = useState('');
  const [sender, setSender] = useState<Who | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [kind, setKind] = useState<KindFilter>('all');
  const [sort, setSort] = useState<SortOrder>('newest');
  const [emoji, setEmoji] = useState('');
  const [label, setLabel] = useState<string | null>(null);
  const [context, setContext] = useState<number | null>(null);

  // Apply requests from other chapters ("read this day", "find this word").
  useEffect(() => {
    if (!request) return;
    setText(request.text ?? '');
    setSender(request.sender ?? null);
    setFrom(request.from !== undefined ? isoDay(request.from) : '');
    setTo(request.to !== undefined ? isoDay(request.to) : '');
    setKind(request.kind ?? 'all');
    setSort(request.sort ?? 'newest');
    setEmoji(request.emoji ?? '');
    setLabel(request.label ?? null);
    setContext(request.focus !== undefined ? positionOf(messages, request.focus) : null);
  }, [requestId, request, messages]);

  const deferredText = useDeferredValue(text);
  const results = useMemo(
    () =>
      searchMessages(messages, a.names, {
        text: deferredText, sender, kind, sort, emoji: emoji || undefined, from: parseDay(from), to: parseDay(to, true),
      }),
    [messages, a.names, deferredText, sender, kind, sort, emoji, from, to],
  );
  const filtered = Boolean(deferredText || sender !== null || kind !== 'all' || emoji || from || to);

  const reset = () => {
    setText('');
    setSender(null);
    setFrom('');
    setTo('');
    setKind('all');
    setSort('newest');
    setEmoji('');
    setLabel(null);
    setContext(null);
  };

  const first = messages[0]?.ts;
  const last = messages[messages.length - 1]?.ts;

  return (
    <Chapter
      id="explore"
      index={8}
      title="Read it back"
      lede="Search your own messages. Everything stays in this tab: nothing you type here is sent anywhere."
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
        <label className="relative block">
          <span className="sr-only">Search messages</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-2" />
          <input
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setLabel(null);
            }}
            placeholder="Search for a word or phrase"
            className="field w-full pl-10 text-base"
          />
        </label>
        <div className="seg self-start" role="group" aria-label="Sender">
          <button type="button" aria-pressed={sender === null} onClick={() => setSender(null)}>Both</button>
          {([0, 1] as const).map((w) => (
            <button type="button" key={w} aria-pressed={sender === w} onClick={() => setSender(w)}>
              {short(a.names[w])}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="seg" role="group" aria-label="Message type">
          {KINDS.map(([k, l]) => (
            <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>
          ))}
        </div>
        <div className="flex items-end gap-2">
          <label className="text-xs text-ink-2">
            From
            <input type="date" className="field mt-1 block" value={from} min={first ? isoDay(first) : undefined} max={last ? isoDay(last) : undefined} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="text-xs text-ink-2">
            To
            <input type="date" className="field mt-1 block" value={to} min={first ? isoDay(first) : undefined} max={last ? isoDay(last) : undefined} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <div className="seg" role="group" aria-label="Sort">
          {SORTS.map(([k, l]) => (
            <button type="button" key={k} aria-pressed={sort === k} onClick={() => setSort(k)}>{l}</button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 pb-1" aria-live="polite">
        <p className="num text-sm">
          {label && <span className="font-semibold"><EmojiText text={label} />: </span>}
          <span className="font-semibold">{fmtInt(results.length)}</span> {results.length === 1 ? 'message' : 'messages'}
          {!filtered && ' in total'}
        </p>
        {emoji && (
          <span className="inline-flex items-center gap-1 rounded-full bg-paper-2 py-1 pr-1 pl-3 text-sm">
            containing <Emoji e={emoji} />
            <button type="button" aria-label="Remove emoji filter" className="grid size-7 place-items-center rounded-full hover:bg-rule" onClick={() => setEmoji('')}>
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        )}
        {(filtered || label) && (
          <button type="button" onClick={reset} className="link min-h-[36px] text-sm text-ink-2">
            Clear filters
          </button>
        )}
      </div>

      {!filtered && !label && a.voices.topWords.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm text-ink-2">Try:</span>
          {a.voices.topWords.slice(0, 10).map(([w]) => (
            <button key={w} type="button" onClick={() => setText(w)} className="min-h-[36px] rounded-full bg-raised px-3 text-sm hover:border-ink">
              {w}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ResultList results={results} needle={deferredText} selected={context} onOpen={setContext} />
        <ContextPanel position={context} onClose={() => setContext(null)} />
      </div>
    </Chapter>
  );
}

function ResultList({ results, needle, selected, onOpen }: { results: number[]; needle: string; selected: number | null; onOpen: (p: number) => void }) {
  const { a, messages } = useDash();
  const parent = useRef<HTMLDivElement>(null);
  const v = useVirtualizer({ count: results.length, getScrollElement: () => parent.current, estimateSize: () => 92, overscan: 8 });

  useEffect(() => {
    parent.current?.scrollTo({ top: 0 });
  }, [results]);

  if (!results.length) {
    return (
      <div className="grid h-[34rem] place-items-center rounded-[var(--radius-panel)] border-2 border-dashed border-rule-strong text-center">
        <div className="max-w-xs px-6">
          <p className="font-display text-xl">Nothing matches</p>
          <p className="mt-2 text-sm text-ink-2">Try a shorter word, a wider date range, or clear the filters.</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={parent} className="h-[34rem] overflow-y-auto overscroll-contain rounded-[var(--radius-panel)] bg-raised" tabIndex={0} aria-label="Search results">
      <div style={{ height: v.getTotalSize(), position: 'relative' }}>
        {v.getVirtualItems().map((row) => {
          const p = results[row.index];
          const m = messages[p];
          return (
            <div
              key={row.key}
              data-index={row.index}
              ref={v.measureElement}
              className={`absolute inset-x-0 border-b hairline px-4 py-3 ${selected === p ? 'bg-paper-2' : ''}`}
              style={{ transform: `translateY(${row.start}px)` }}
            >
              <MessageQuote m={m} names={a.names} needle={needle} align="start" clamp={320} />
              <button type="button" onClick={() => onOpen(p)} className="link mt-1 min-h-[32px] text-xs text-ink-2">
                Show in conversation
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ContextPanel({ position, onClose }: { position: number | null; onClose: () => void }) {
  const { a, messages } = useDash();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (position === null) return;
    // Scroll only the panel (scrollIntoView would also move the page).
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>('[data-focus="true"]');
    if (box && el) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
    // When the panel is stacked under the list (narrow screens), bring it into view.
    const panel = box?.closest('section');
    if (panel && !window.matchMedia('(min-width: 64rem)').matches) {
      panel.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }, [position]);

  if (position === null || position < 0) {
    return (
      <div className="hidden h-[34rem] place-items-center rounded-[var(--radius-panel)] bg-paper-2 text-center lg:grid">
        <p className="max-w-xs px-6 text-sm text-ink-2">Choose “Show in conversation” on any message to see it with the messages around it.</p>
      </div>
    );
  }
  const start = Math.max(0, position - CONTEXT);
  const end = Math.min(messages.length, position + CONTEXT + 1);
  const slice = messages.slice(start, end);

  return (
    <section aria-label="Message in context" className="scroll-mt-32 flex h-[34rem] flex-col overflow-hidden rounded-[var(--radius-panel)] bg-raised">
      <header className="flex items-center justify-between border-b hairline px-4 py-2">
        <p className="num text-sm text-ink-2">{fmtDate(messages[position].ts)}</p>
        <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-paper-2" aria-label="Close conversation view">
          <X className="size-4" aria-hidden />
        </button>
      </header>
      <div ref={ref} className="relative flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
        {slice.map((m, k) => (
          <div key={m.i} data-focus={start + k === position}>
            <MessageQuote m={m} names={a.names} clamp={400} emphasis={start + k === position} />
          </div>
        ))}
      </div>
    </section>
  );
}
