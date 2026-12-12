import { describe, expect, it } from 'vitest';
import { termMatcher, termTrend } from '@/features/explore/termTrend';
import type { Message } from '@/features/parser/whatsappParser';

const msg = (i: number, sender: string, text: string, month: number, day = 1): Message => ({
  i, ts: Date.UTC(2024, month, day, 12), sender, text, kind: 'text', edited: false,
});

describe('termMatcher', () => {
  it('counts whole words only, ignoring case', () => {
    const c = termMatcher('love')!;
    expect(c('Love you, love you')).toBe(2);
    expect(c('glove and lovely')).toBe(0);
  });
  it('matches phrases across extra spaces', () => expect(termMatcher('good  night')!('good night, GOOD   NIGHT')).toBe(2));
  it('works in other scripts', () => expect(termMatcher('जान')!('जान, मेरी जान')).toBe(2));
  it('counts each emoji, treating ❤ and ❤️ alike', () => {
    expect(termMatcher('😂')!('😂😂 ok 😂')).toBe(3);
    expect(termMatcher('❤️')!('❤ and ❤️')).toBe(2);
  });
  it('ignores an empty term', () => expect(termMatcher('   ')).toBeNull());
});

describe('termTrend', () => {
  const messages: Message[] = [
    msg(0, 'Ann', 'hey', 0),
    msg(1, 'Bob', 'love this', 0, 5),
    msg(2, 'Ann', 'love love', 1),
    { ...msg(3, 'Ann', 'love', 1), kind: 'deleted' },
    msg(4, 'Cy', 'love', 1),
  ];
  it('counts per person per month, from text messages of the pair only', () => {
    const t = termTrend(messages, ['Ann', 'Bob'], ['2024-01', '2024-02'], 'love')!;
    expect(t.months).toEqual([[0, 1], [2, 0]]);
    expect(t.total).toEqual([2, 1]);
    expect(t.messages).toBe(2);
    expect(t.first).toMatchObject({ index: 1, who: 1 });
    expect(t.peak).toEqual({ key: '2024-02', count: 2 });
  });
});
