import { extractEmojis } from '../analytics/emojis';
import type { Pair, Ranked } from '../analytics/types';
import { bump, rank, tokenize } from '../analytics/vocabulary';
import { STOP_WORDS, laughForm } from '../analytics/lexicon';
import type { Message } from '../parser/whatsappParser';

export interface PeriodStats {
  counts: Pair<number>;
  words: Pair<number>;
  activeDays: number;
  topEmoji: Ranked;
  topWords: Ranked;
}

/** First position whose timestamp is ≥ ts (messages are in export order, which is chronological). */
export function lowerBound(messages: Message[], ts: number): number {
  let lo = 0;
  let hi = messages.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (messages[mid].ts < ts) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Statistics for one stretch of time, computed on demand for timeline events. */
export function periodStats(messages: Message[], names: Pair<string>, from: number, to: number): PeriodStats {
  const counts: Pair<number> = [0, 0];
  const words: Pair<number> = [0, 0];
  const days = new Set<number>();
  const emoji = new Map<string, number>();
  const vocab = new Map<string, number>();
  for (let p = lowerBound(messages, from); p < messages.length && messages[p].ts <= to; p++) {
    const m = messages[p];
    const w = m.sender === names[1] ? 1 : 0;
    counts[w]++;
    days.add(Math.floor(m.ts / 86_400_000));
    if (m.kind !== 'text') continue;
    const toks = tokenize(m.text);
    words[w] += toks.length;
    for (const t of toks) if (t.length > 2 && !STOP_WORDS.has(t) && !laughForm(t) && !/^\d+$/.test(t)) bump(vocab, t);
    for (const e of extractEmojis(m.text)) bump(emoji, e);
  }
  return { counts, words, activeDays: days.size, topEmoji: rank(emoji, 5), topWords: rank(vocab, 6) };
}
