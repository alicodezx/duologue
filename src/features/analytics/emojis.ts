import { HEART_EMOJI, LAUGH_EMOJI } from './lexicon';
import type { Feat } from './prepare';
import type { EmojiStats, Pair, PeriodCount, Ranked } from './types';
import { bump, rank } from './vocabulary';
import { monthKey } from '@/utils/time';

const PICTO = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const TEXT_SYMBOLS = new Set([0xa9, 0xae, 0x2122]); // © ® ™ are pictographic but rarely meant as emoji
const VS16 = '️';

let segmenter: Intl.Segmenter | null = null;
const graphemes = (s: string) => {
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  return segmenter.segment(s);
};

/**
 * Emoji in a string, one entry per grapheme cluster, so skin tones, flags and ZWJ families count once.
 * Single-code-point emoji are normalised to their emoji presentation (❤ and ❤️ are the same emoji).
 */
export function extractEmojis(text: string): string[] {
  if (!PICTO.test(text)) return [];
  const out: string[] = [];
  for (const { segment } of graphemes(text)) {
    if (!PICTO.test(segment)) continue;
    const core = segment.replaceAll(VS16, '');
    const cps = [...core];
    if (cps.length === 1) {
      const cp = cps[0].codePointAt(0)!;
      if (TEXT_SYMBOLS.has(cp) && !segment.includes(VS16)) continue;
      out.push(cp >= 0x1f000 ? core : core + VS16);
    } else {
      out.push(segment);
    }
  }
  return out;
}

function topOf(map: Map<string, number>, set: ReadonlySet<string>): [string, number] | null {
  let best: [string, number] | null = null;
  for (const [e, n] of map) if (set.has(e) && (!best || n > best[1])) best = [e, n];
  return best;
}

export function computeEmojiStats(feats: Feat[], months: PeriodCount[]): EmojiStats {
  const per: Pair<Map<string, number>> = [new Map(), new Map()];
  const all = new Map<string, number>();
  const totals: Pair<number> = [0, 0];
  const withEmoji: Pair<number> = [0, 0];
  const combos = new Map<string, { pair: [string, string]; n: number }>();
  const monthIndex = new Map(months.map((m, i) => [m.key, i]));
  const monthly: Pair<number>[] = months.map(() => [0, 0]);

  for (const f of feats) {
    if (!f.emojis.length) continue;
    const w = f.who;
    withEmoji[w]++;
    totals[w] += f.emojis.length;
    monthly[monthIndex.get(monthKey(f.m.ts))!][w] += f.emojis.length;
    for (const e of f.emojis) {
      bump(per[w], e);
      bump(all, e);
    }
    const distinct = [...new Set(f.emojis)];
    if (distinct.length < 2 || distinct.length > 8) continue;
    for (let i = 0; i < distinct.length; i++) {
      for (let j = i + 1; j < distinct.length; j++) {
        const key = [distinct[i], distinct[j]].sort().join(' ');
        const c = combos.get(key);
        if (c) c.n++;
        else combos.set(key, { pair: [distinct[i], distinct[j]], n: 1 });
      }
    }
  }

  const comboRank = [...combos.values()].sort((a, b) => b.n - a.n).slice(0, 10);
  const top: Ranked = rank(all, 24);
  return {
    people: [0, 1].map((w) => ({ total: totals[w], messagesWithEmoji: withEmoji[w], top: rank(per[w], 15) })) as EmojiStats['people'],
    top,
    combos: comboRank.map((c) => [c.pair, c.n]),
    monthly,
    topLaugh: topOf(all, LAUGH_EMOJI),
    topHeart: topOf(all, HEART_EMOJI),
  };
}
