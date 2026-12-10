export type HeaderStyle = 'android' | 'ios';

export interface RawHeader {
  a: number;
  b: number;
  c: number;
  hour: number;
  minute: number;
  second: number;
  ampm: 'AM' | 'PM' | null;
  /** Everything after the timestamp prefix: "Sender: body" or a system notice. */
  rest: string;
  style: HeaderStyle;
}

// Date: 1-4 digit fields separated by / . or -, optional trailing dot (some locales).
const DATE = String.raw`(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})\.?`;
// Spaces: regular, NBSP (U+00A0) and narrow NBSP (U+202F, used by recent Android builds).
const SP = String.raw`[\s\xA0\u202F]`;
// Time: H:MM or H.MM with optional seconds, then optional AM/PM in many spellings ("PM", "p. m.").
const TIME = String.raw`(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:${SP}*([AaPp])\.?${SP}?[Mm]\.?)?`;

// Bodies use [\s\S] because a message can contain a bare carriage return.
const ANDROID = new RegExp(String.raw`^${DATE},?${SP}+${TIME}${SP}*[-–]${SP}([\s\S]*)$`);
const IOS = new RegExp(String.raw`^\[${DATE},?${SP}+${TIME}\]${SP}?([\s\S]*)$`);

// Directional marks and BOM that iOS exports put before lines.
const LEADING_MARKS = /^[\u200E\u200F\uFEFF\u202A-\u202E]+/;

/** Recognises a line that starts a new message; returns null for continuation lines. */
export function matchHeader(line: string): RawHeader | null {
  const clean = line.replace(LEADING_MARKS, '');
  const c0 = clean.charCodeAt(0);
  const style: HeaderStyle | null = c0 === 91 /* [ */ ? 'ios' : c0 >= 48 && c0 <= 57 ? 'android' : null;
  if (!style) return null;
  const m = (style === 'ios' ? IOS : ANDROID).exec(clean);
  if (!m) return null;
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  if (hour > 23 || minute > 59) return null;
  const ampm = m[7] ? (m[7].toUpperCase() === 'A' ? 'AM' : 'PM') : null;
  if (ampm && (hour < 1 || hour > 12)) return null;
  return {
    a: Number(m[1]),
    b: Number(m[2]),
    c: Number(m[3]),
    hour,
    minute,
    second: m[6] ? Number(m[6]) : 0,
    ampm,
    rest: m[8],
    style,
  };
}

export function to24h(hour: number, ampm: 'AM' | 'PM' | null): number {
  if (!ampm) return hour;
  if (ampm === 'AM') return hour === 12 ? 0 : hour;
  return hour === 12 ? 12 : hour + 12;
}
