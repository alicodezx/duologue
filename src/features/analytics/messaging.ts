import { monthKey, monthRange, weekdayOf, yearKey } from '@/utils/time';
import type { Feat } from './prepare';
import type { DayCount, Pair, PeriodCount, Rhythm, Silence, Streak } from './types';

const pair = (): Pair<number> => [0, 0];

function periods(keys: string[], feats: Feat[], keyOf: (ts: number) => string): PeriodCount[] {
  const map = new Map<string, PeriodCount>(keys.map((key) => [key, { key, counts: pair(), words: pair() }]));
  for (const f of feats) {
    const p = map.get(keyOf(f.m.ts))!;
    p.counts[f.who]++;
    p.words[f.who] += f.tokens.length;
  }
  return keys.map((k) => map.get(k)!);
}

export function computeRhythm(feats: Feat[]): Rhythm {
  const hourly = Array.from({ length: 24 }, pair);
  const weekday = Array.from({ length: 7 }, pair);
  const grid = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  const dayMap = new Map<number, DayCount>();
  const gaps: Silence[] = [];

  for (let k = 0; k < feats.length; k++) {
    const f = feats[k];
    const wd = weekdayOf(f.m.ts);
    hourly[f.hour][f.who]++;
    weekday[wd][f.who]++;
    grid[wd][f.hour]++;
    let d = dayMap.get(f.day);
    if (!d) dayMap.set(f.day, (d = { day: f.day, counts: pair(), total: 0 }));
    d.counts[f.who]++;
    d.total++;
    if (k > 0) {
      const prev = feats[k - 1];
      gaps.push({ from: prev.m.ts, to: f.m.ts, fromIndex: prev.m.i, toIndex: f.m.i });
    }
  }

  const daily = [...dayMap.values()].sort((a, b) => a.day - b.day);
  const topDays = [...daily].sort((a, b) => b.total - a.total || a.day - b.day).slice(0, 10);
  const silences = gaps.sort((a, b) => b.to - b.from - (a.to - a.from)).slice(0, 10);

  let longestStreak: Streak | null = null;
  let runStart = 0;
  for (let k = 0; k < daily.length; k++) {
    if (k > 0 && daily[k].day !== daily[k - 1].day + 1) runStart = k;
    const length = k - runStart + 1;
    if (!longestStreak || length > longestStreak.length) {
      longestStreak = { startDay: daily[runStart].day, endDay: daily[k].day, length };
    }
  }

  const first = feats[0]?.m.ts ?? 0;
  const last = feats[feats.length - 1]?.m.ts ?? 0;
  const years: string[] = [];
  for (let y = new Date(first).getUTCFullYear(); y <= new Date(last).getUTCFullYear(); y++) years.push(String(y));

  return {
    hourly,
    weekday,
    grid,
    daily,
    monthly: feats.length ? periods(monthRange(first, last), feats, monthKey) : [],
    yearly: feats.length ? periods(years, feats, yearKey) : [],
    topDays,
    silences,
    longestStreak,
  };
}
