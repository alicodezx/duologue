import { describe, expect, it } from 'vitest';
import { parseChat, type Message } from '@/features/parser/whatsappParser';
import { analyse } from '@/features/analytics';
import { fmtDate, fmtDuration, fmtInt, fmtMonthKey, fmtPct } from '@/utils/format';
import { searchMessages } from '@/features/explore/search';
import { personaFor } from '@/features/analytics/persona';

describe('format', () => {
  it.each([
    [0, '0s'], [45_000, '45s'], [60_000, '1m'], [61_000, '1m 1s'], [3_600_000, '1h'], [3_660_000 * 2, '2h 2m'], [86_400_000, '1d'], [90_000_000, '1d 1h'],
  ])('fmtDuration(%d) = %s', (ms, out) => expect(fmtDuration(ms)).toBe(out));
  it('formats integers and percentages', () => {
    expect(fmtInt(33418)).toBe('33,418');
    expect(fmtPct(0.4567)).toBe('46%');
    expect(fmtPct(0.004)).toBe('0.4%');
    expect(fmtPct(0.0003)).toBe('<0.1%');
    expect(fmtPct(0)).toBe('0%');
    expect(fmtDate(Date.UTC(2024, 8, 10, 14))).toBe('10 Sep 2024');
    expect(fmtMonthKey('2025-09', true)).toBe('Sep 25');
    expect(fmtMonthKey('2025-09')).toBe('September 2025');
  });
});

const msg = (i: number, sender: string, text: string, day: number, kind: Message['kind'] = 'text'): Message => ({
  i, ts: Date.UTC(2024, 0, day, 12), sender, text, kind, edited: false,
});

describe('searchMessages', () => {
  const msgs = [
    msg(0, 'A', 'Hello there', 1),
    msg(1, 'B', 'see https://x.com', 2),
    msg(2, 'A', '<Media omitted>', 3, 'media'),
    msg(3, 'B', 'hello 😂', 4),
    msg(4, 'A', 'a much longer message about HELLO and more', 5),
  ];
  const names: [string, string] = ['A', 'B'];
  it('matches keywords case-insensitively, newest first', () => {
    expect(searchMessages(msgs, names, { text: 'hello' })).toEqual([4, 3, 0]);
  });
  it('filters by sender, date range and kind', () => {
    expect(searchMessages(msgs, names, { text: 'hello', sender: 1 })).toEqual([3]);
    expect(searchMessages(msgs, names, { from: Date.UTC(2024, 0, 2), to: Date.UTC(2024, 0, 3, 23) })).toEqual([2, 1]);
    expect(searchMessages(msgs, names, { kind: 'links' })).toEqual([1]);
    expect(searchMessages(msgs, names, { kind: 'media' })).toEqual([2]);
    expect(searchMessages(msgs, names, { emoji: '😂' })).toEqual([3]);
  });
  it('sorts by length for the longest-messages view', () => {
    expect(searchMessages(msgs, names, { sort: 'longest' })[0]).toBe(4);
  });
});

describe('personaFor', () => {
  const text = [
    '13/05/2024, 01:00 - Ann: are you awake? what are you doing? why?',
    '13/05/2024, 01:01 - Bob: yes',
    '13/05/2024, 01:02 - Ann: haha really? tell me everything about your day please',
    '13/05/2024, 01:03 - Bob: ok',
    '13/05/2024, 01:04 - Ann: what happened next? and then?',
    '13/05/2024, 09:05 - Bob: morning',
  ].join('\n');
  const r = parseChat(text);
  if (!r.ok) throw new Error(r.detail);
  const a = analyse(r.messages, ['Ann', 'Bob'], { sessionGapMs: 6 * 3_600_000 });

  it('only states traits backed by a clear difference', () => {
    const ann = personaFor(a, 0);
    expect(ann.lines.some((l) => l.id === 'questions')).toBe(true);
    expect(ann.lines.some((l) => l.id === 'wordy')).toBe(true);
    const bob = personaFor(a, 1);
    expect(bob.lines.some((l) => l.id === 'questions')).toBe(false);
  });
  it('gives each person a title', () => {
    expect(personaFor(a, 0).title.length).toBeGreaterThan(0);
  });
});
