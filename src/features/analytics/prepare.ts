import type { Message } from '../parser/whatsappParser';
import { dayOf, hourOf } from '@/utils/time';
import { extractEmojis } from './emojis';
import type { Pair, Who } from './types';
import { tokenize } from './vocabulary';

/** Per-message facts computed once and shared by every analysis pass. */
export interface Feat {
  m: Message;
  who: Who;
  day: number;
  hour: number;
  /** Words of text messages; empty for media, deleted and other placeholders. */
  tokens: string[];
  emojis: string[];
  chars: number;
}

export function codePointLength(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0xdc00 || c > 0xdfff) n++;
  }
  return n;
}

/** Keeps only messages from the two chosen people (system lines dropped) and derives their features. */
export function prepare(messages: Message[], names: Pair<string>): Feat[] {
  const out: Feat[] = [];
  for (const m of messages) {
    if (m.kind === 'system' || m.sender === null) continue;
    const who: Who | -1 = m.sender === names[0] ? 0 : m.sender === names[1] ? 1 : -1;
    if (who === -1) continue;
    const isText = m.kind === 'text';
    out.push({
      m,
      who,
      day: dayOf(m.ts),
      hour: hourOf(m.ts),
      tokens: isText ? tokenize(m.text) : [],
      emojis: isText ? extractEmojis(m.text) : [],
      chars: isText ? codePointLength(m.text) : 0,
    });
  }
  return out;
}
