const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const dec1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

export const fmtInt = (n: number): string => intFmt.format(Math.round(n));
export const fmtDec = (n: number): string => dec1.format(n);

/** 0.4567 → "46%"; small shares keep one decimal so they don't read as zero. */
export function fmtPct(share: number): string {
  const p = share * 100;
  if (p > 0 && p < 0.05) return '<0.1%';
  if (p > 0 && p < 1) return `${dec1.format(p)}%`;
  return `${Math.round(p)}%`;
}

/** Compact human duration: 45s, 3m 5s, 2h 14m, 3d 4h. */
export function fmtDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  const two = (big: number, bu: string, small: number, su: string) => (small ? `${big}${bu} ${small}${su}` : `${big}${bu}`);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return two(m, 'm', s % 60, 's');
  const h = Math.floor(m / 60);
  if (h < 24) return two(h, 'h', m % 60, 'm');
  return two(Math.floor(h / 24), 'd', h % 24, 'h');
}

const dateLong = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Timestamps are wall-clock values stored as UTC (see utils/time), so every formatter uses UTC.
export function fmtDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export const fmtDateLong = (ts: number): string => dateLong.format(ts);
export const fmtTime = (ts: number): string => timeFmt.format(ts);
export const fmtDateTime = (ts: number): string => `${fmtDate(ts)}, ${timeFmt.format(ts)}`;

export function fmtMonthKey(key: string, short = false): string {
  const [y, m] = key.split('-').map(Number);
  if (short) return `${MONTHS[(m || 1) - 1]} ${String(y).slice(-2)}`;
  return monthFmt.format(Date.UTC(y, (m || 1) - 1, 1));
}

export function fmtHour(h: number): string {
  if (h === 0) return '12 am';
  if (h === 12) return '12 pm';
  return h < 12 ? `${h} am` : `${h - 12} pm`;
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** "2 years, 3 months" style span from a day count. */
export function fmtSpan(days: number): string {
  if (days < 1) return 'less than a day';
  if (days < 60) return `${days} day${days === 1 ? '' : 's'}`;
  const months = Math.round(days / 30.44);
  if (months < 24) return `${months} months`;
  const y = Math.floor(months / 12);
  const rem = months % 12;
  return rem ? `${y} years, ${rem} month${rem === 1 ? '' : 's'}` : `${y} years`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${fmtInt(n)} ${n === 1 ? one : many}`;
}
