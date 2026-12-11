import { decide, MIN_REPLIES } from '@/features/analytics/awards';
import { personaFor } from '@/features/analytics/persona';
import type { Analysis, Pair, Who } from '@/features/analytics/types';
import { fmtDate, fmtDuration, fmtHour, fmtInt, fmtPct, fmtSpan, WEEKDAYS, plural } from '@/utils/format';
import { DAY } from '@/utils/time';

/** Background of a story screen. 'one' and 'two' are the person colours. */
export type Tone = 'ink' | 'paper' | 'one' | 'two';

export interface Duel {
  /** Big value for each person. */
  values: Pair<string>;
  /** Small line under each value. */
  captions: Pair<string>;
}

export interface Slide {
  id: string;
  tone: Tone;
  /** Small line above the headline. */
  lead: string;
  /** The headline value. Omitted on duel slides. */
  big?: string;
  /** When the headline is a plain count, the number, so it can count up. */
  count?: number;
  duel?: Duel;
  /** Sentence under the headline. */
  after?: string;
}

const first = (name: string) => name.split(/\s+/)[0] || name;

/**
 * The story: a short, ordered set of screens, each stating one measured fact from the analysis.
 * A screen is left out when its number is missing or too small to mean anything, never invented.
 */
export function buildStory(a: Analysis, senderOf: (index: number) => string | null = () => null): Slide[] {
  const n = a.names.map(first) as Pair<string>;
  const o = a.overview;
  const r = a.rhythm;
  const slides: Slide[] = [];

  const firstDay = r.daily[0]?.day;
  const lastDay = r.daily[r.daily.length - 1]?.day;
  if (firstDay !== undefined && lastDay !== undefined) {
    slides.push({
      id: 'intro',
      tone: 'ink',
      lead: `${n[0]} & ${n[1]}`,
      big: fmtSpan(o.spanDays),
      after: `of messages, from ${fmtDate(firstDay * DAY)} to ${fmtDate(lastDay * DAY)}.`,
    });
  }

  slides.push({
    id: 'total',
    tone: 'one',
    lead: 'Together you sent',
    big: fmtInt(o.totalMessages),
    count: o.totalMessages,
    after:
      o.activeDays > 1
        ? `messages. On days you talked, that's about ${fmtInt(o.avgPerActiveDay)} a day.`
        : 'messages.',
  });

  const counts: Pair<number> = [a.people[0].messages, a.people[1].messages];
  const total = counts[0] + counts[1] || 1;
  const more = decide(counts);
  slides.push({
    id: 'split',
    tone: 'paper',
    lead: 'Who sent more',
    duel: {
      values: [fmtPct(counts[0] / total), fmtPct(counts[1] / total)],
      captions: [`${n[0]}, ${fmtInt(counts[0])}`, `${n[1]}, ${fmtInt(counts[1])}`],
    },
    after: more === null ? 'Almost exactly even.' : `${n[more]} sent ${fmtInt(Math.abs(counts[0] - counts[1]))} more.`,
  });

  const top = r.topDays[0];
  if (top && top.total > 1) {
    slides.push({
      id: 'busiest',
      tone: 'two',
      lead: 'Your busiest day',
      big: fmtDate(top.day * DAY),
      after: `${plural(top.total, 'message')} in one day. It was a ${WEEKDAYS[(new Date(top.day * DAY).getUTCDay() + 6) % 7]}.`,
    });
  }

  const hourly = r.hourly.map((h) => h[0] + h[1]);
  const allHours = hourly.reduce((s, v) => s + v, 0);
  if (allHours > 0) {
    const h = hourly.indexOf(Math.max(...hourly));
    const weekly = r.weekday.map((d) => d[0] + d[1]);
    const d = weekly.indexOf(Math.max(...weekly));
    slides.push({
      id: 'hour',
      tone: 'ink',
      lead: 'The hour you talk most',
      big: fmtHour(h),
      after: `${fmtPct(hourly[h] / allHours)} of all messages are sent between ${fmtHour(h)} and ${fmtHour((h + 1) % 24)}. Your busiest weekday is ${WEEKDAYS[d]}.`,
    });
  }

  const rp = a.replies.people;
  if (rp[0].count >= MIN_REPLIES && rp[1].count >= MIN_REPLIES) {
    const faster = decide([rp[0].median, rp[1].median], true);
    slides.push({
      id: 'replies',
      tone: 'paper',
      lead: 'Typical reply time',
      duel: { values: [fmtDuration(rp[0].median), fmtDuration(rp[1].median)], captions: [n[0], n[1]] },
      after: faster === null ? 'The same for both of you.' : `${n[faster]} usually replies faster.`,
    });
  }

  const s = a.sessions;
  if (s.count >= 3) {
    const starter = decide(s.initiated);
    slides.push({
      id: 'starters',
      tone: 'paper',
      lead: 'Who starts the conversation',
      duel: { values: [fmtInt(s.initiated[0]), fmtInt(s.initiated[1])], captions: [n[0], n[1]] },
      after: `${plural(s.count, 'conversation')}, each after at least ${fmtDuration(a.options.sessionGapMs)} of quiet. ${
        starter === null ? 'You take turns almost evenly.' : `${n[starter]} starts more of them.`
      }`,
    });
  }

  const streak = r.longestStreak;
  if (streak && streak.length >= 3) {
    slides.push({
      id: 'streak',
      tone: 'two',
      lead: 'Your longest streak',
      big: `${plural(streak.length, 'day')}`,
      after: `in a row with at least one message, from ${fmtDate(streak.startDay * DAY)} to ${fmtDate(streak.endDay * DAY)}.`,
    });
  }

  const emoji = a.emoji.top[0];
  if (emoji && emoji[1] >= 3) {
    slides.push({ id: 'emoji', tone: 'ink', lead: 'Your most used emoji', big: emoji[0], after: `Sent ${plural(emoji[1], 'time')} between you.` });
  }

  const quiet = r.silences[0];
  if (quiet && quiet.to - quiet.from >= 2 * DAY) {
    const sender = senderOf(quiet.toIndex);
    const who = a.names.findIndex((x) => x === sender);
    slides.push({
      id: 'silence',
      tone: 'one',
      lead: 'Your longest silence',
      big: `${plural(Math.floor((quiet.to - quiet.from) / DAY), 'day')}`,
      after:
        who === -1
          ? `It ended on ${fmtDate(quiet.to)}.`
          : `${n[who as Who]} broke it on ${fmtDate(quiet.to)}.`,
    });
  }

  const personas = [personaFor(a, 0), personaFor(a, 1)];
  if (personas[0].title && personas[1].title) {
    slides.push({
      id: 'personas',
      tone: 'paper',
      lead: 'In one line each',
      duel: { values: [personas[0].title, personas[1].title], captions: [n[0], n[1]] },
      after: 'Titles decided by the numbers, not by guessing at feelings.',
    });
  }

  return slides;
}

