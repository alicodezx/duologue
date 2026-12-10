export type DateOrder = 'DMY' | 'MDY' | 'YMD';
export type DateConfidence = 'certain' | 'inferred' | 'ambiguous';

export interface DateOrderResult {
  order: DateOrder;
  confidence: DateConfidence;
}

type Triple = [number, number, number];

export function normaliseYear(y: number): number {
  if (y >= 1000) return y;
  return y + 2000; // WhatsApp launched in 2009: two-digit years are always 20xx
}

/** Returns [year, month, day] for a triple under a given order. */
export function toYMD(t: Triple, order: DateOrder): [number, number, number] {
  if (order === 'YMD') return [normaliseYear(t[0]), t[1], t[2]];
  if (order === 'DMY') return [normaliseYear(t[2]), t[1], t[0]];
  return [normaliseYear(t[2]), t[0], t[1]];
}

/** Counts how often consecutive dates go backwards in time when read with this order. */
function inversions(triples: Triple[], order: DateOrder): number {
  let count = 0;
  let prev = -Infinity;
  for (const t of triples) {
    const [y, m, d] = toYMD(t, order);
    const key = y * 10000 + m * 100 + d;
    if (key < prev) count++;
    prev = key;
  }
  return count;
}

/**
 * Decides the day/month order of an export from every date it contains.
 * A field above 12 proves the order; otherwise chronological consistency is used,
 * since exports are written in time order.
 */
export function detectDateOrder(triples: Triple[]): DateOrderResult {
  if (triples.some((t) => t[0] > 31)) return { order: 'YMD', confidence: 'certain' };

  const firstOver = triples.some((t) => t[0] > 12);
  const secondOver = triples.some((t) => t[1] > 12);
  if (firstOver && !secondOver) return { order: 'DMY', confidence: 'certain' };
  if (secondOver && !firstOver) return { order: 'MDY', confidence: 'certain' };
  if (firstOver && secondOver) return { order: 'MDY', confidence: 'ambiguous' };

  if (triples.every((t) => t[0] === t[1])) return { order: 'DMY', confidence: 'certain' };

  const dmy = inversions(triples, 'DMY');
  const mdy = inversions(triples, 'MDY');
  if (dmy < mdy) return { order: 'DMY', confidence: 'inferred' };
  if (mdy < dmy) return { order: 'MDY', confidence: 'inferred' };
  return { order: 'DMY', confidence: 'ambiguous' };
}
