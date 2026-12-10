import type { Message } from '../parser/whatsappParser';
import type { Pair, Who } from '../analytics/types';
import { URL_RE } from '../analytics/vocabulary';

export type KindFilter = 'all' | 'links' | 'media' | 'deleted' | 'edited';
export type SortOrder = 'newest' | 'oldest' | 'longest';

export interface ExploreQuery {
  text?: string;
  sender?: Who | null;
  /** Inclusive wall-clock bounds (UTC-encoded, like Message.ts). */
  from?: number;
  to?: number;
  kind?: KindFilter;
  emoji?: string;
  sort?: SortOrder;
}

const hasLink = (m: Message) => {
  URL_RE.lastIndex = 0;
  return m.kind === 'text' && URL_RE.test(m.text);
};

/**
 * Returns positions in `messages` (not parser indexes) that match every filter.
 * Plain substring search, case-insensitive, so it works for any language.
 */
export function searchMessages(messages: Message[], names: Pair<string>, q: ExploreQuery): number[] {
  const needle = q.text?.trim().toLowerCase() ?? '';
  const sender = q.sender == null ? null : names[q.sender];
  const kind = q.kind ?? 'all';
  const out: number[] = [];

  for (let p = 0; p < messages.length; p++) {
    const m = messages[p];
    if (sender !== null && m.sender !== sender) continue;
    if (q.from !== undefined && m.ts < q.from) continue;
    if (q.to !== undefined && m.ts > q.to) continue;
    if (kind === 'links' && !hasLink(m)) continue;
    if (kind === 'media' && m.kind !== 'media' && m.kind !== 'viewOnce' && m.kind !== 'contact') continue;
    if (kind === 'deleted' && m.kind !== 'deleted') continue;
    if (kind === 'edited' && !m.edited) continue;
    if (q.emoji && !m.text.includes(q.emoji.replace(/️/g, ''))) continue;
    if (needle && (m.kind !== 'text' || !m.text.toLowerCase().includes(needle))) continue;
    out.push(p);
  }

  const sort = q.sort ?? 'newest';
  if (sort === 'newest') out.reverse();
  else if (sort === 'longest') out.sort((a, b) => messages[b].text.length - messages[a].text.length);
  return out;
}

/** Position of a parser index in the (sorted) message list, or -1. */
export function positionOf(messages: Message[], index: number): number {
  let lo = 0;
  let hi = messages.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const v = messages[mid].i;
    if (v === index) return mid;
    if (v < index) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
