import type { Feat } from './prepare';
import type { Award, AwardId, EmojiStats, Pair, PersonOverview, Replies, Sessions, Voices, Who } from './types';

/** Differences smaller than this (relative to the larger value) are called a tie. */
export const TIE_THRESHOLD = 0.02;
/** Reply-speed awards need at least this many replies from each person. */
export const MIN_REPLIES = 5;

export function decide(values: Pair<number>, lowerWins = false): Who | null {
  const [a, b] = values;
  const top = Math.max(Math.abs(a), Math.abs(b));
  if (top === 0 || Math.abs(a - b) / top < TIE_THRESHOLD) return null;
  if (lowerWins) return a < b ? 0 : 1;
  return a > b ? 0 : 1;
}

const ratio = (n: number, d: number) => (d ? n / d : 0);

interface Inputs {
  feats: Feat[];
  people: Pair<PersonOverview>;
  sessions: Sessions;
  replies: Replies;
  voices: Voices;
  emoji: EmojiStats;
}

export function computeAwards({ feats, people, sessions, replies, voices, emoji }: Inputs): Award[] {
  const night: Pair<number> = [0, 0];
  const early: Pair<number> = [0, 0];
  for (const f of feats) {
    if (f.hour < 5) night[f.who]++;
    else if (f.hour < 9) early[f.who]++;
  }
  const both = <T,>(fn: (w: Who) => T): Pair<T> => [fn(0), fn(1)];
  const text = both((w) => people[w].textMessages);
  const enoughReplies = replies.people.every((p) => p.count >= MIN_REPLIES);

  const defs: [AwardId, Pair<number>, boolean, boolean?][] = [
    ['chatterbox', both((w) => people[w].messages), false],
    ['essayist', both((w) => people[w].avgWords), false],
    ['speedster', both((w) => replies.people[w].median), true, enoughReplies],
    ['ghost', both((w) => replies.people[w].slowShare), false, enoughReplies],
    ['initiator', sessions.initiated, false],
    ['lastWord', sessions.lastWord, false],
    ['emoji', both((w) => ratio(emoji.people[w].total, people[w].messages)), false],
    ['nightOwl', both((w) => ratio(night[w], people[w].messages)), false],
    ['earlyBird', both((w) => ratio(early[w], people[w].messages)), false],
    ['questionMaster', both((w) => ratio(voices.people[w].questions, text[w])), false],
    ['doubleTexter', both((w) => ratio(replies.people[w].bigTurns, replies.people[w].turns)), false],
    ['laughTrack', both((w) => ratio(voices.people[w].laughs, text[w])), false],
    ['novelist', both((w) => people[w].longestChars), false],
    ['linkSharer', both((w) => people[w].links), false],
    ['editor', both((w) => people[w].edited), false],
    ['capsLock', both((w) => ratio(voices.people[w].caps, text[w])), false],
  ];

  return defs
    .filter(([, v, , ok]) => ok !== false && (v[0] > 0 || v[1] > 0))
    .map(([id, values, lowerWins]) => ({ id, values, lowerWins, winner: decide(values, lowerWins) }));
}
