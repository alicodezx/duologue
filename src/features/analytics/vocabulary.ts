import type { Ranked } from './types';

export const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"]+/gi;
const WORD_RE = /[\p{L}\p{N}][\p{L}\p{N}\p{M}'’]*/gu;

/** Lower-cased Unicode words; URLs are removed first, apostrophes stay inside words. */
export function tokenize(text: string): string[] {
  const clean = text.replace(URL_RE, ' ');
  const out: string[] = [];
  for (const m of clean.matchAll(WORD_RE)) {
    out.push(m[0].toLowerCase().replace(/’/g, "'").replace(/'+$/, ''));
  }
  return out;
}

export function countLinks(text: string): number {
  return text.match(URL_RE)?.length ?? 0;
}

export function bump(map: Map<string, number>, key: string, by = 1): void {
  map.set(key, (map.get(key) ?? 0) + by);
}

export function rank(map: Map<string, number>, limit: number, min = 1): Ranked {
  const out: Ranked = [];
  for (const [k, v] of map) if (v >= min) out.push([k, v]);
  out.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return out.slice(0, limit);
}

/** True when a message has letters and every letter is upper-case (4+ letters, so "OK" does not count). */
export function isShouting(text: string): boolean {
  const t = text.includes('http') || text.includes('www.') ? text.replace(URL_RE, '') : text;
  if (/\p{Ll}/u.test(t)) return false;
  let upper = 0;
  for (const _ of t.matchAll(/\p{Lu}/gu)) if (++upper >= 4) return true;
  return false;
}
