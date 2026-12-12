import { MINUTE, median, monthKey } from '@/utils/time';
import type { Feat } from './prepare';
import type { Segmented } from './sessions';
import type { Pair, PeriodCount, PersonWaiting, ReplyEvent, Trends, Waiting, Who } from './types';

/** A follow-up is a message sent after waiting at least this long with no reply in between. */
export const FOLLOW_UP_MS = 15 * MINUTE;
const TOP_WAITS = 3;

/**
 * Waiting: how long each person waited for the other, and how often they wrote again first.
 * - Follow-up: same sender as the previous message, after a gap of FOLLOW_UP_MS or more.
 * - Wait: the gap between one person's last message and the other's next one, at any length,
 *   so a long silence counts as a wait for whoever wrote last.
 */
export function computeWaiting(feats: Feat[]): Waiting {
  const followUps: Pair<number> = [0, 0];
  const turnsWithFollowUp: Pair<number> = [0, 0];
  const longestFollowUp: Pair<ReplyEvent | null> = [null, null];
  const waits: Pair<ReplyEvent[]> = [[], []];
  const turns: Pair<number> = [0, 0];

  let turnHadFollowUp = false;
  for (let k = 0; k < feats.length; k++) {
    const f = feats[k];
    const prev = feats[k - 1];
    if (!prev || prev.who !== f.who) {
      // A new turn begins: close the previous one and record what the previous sender waited.
      if (prev) {
        if (turnHadFollowUp) turnsWithFollowUp[prev.who]++;
        waits[prev.who].push({ ms: f.m.ts - prev.m.ts, index: f.m.i });
      }
      turns[f.who]++;
      turnHadFollowUp = false;
      continue;
    }
    const gap = f.m.ts - prev.m.ts;
    if (gap >= FOLLOW_UP_MS) {
      followUps[f.who]++;
      turnHadFollowUp = true;
      if (!longestFollowUp[f.who] || gap > longestFollowUp[f.who]!.ms) longestFollowUp[f.who] = { ms: gap, index: f.m.i };
    }
  }
  const last = feats[feats.length - 1];
  if (last && turnHadFollowUp) turnsWithFollowUp[last.who]++;

  const person = (w: Who): PersonWaiting => ({
    followUps: followUps[w],
    followUpShare: turns[w] ? turnsWithFollowUp[w] / turns[w] : 0,
    longestFollowUp: longestFollowUp[w],
    longestWaits: [...waits[w]].sort((a, b) => b.ms - a.ms).slice(0, TOP_WAITS),
    medianWait: median(waits[w].map((x) => x.ms).sort((a, b) => a - b)),
  });
  return { followUpMs: FOLLOW_UP_MS, people: [person(0), person(1)] };
}

/**
 * Month-by-month view of habits that can drift: typical reply time, who starts conversations and
 * how often each person follows up unanswered. Months line up with rhythm.monthly.
 */
export function computeTrends(feats: Feat[], seg: Segmented, months: PeriodCount[]): Trends {
  const index = new Map(months.map((m, i) => [m.key, i]));
  const replies: Pair<number[]>[] = months.map(() => [[], []]);
  const starts: Pair<number>[] = months.map(() => [0, 0]);
  const follow: Pair<number>[] = months.map(() => [0, 0]);

  for (const s of seg.sessions) {
    const i = index.get(monthKey(s.start));
    if (i !== undefined) starts[i][s.starter]++;
  }
  for (let t = 1; t < seg.turns.length; t++) {
    const turn = seg.turns[t];
    const prev = seg.turns[t - 1];
    if (prev.who === turn.who || prev.session !== turn.session) continue;
    const at = feats[turn.first].m.ts;
    const i = index.get(monthKey(at));
    if (i !== undefined) replies[i][turn.who].push(at - feats[prev.last].m.ts);
  }
  for (let k = 1; k < feats.length; k++) {
    const f = feats[k];
    if (feats[k - 1].who === f.who && f.m.ts - feats[k - 1].m.ts >= FOLLOW_UP_MS) {
      const i = index.get(monthKey(f.m.ts));
      if (i !== undefined) follow[i][f.who]++;
    }
  }
  return {
    replyMedian: replies.map((p) => p.map((list) => (list.length >= 3 ? median(list.sort((a, b) => a - b)) : null)) as Pair<number | null>),
    replyCount: replies.map((p) => [p[0].length, p[1].length]),
    starts,
    followUps: follow,
  };
}
