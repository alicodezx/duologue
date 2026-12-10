import { median } from '@/utils/time';
import type { Feat } from './prepare';
import type { Pair, SessionInfo, Sessions, Who } from './types';

/** A run of consecutive messages from one person inside one session. */
export interface Turn {
  who: Who;
  session: number;
  /** Positions in the feature array. */
  first: number;
  last: number;
}

export interface Segmented {
  sessions: SessionInfo[];
  /** Session number for each feature position. */
  sessionOf: Int32Array;
  turns: Turn[];
}

/** Splits the conversation into sessions (gap ≥ sessionGapMs) and turns (same sender, same session). */
export function segment(feats: Feat[], sessionGapMs: number): Segmented {
  const sessions: SessionInfo[] = [];
  const sessionOf = new Int32Array(feats.length);
  const turns: Turn[] = [];

  for (let k = 0; k < feats.length; k++) {
    const f = feats[k];
    const newSession = k === 0 || f.m.ts - feats[k - 1].m.ts >= sessionGapMs;
    if (newSession) {
      sessions.push({
        startIndex: f.m.i, endIndex: f.m.i, start: f.m.ts, end: f.m.ts, messages: 0,
        counts: [0, 0], starter: f.who, closer: f.who, nightMessages: 0,
      });
    }
    const s = sessions[sessions.length - 1];
    s.endIndex = f.m.i;
    s.end = f.m.ts;
    s.messages++;
    s.counts[f.who]++;
    s.closer = f.who;
    if (f.hour < 5) s.nightMessages++;
    sessionOf[k] = sessions.length - 1;

    const t = turns[turns.length - 1];
    if (!newSession && t && t.who === f.who) t.last = k;
    else turns.push({ who: f.who, session: sessions.length - 1, first: k, last: k });
  }
  return { sessions, sessionOf, turns };
}

export function summariseSessions(sessions: SessionInfo[]): Sessions {
  const initiated: Pair<number> = [0, 0];
  const lastWord: Pair<number> = [0, 0];
  for (const s of sessions) {
    initiated[s.starter]++;
    lastWord[s.closer]++;
  }
  const sizes = sessions.map((s) => s.messages).sort((a, b) => a - b);
  const byMessages = [...sessions].sort((a, b) => b.messages - a.messages || a.start - b.start);
  const byDuration = sessions.reduce<SessionInfo | null>((best, s) => (!best || s.end - s.start > best.end - best.start ? s : best), null);
  const night = sessions.reduce<SessionInfo | null>(
    (best, s) => (s.nightMessages > 0 && (!best || s.nightMessages > best.nightMessages) ? s : best),
    null,
  );
  return {
    count: sessions.length,
    initiated,
    lastWord,
    avgMessages: sessions.length ? sizes.reduce((a, b) => a + b, 0) / sessions.length : 0,
    medianMessages: median(sizes),
    longestByMessages: byMessages.slice(0, 3),
    longestByDuration: byDuration,
    latestNight: night,
  };
}
