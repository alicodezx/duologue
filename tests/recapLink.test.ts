import { describe, expect, it } from 'vitest';
import { CARD_PREFIX, cardLink, readCardLink } from '@/features/story/recapLink';
import type { Recap } from '@/features/story/story';

const recap: Recap = {
  names: ['Zoë 🌸', 'Ravi Kumār'],
  range: 'Sep 2024 to Dec 2026', span: '2 years, 3 months', total: 33418, perDay: 48.6,
  messages: [17173, 16245], shares: ['51%', '49%'], replies: ['1m', '1m'],
  busiest: { date: '17 Dec 2025', count: 445 }, streak: 62, emoji: ['😂', 225], conversations: 796,
};
const BASE = 'https://example.test/';
const hashOf = (url: string) => url.slice(BASE.length);

describe('recap card links', () => {
  it('round-trips every figure, including names with emoji and accents', () => {
    const card = readCardLink(hashOf(cardLink(recap, true, BASE)));
    expect(card).toEqual(recap);
  });

  it('leaves names out of the link when the card hides them', () => {
    const url = cardLink(recap, false, BASE);
    expect(decodeURIComponent(url)).not.toContain('Ravi');
    expect(readCardLink(hashOf(url))?.names).toBeNull();
  });

  it('keeps everything after # so it is never sent to a server', () => {
    expect(cardLink(recap, true, BASE).startsWith(BASE + CARD_PREFIX)).toBe(true);
  });

  it('rejects damaged or tampered links instead of drawing them', () => {
    expect(readCardLink('#card=not-base64!!')).toBeNull();
    expect(readCardLink('#card=')).toBeNull();
    expect(readCardLink('#/overview')).toBeNull();
    const enc = (d: unknown) => '#card=' + btoa(JSON.stringify(d)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(readCardLink(enc([2, null, 'x', 'y', 5, 1, [1, 1], ['1%', '1%'], null, null, null, null, 1]))).toBeNull(); // unknown version
    expect(readCardLink(enc([1, ['A'.repeat(500), 'B'], 'x', 'y', 5, 1, [1, 1], ['1%', '1%'], null, null, null, null, 1]))).toBeNull(); // oversized name
    const odd = readCardLink(enc([1, null, 'x', 'y', 5, 1, [1, -4], ['1%', '<b>'], null, null, null, null, 1]));
    expect(odd?.messages).toEqual([0, 0]); // negative count dropped
  });
});
