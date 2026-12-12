import { DAY } from '@/utils/time';
import type { Feat } from './prepare';
import type { Rhythm, Sessions, TimelineEvent } from './types';

/** Silences at least this long become timeline events. */
export const SILENCE_EVENT_MS = 7 * DAY;
/** A month is a surge/slump when it is ≥ 1.6× or ≤ 0.4× the mean of the previous three months… */
export const SHIFT_UP = 1.6;
export const SHIFT_DOWN = 0.4;
/** …and that three-month mean is at least this many messages per month. */
export const SHIFT_MIN_BASE = 30;
/** Message counts worth marking as milestones. */
export const MILESTONES = [1_000, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000];

function monthStart(key: string): number {
  const [y, m] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, 1);
}
function monthEnd(key: string): number {
  const [y, m] = key.split('-').map(Number);
  return Date.UTC(y, m, 1) - 1;
}

export function computeTimeline(feats: Feat[], rhythm: Rhythm, sessions: Sessions): TimelineEvent[] {
  if (!feats.length) return [];
  const first = feats[0];
  const last = feats[feats.length - 1];
  const events: TimelineEvent[] = [
    { type: 'first', start: first.m.ts, end: first.m.ts, value: 1, index: first.m.i },
    { type: 'last', start: last.m.ts, end: last.m.ts, value: 1, index: last.m.i },
  ];

  const peak = rhythm.topDays[0];
  if (peak) events.push({ type: 'peakDay', start: peak.day * DAY, end: peak.day * DAY + DAY - 1, value: peak.total });

  const months = rhythm.monthly.map((m) => ({ key: m.key, total: m.counts[0] + m.counts[1] }));
  [...months]
    .sort((a, b) => b.total - a.total)
    .slice(0, Math.min(3, Math.max(1, Math.floor(months.length / 4))))
    .forEach((m) => events.push({ type: 'peakMonth', start: monthStart(m.key), end: monthEnd(m.key), value: m.total }));

  sessions.longestByMessages.slice(0, 2).forEach((s) =>
    events.push({ type: 'longSession', start: s.start, end: s.end, value: s.messages, index: s.startIndex }),
  );

  rhythm.silences
    .filter((s) => s.to - s.from >= SILENCE_EVENT_MS)
    .slice(0, 6)
    .forEach((s) => events.push({ type: 'silence', start: s.from, end: s.to, value: Math.floor((s.to - s.from) / DAY), index: s.toIndex }));

  const shifts: TimelineEvent[] = [];
  for (let i = 3; i < months.length; i++) {
    const base = (months[i - 1].total + months[i - 2].total + months[i - 3].total) / 3;
    if (base < SHIFT_MIN_BASE) continue;
    const r = months[i].total / base;
    if (r >= SHIFT_UP || r <= SHIFT_DOWN) {
      shifts.push({ type: r >= SHIFT_UP ? 'surge' : 'slump', start: monthStart(months[i].key), end: monthEnd(months[i].key), value: r });
    }
  }
  shifts
    .sort((a, b) => Math.abs(Math.log(b.value)) - Math.abs(Math.log(a.value)))
    .slice(0, 6)
    .forEach((e) => events.push(e));

  // Milestones: the 1,000th, 5,000th, … message between the two people.
  for (const n of MILESTONES) {
    const f = feats[n - 1];
    if (!f) break;
    events.push({ type: 'milestone', start: f.m.ts, end: f.m.ts, value: n, index: f.m.i });
  }
  // Anniversaries of the first message that fall inside the chat.
  const d0 = new Date(first.m.ts);
  for (let y = 1; ; y++) {
    const at = Date.UTC(d0.getUTCFullYear() + y, d0.getUTCMonth(), d0.getUTCDate());
    if (at > last.m.ts) break;
    events.push({ type: 'anniversary', start: at, end: at + DAY - 1, value: y });
  }

  const streak = rhythm.longestStreak;
  if (streak && streak.length >= 3) {
    events.push({ type: 'streak', start: streak.startDay * DAY, end: streak.endDay * DAY + DAY - 1, value: streak.length });
  }

  // The first message always opens the story and the latest closes it. Month-long events start on the
  // 1st, which can be before the first message, so they are placed from the first message onwards.
  const at = (e: TimelineEvent) => (e.type === 'first' ? -Infinity : e.type === 'last' ? Infinity : Math.max(e.start, first.m.ts));
  return events.sort((a, b) => at(a) - at(b) || a.start - b.start || a.type.localeCompare(b.type));
}
