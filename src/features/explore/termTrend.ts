import type { Pair, Who } from '../analytics/types';
import type { Message } from '../parser/whatsappParser';
import { monthKey } from '@/utils/time';

export interface TermTrend {
  term: string;
  /** Uses per month for each person, aligned with the month keys passed in. */
  months: Pair<number>[];
  total: Pair<number>;
  /** Messages containing the term at least once. */
  messages: number;
  first: { ts: number; index: number; who: Who } | null;
  peak: { key: string; count: number } | null;
}

const PICTO = /\p{Extended_Pictographic}/u;
const VS16 = /\uFE0F/g;

/** A matcher that counts uses of `term` in a text: whole words or phrases, or exact emoji. */
export function termMatcher(term: string): ((text: string) => number) | null {
  const t = term.trim().replace(/\s+/g, ' ');
  if (!t) return null;
  if (PICTO.test(t)) {
    // Emoji: count every occurrence, treating ❤ and ❤️ as the same.
    const needle = t.replace(VS16, '');
    return (text) => {
      const hay = text.replace(VS16, '');
      let n = 0;
      for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + needle.length)) n++;
      return n;
    };
  }
  const escaped = t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
  // Whole words only, in any script: "love" does not match "glove" or "lovely".
  const re = new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'giu');
  return (text) => {
    re.lastIndex = 0;
    let n = 0;
    while (re.exec(text)) n++;
    return n;
  };
}

/** How often each person used a word, phrase or emoji, month by month. */
export function termTrend(messages: Message[], names: Pair<string>, monthKeys: string[], term: string): TermTrend | null {
  const count = termMatcher(term);
  if (!count) return null;
  const index = new Map(monthKeys.map((k, i) => [k, i]));
  const months: Pair<number>[] = monthKeys.map(() => [0, 0]);
  const total: Pair<number> = [0, 0];
  let hits = 0;
  let first: TermTrend['first'] = null;

  for (const m of messages) {
    if (m.kind !== 'text') continue;
    const who: Who | -1 = m.sender === names[0] ? 0 : m.sender === names[1] ? 1 : -1;
    if (who === -1) continue;
    const n = count(m.text);
    if (!n) continue;
    hits++;
    total[who] += n;
    const i = index.get(monthKey(m.ts));
    if (i !== undefined) months[i][who] += n;
    if (!first) first = { ts: m.ts, index: m.i, who };
  }

  let peak: TermTrend['peak'] = null;
  months.forEach((c, i) => {
    const sum = c[0] + c[1];
    if (sum > 0 && (!peak || sum > peak.count)) peak = { key: monthKeys[i], count: sum };
  });
  return { term: term.trim(), months, total, messages: hits, first, peak };
}
