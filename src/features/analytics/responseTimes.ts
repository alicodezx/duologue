import { DAY, HOUR, MINUTE, median, percentile } from '@/utils/time';
import type { Feat } from './prepare';
import type { Turn } from './sessions';
import type { Pair, PersonReplies, Replies } from './types';

/** Upper bounds (inclusive) of the reply-time histogram; the last bucket is open-ended. */
export const REPLY_BINS = [30_000, MINUTE, 2 * MINUTE, 5 * MINUTE, 15 * MINUTE, 30 * MINUTE, HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY, Infinity];
export const WITHIN_LIMITS = [MINUTE, 5 * MINUTE, HOUR, DAY];

/**
 * Reply = the first message of a turn that follows the other person's turn in the same session.
 * Reply time = start of the reply turn − last message of the turn it answers.
 * Handover = the same, but across sessions too; used for the "within X" shares only.
 */
export function computeReplies(feats: Feat[], turns: Turn[]): Replies {
  const times: Pair<{ ms: number; index: number }[]> = [[], []];
  const handovers: { ms: number; who: 0 | 1 }[] = [];
  const turnCount: Pair<number> = [0, 0];
  const multi: Pair<number> = [0, 0];
  const big: Pair<number> = [0, 0];
  const turnMsgs: Pair<number> = [0, 0];

  for (let t = 0; t < turns.length; t++) {
    const turn = turns[t];
    const size = turn.last - turn.first + 1;
    turnCount[turn.who]++;
    turnMsgs[turn.who] += size;
    if (size >= 2) multi[turn.who]++;
    if (size >= 3) big[turn.who]++;

    const prev = turns[t - 1];
    if (!prev || prev.who === turn.who) continue;
    const ms = Math.max(0, feats[turn.first].m.ts - feats[prev.last].m.ts);
    handovers.push({ ms, who: turn.who });
    if (prev.session === turn.session) times[turn.who].push({ ms, index: feats[turn.first].m.i });
  }

  const person = (w: 0 | 1): PersonReplies => {
    const list = times[w];
    const sorted = list.map((r) => r.ms).sort((a, b) => a - b);
    const histogram = new Array<number>(REPLY_BINS.length).fill(0);
    for (const ms of sorted) histogram[REPLY_BINS.findIndex((b) => ms <= b)]++;
    let fastest = list[0] ?? null;
    let slowest = list[0] ?? null;
    for (const r of list) {
      if (r.ms < fastest!.ms) fastest = r;
      if (r.ms > slowest!.ms) slowest = r;
    }
    return {
      count: list.length,
      mean: list.length ? sorted.reduce((a, b) => a + b, 0) / list.length : 0,
      median: median(sorted),
      p90: percentile(sorted, 0.9),
      fastest,
      slowest,
      histogram,
      turns: turnCount[w],
      multiTurns: multi[w],
      bigTurns: big[w],
      avgTurnSize: turnCount[w] ? turnMsgs[w] / turnCount[w] : 0,
      slowShare: list.length ? sorted.filter((ms) => ms > HOUR).length / list.length : 0,
    };
  };

  return {
    people: [person(0), person(1)],
    bins: REPLY_BINS,
    handovers: handovers.length,
    within: WITHIN_LIMITS.map((limitMs) => {
      const counts: Pair<number> = [0, 0];
      for (const h of handovers) if (h.ms <= limitMs) counts[h.who]++;
      return { limitMs, count: counts[0] + counts[1], counts };
    }),
  };
}
