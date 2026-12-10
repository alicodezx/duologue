// Timestamps are wall-clock times encoded as UTC epochs: always read them with UTC getters
// so the viewer's timezone and daylight saving never shift a message.

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const dayOf = (ts: number): number => Math.floor(ts / DAY);
export const hourOf = (ts: number): number => new Date(ts).getUTCHours();
/** 0 = Monday … 6 = Sunday. */
export const weekdayOf = (ts: number): number => (new Date(ts).getUTCDay() + 6) % 7;

export function monthKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export const yearKey = (ts: number): string => String(new Date(ts).getUTCFullYear());

/** All 'YYYY-MM' keys from the month of `from` to the month of `to`, inclusive. */
export function monthRange(from: number, to: number): string[] {
  const a = new Date(from);
  const b = new Date(to);
  const keys: string[] = [];
  let y = a.getUTCFullYear();
  let m = a.getUTCMonth();
  while (y < b.getUTCFullYear() || (y === b.getUTCFullYear() && m <= b.getUTCMonth())) {
    keys.push(`${y}-${String(m + 1).padStart(2, '0')}`);
    m++;
    if (m === 12) {
      m = 0;
      y++;
    }
  }
  return keys;
}

export function median(sorted: number[]): number {
  if (!sorted.length) return 0;
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[idx];
}
