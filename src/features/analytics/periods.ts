import type { Message } from '../parser/whatsappParser';
import { DAY } from '@/utils/time';

/** A stretch of the chat, inclusive, in wall-clock UTC milliseconds. */
export interface Period {
  from: number;
  to: number;
}

export const inPeriod = (ts: number, p: Period) => ts >= p.from && ts <= p.to;

/** The period of the same length that ends just before this one starts, for comparisons. */
export function previousPeriod(p: Period): Period {
  const length = p.to - p.from + 1;
  return { from: p.from - length, to: p.from - 1 };
}

/** Whole calendar years, or whole months, compare with the same span the year or months before. */
export function comparisonPeriod(p: Period): Period {
  const a = new Date(p.from);
  const b = new Date(p.to + 1);
  const months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  const wholeMonths = a.getUTCDate() === 1 && b.getUTCDate() === 1 && a.getUTCHours() === 0 && b.getUTCHours() === 0 && months > 0;
  if (!wholeMonths) return previousPeriod(p);
  return { from: Date.UTC(a.getUTCFullYear(), a.getUTCMonth() - months, 1), to: p.from - 1 };
}

/** Messages in a period from both people; null if either is missing, so it can't be analysed. */
export function periodMessages(messages: Message[], names: [string, string], p: Period, min = 2): Message[] | null {
  const list = messages.filter((m) => inPeriod(m.ts, p));
  const has = (n: string) => list.some((m) => m.sender === n);
  return list.length >= min && has(names[0]) && has(names[1]) ? list : null;
}

/** Inclusive period covering whole days from `fromDay` to `toDay` (days since epoch). */
export const dayPeriod = (fromDay: number, toDay: number): Period => ({ from: fromDay * DAY, to: toDay * DAY + DAY - 1 });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2025", "March 2025", "Mar 2025 to Feb 2026", or exact days for any other span. */
export function periodLabel(p: Period): string {
  const a = new Date(p.from);
  const b = new Date(p.to + 1); // first instant after the period
  const startsMonth = a.getUTCDate() === 1 && a.getUTCHours() === 0;
  const endsMonth = b.getUTCDate() === 1 && b.getUTCHours() === 0;
  if (startsMonth && endsMonth) {
    const last = new Date(p.to);
    if (a.getUTCMonth() === 0 && last.getUTCMonth() === 11 && a.getUTCFullYear() === last.getUTCFullYear()) return String(a.getUTCFullYear());
    if (a.getUTCFullYear() === last.getUTCFullYear() && a.getUTCMonth() === last.getUTCMonth()) return `${FULL[a.getUTCMonth()]} ${a.getUTCFullYear()}`;
    return `${MONTHS[a.getUTCMonth()]} ${a.getUTCFullYear()} to ${MONTHS[last.getUTCMonth()]} ${last.getUTCFullYear()}`;
  }
  const day = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  return `${day(a)} to ${day(new Date(p.to))}`;
}

/**
 * Trims a period to the days the chat covers. Comparing a part-year (a chat that ends in July) with
 * the whole year before would be unfair; trimmed, it is compared with the same length of time.
 */
export function clipPeriod(p: Period, firstTs: number, lastTs: number): Period {
  const start = Math.floor(firstTs / DAY) * DAY;
  const end = Math.floor(lastTs / DAY) * DAY + DAY - 1;
  return { from: Math.max(p.from, start), to: Math.min(p.to, end) };
}

/** Short name for the comparison period when it has one ("2024", "March 2025"), else a phrase. */
export function comparisonName(p: Period): string {
  const label = periodLabel(comparisonPeriod(p));
  return /^\d{4}$|^[A-Z][a-z]+ \d{4}$/.test(label) ? label : 'the period before';
}
