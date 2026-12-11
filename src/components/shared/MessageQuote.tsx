import { useState, type ReactNode } from 'react';
import type { Pair, Who } from '@/features/analytics/types';
import type { Message } from '@/features/parser/whatsappParser';
import { fmtDateTime } from '@/utils/format';
import { EmojiText } from '@/components/shared/Emoji';

const PLACEHOLDER: Partial<Record<Message['kind'], string>> = {
  media: 'Media not included in export',
  viewOnce: 'View-once media',
  deleted: 'Deleted message',
  empty: 'Empty message (often a sticker, poll or view-once item)',
  contact: 'Contact card',
  location: 'Location',
  call: 'Missed call',
};

export function whoOf(m: Message, names: Pair<string>): Who {
  return m.sender === names[1] ? 1 : 0;
}

/** Splits text around case-insensitive matches of `needle` and wraps them in <mark>. */
export function highlight(text: string, needle?: string): ReactNode {
  const n = needle?.trim();
  if (!n) return <EmojiText text={text} />;
  const lower = text.toLowerCase();
  const q = n.toLowerCase();
  const out: ReactNode[] = [];
  let from = 0;
  let at = lower.indexOf(q);
  while (at !== -1 && out.length < 200) {
    if (at > from) out.push(<EmojiText key={`t${from}`} text={text.slice(from, at)} />);
    out.push(
      <mark key={at} className="rounded-[4px] bg-ink px-0.5 text-paper">
        <EmojiText text={text.slice(at, at + q.length)} />
      </mark>,
    );
    from = at + q.length;
    at = lower.indexOf(q, from);
  }
  out.push(<EmojiText key="end" text={text.slice(from)} />);
  return out;
}

interface Props {
  m: Message;
  names: Pair<string>;
  /** Characters to show before "Show all". */
  clamp?: number;
  needle?: string;
  /** Put both people on the same side (lists) rather than left/right (conversation). */
  align?: 'duet' | 'start';
  meta?: ReactNode;
  emphasis?: boolean;
}

export function MessageQuote({ m, names, clamp = 280, needle, align = 'duet', meta, emphasis = false }: Props) {
  const who = whoOf(m, names);
  const [open, setOpen] = useState(false);
  const placeholder = m.kind !== 'text' ? PLACEHOLDER[m.kind] : undefined;
  const long = !placeholder && m.text.length > clamp;
  // The short preview folds runs of blank lines, so a message padded with empty lines doesn't fill the
  // screen with nothing. "Show all" shows the message exactly as it was written.
  const preview = m.text.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n');
  const shown = long && !open ? preview.slice(0, clamp).trimEnd() + '…' : m.text;
  const right = align === 'duet' && who === 1;

  return (
    <figure className={`flex flex-col ${right ? 'items-end text-right' : 'items-start'}`}>
      <figcaption className="num mb-1 flex flex-wrap items-baseline gap-x-2 text-xs text-ink-2">
        <span className={`font-semibold ${who ? 'text-b' : 'text-a'}`}>{m.sender}</span>
        <time>{fmtDateTime(m.ts)}</time>
        {m.edited && <span>edited</span>}
        {meta}
      </figcaption>
      <blockquote
        className={`max-w-[min(38rem,100%)] rounded-[20px] px-4 py-2.5 text-left text-[0.95rem] leading-relaxed break-words whitespace-pre-wrap ${
          who ? 'rounded-br-[5px] bg-two-soft' : 'rounded-bl-[5px] bg-one-soft'
        } ${emphasis ? 'ring-2 ring-ink/70' : ''}`}
      >
        {placeholder ? <span className="text-ink-2 italic">{placeholder}</span> : highlight(shown, needle)}
      </blockquote>
      {long && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="link mt-1 min-h-[32px] text-xs text-ink-2">
          {open ? 'Show less' : `Show all ${m.text.length.toLocaleString('en-US')} characters`}
        </button>
      )}
    </figure>
  );
}