/** Figures for the shareable recap image. Missing figures are null and their tile is skipped. */
export interface Recap {
  names: Pair<string>;
  range: string;
  span: string;
  total: number;
  perDay: number;
  messages: Pair<number>;
  shares: Pair<string>;
  replies: Pair<string> | null;
  busiest: { date: string; count: number } | null;
  streak: number | null;
  emoji: [string, number] | null;
  conversations: number;
}

export function buildRecap(a: Analysis): Recap {
  const r = a.rhythm;
  const counts: Pair<number> = [a.people[0].messages, a.people[1].messages];
  const total = counts[0] + counts[1] || 1;
  const firstDay = r.daily[0]?.day ?? 0;
  const lastDay = r.daily[r.daily.length - 1]?.day ?? firstDay;
  const month = (day: number) => fmtDate(day * DAY).split(' ').slice(1).join(' ');
  const rp = a.replies.people;
  const top = r.topDays[0];
  return {
    names: a.names,
    range: month(firstDay) === month(lastDay) ? month(firstDay) : `${month(firstDay)} to ${month(lastDay)}`,
    span: fmtSpan(a.overview.spanDays),
    total: a.overview.totalMessages,
    perDay: a.overview.avgPerActiveDay,
    messages: counts,
    shares: [fmtPct(counts[0] / total), fmtPct(counts[1] / total)],
    replies: rp[0].count >= MIN_REPLIES && rp[1].count >= MIN_REPLIES ? [fmtDuration(rp[0].median), fmtDuration(rp[1].median)] : null,
    busiest: top && top.total > 1 ? { date: fmtDate(top.day * DAY), count: top.total } : null,
    streak: r.longestStreak && r.longestStreak.length >= 2 ? r.longestStreak.length : null,
    emoji: a.emoji.top[0] && a.emoji.top[0][1] >= 3 ? a.emoji.top[0] : null,
    conversations: a.sessions.count,
  };
}
