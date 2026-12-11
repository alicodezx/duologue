import { describe, expect, it } from 'vitest';
import { parseChat } from '@/features/parser/whatsappParser';
import { analyse } from '@/features/analytics';
import { buildRecap, buildStory } from '@/features/story/story';

const HOUR = 3_600_000;

// Two people over three weeks: a busy start, a 10-day silence that Bob breaks, a short streak.
const CHAT = [
  '01/03/2024, 21:00 - Ann Lee: hey 😂',
  '01/03/2024, 21:01 - Bob: hi 😂',
  '01/03/2024, 21:02 - Ann Lee: how was it?',
  '01/03/2024, 21:03 - Bob: good 😂',
  '02/03/2024, 21:00 - Ann Lee: morning',
  '02/03/2024, 21:05 - Bob: yo',
  '03/03/2024, 21:00 - Ann Lee: again',
  '03/03/2024, 21:02 - Bob: again',
  '03/03/2024, 21:04 - Ann Lee: ok',
  '13/03/2024, 10:00 - Bob: long time',
  '13/03/2024, 10:01 - Ann Lee: yes',
].join('\n');

function setup() {
  const r = parseChat(CHAT);
  if (!r.ok) throw new Error(r.detail);
  const a = analyse(r.messages, ['Ann Lee', 'Bob'], { sessionGapMs: 6 * HOUR });
  const senderOf = (i: number) => r.messages.find((m) => m.i === i)?.sender ?? null;
  return { a, slides: buildStory(a, senderOf) };
}

describe('buildStory', () => {
  it('states measured facts, using first names', () => {
    const { slides } = setup();
    const by = Object.fromEntries(slides.map((s) => [s.id, s]));
    expect(by.intro.lead).toBe('Ann & Bob');
    expect(by.intro.after).toBe('of messages, from 1 Mar 2024 to 13 Mar 2024.');
    expect(by.total.count).toBe(11);
    expect(by.split.duel?.values).toEqual(['55%', '45%']);
    expect(by.split.after).toBe('Ann sent 1 more.');
    expect(by.busiest.big).toBe('1 Mar 2024');
    expect(by.hour.big).toBe('9 pm');
    expect(by.streak.big).toBe('3 days');
    expect(by.emoji.big).toBe('😂');
    expect(by.emoji.after).toBe('Sent 3 times between you.');
    expect(by.silence.big).toBe('9 days');
    expect(by.silence.after).toBe('Bob broke it on 13 Mar 2024.');
  });

  it('leaves out screens whose numbers are missing or too small', () => {
    const r = parseChat(['21/03/2024, 21:00 - Ann: hi', '21/03/2024, 21:01 - Bob: hey'].join('\n'));
    if (!r.ok) throw new Error(r.detail);
    const ids = buildStory(analyse(r.messages, ['Ann', 'Bob'], { sessionGapMs: 6 * HOUR })).map((s) => s.id);
    expect(ids).not.toContain('replies');
    expect(ids).not.toContain('streak');
    expect(ids).not.toContain('emoji');
    expect(ids).not.toContain('silence');
    expect(ids).toContain('total');
  });
});

describe('buildRecap', () => {
  it('collects the card figures', () => {
    const { a } = setup();
    const r = buildRecap(a);
    expect(r.total).toBe(11);
    expect(r.messages).toEqual([6, 5]);
    expect(r.range).toBe('Mar 2024');
    expect(r.streak).toBe(3);
    expect(r.emoji).toEqual(['😂', 3]);
  });
});
