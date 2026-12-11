import type { Recap } from './story';

/**
 * Shareable links for the recap card. The link carries only the card's figures (never a message),
 * in the URL fragment after '#card=': browsers do not send fragments to servers, and analytics
 * drops them, so opening a link reveals nothing to anyone but the person viewing it.
 */
export const CARD_PREFIX = '#card=';
const VERSION = 1;

/** The card's figures as stored in a link. Names are left out when the card hides them. */
export type CardData = Omit<Recap, 'names'> & { names: [string, string] | null };

const toB64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

export function cardLink(r: Recap, showNames: boolean, base = location.origin + location.pathname): string {
  const d = [
    VERSION, showNames ? r.names : null, r.range, r.span, r.total, r.perDay, r.messages, r.shares,
    r.replies, r.busiest ? [r.busiest.date, r.busiest.count] : null, r.streak, r.emoji, r.conversations,
  ];
  return base + CARD_PREFIX + toB64Url(JSON.stringify(d));
}

// Links can be edited by hand, so every field is checked and length-capped before it is drawn.
const str = (v: unknown, max = 40): string | null => (typeof v === 'string' && v.length <= max ? v : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e9 ? v : null);
const pair = <T,>(v: unknown, f: (x: unknown) => T | null): [T, T] | null => {
  if (!Array.isArray(v) || v.length !== 2) return null;
  const a = f(v[0]);
  const b = f(v[1]);
  return a === null || b === null ? null : [a, b];
};

/** Reads a card link's fragment; null when it is missing or not a valid card. */
export function readCardLink(hash: string): CardData | null {
  if (!hash.startsWith(CARD_PREFIX)) return null;
  try {
    const d = JSON.parse(fromB64Url(hash.slice(CARD_PREFIX.length)));
    if (!Array.isArray(d) || d[0] !== VERSION) return null;
    const [, names, range, span, total, perDay, messages, shares, replies, busiest, streak, emoji, conversations] = d;
    const card: CardData = {
      names: names === null ? null : pair(names, (x) => str(x, 60)),
      range: str(range) ?? '',
      span: str(span) ?? '',
      total: num(total) ?? 0,
      perDay: num(perDay) ?? 0,
      messages: pair(messages, num) ?? [0, 0],
      shares: pair(shares, (x) => str(x, 8)) ?? ['', ''],
      replies: replies === null ? null : pair(replies, (x) => str(x, 12)),
      busiest: Array.isArray(busiest) && str(busiest[0]) && num(busiest[1]) !== null ? { date: busiest[0], count: busiest[1] } : null,
      streak: streak === null ? null : num(streak),
      emoji: Array.isArray(emoji) && str(emoji[0], 16) && num(emoji[1]) !== null ? [emoji[0], emoji[1]] : null,
      conversations: num(conversations) ?? 0,
    };
    if (names !== null && !card.names) return null;
    return card.total > 0 ? card : null;
  } catch {
    return null;
  }
}
