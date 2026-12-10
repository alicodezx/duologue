import { describe, expect, it } from 'vitest';
import { parseChat } from '@/features/parser/whatsappParser';
import { analyse } from '@/features/analytics';
import { extractEmojis } from '@/features/analytics/emojis';
import { tokenize } from '@/features/analytics/vocabulary';

const MIN = 60_000;
const HOUR = 60 * MIN;

// Hand-checked fixture. Expected values below were worked out on paper.
const FIXTURE = [
  '13/05/2024, 09:00 - Ann: Good morning! How are you?',
  '13/05/2024, 09:00 - Ann: 😂😂❤️',
  "13/05/2024, 09:02 - Bob: hey haha I'm good",
  '13/05/2024, 09:10 - Ann: <Media omitted>',
  '13/05/2024, 09:11 - Bob: see https://example.com',
  '13/05/2024, 23:30 - Ann: still up?',
  '14/05/2024, 00:30 - Bob: YES I AM',
  '14/05/2024, 00:31 - Bob: gn',
  '20/05/2024, 10:00 - Bob: hello again',
  '20/05/2024, 10:00 - Ann: hi 👋🏽 👋🏽',
].join('\n');

function fixture(gapHours = 6) {
  const r = parseChat(FIXTURE);
  if (!r.ok) throw new Error(r.detail);
  return analyse(r.messages, ['Ann', 'Bob'], { sessionGapMs: gapHours * HOUR });
}

describe('overview', () => {
  const a = fixture();
  it('counts messages, words and days per person', () => {
    expect(a.overview.totalMessages).toBe(10);
    expect(a.people.map((p) => p.messages)).toEqual([5, 5]);
    expect(a.people.map((p) => p.words)).toEqual([8, 11]);
    expect(a.overview.activeDays).toBe(3);
    expect(a.overview.spanDays).toBe(8);
    expect(a.people[0].media).toBe(1);
    expect(a.people[1].links).toBe(1);
  });
  it('references first and last messages', () => {
    expect(a.overview.firstIndex).toBe(0);
    expect(a.overview.lastIndex).toBe(9);
  });
});

describe('rhythm', () => {
  const a = fixture();
  it('buckets by hour per person', () => {
    expect(a.rhythm.hourly[9]).toEqual([3, 2]);
    expect(a.rhythm.hourly[0]).toEqual([0, 2]);
  });
  it('finds the peak day and the longest silence', () => {
    expect(a.rhythm.topDays[0]).toMatchObject({ total: 6 });
    expect(a.rhythm.silences[0].to - a.rhythm.silences[0].from).toBe(6 * 24 * HOUR + 9 * HOUR + 29 * MIN);
  });
  it('fills months contiguously', () => {
    expect(a.rhythm.monthly.map((m) => m.key)).toEqual(['2024-05']);
    expect(a.rhythm.monthly[0].counts).toEqual([5, 5]);
  });
});

describe('sessions and replies', () => {
  const a = fixture();
  it('splits sessions on the inactivity gap and credits initiators and closers', () => {
    expect(a.sessions.count).toBe(3);
    expect(a.sessions.initiated).toEqual([2, 1]);
    expect(a.sessions.lastWord).toEqual([1, 2]);
  });
  it('merges consecutive messages into turns and measures in-session replies only', () => {
    expect(a.replies.people[1].count).toBe(3);
    expect(a.replies.people[1].median).toBe(2 * MIN);
    expect(a.replies.people[1].mean).toBe(21 * MIN);
    expect(a.replies.people[0].count).toBe(2);
    expect(a.replies.people[0].median).toBe(4 * MIN);
    expect(a.replies.people[1].fastest?.ms).toBe(1 * MIN);
    expect(a.replies.people[1].slowest?.ms).toBe(60 * MIN);
  });
  it('excludes a reply that crosses the session gap', () => {
    // Ann's 23:30 message follows Bob's 09:11 message by 14h19m: not a reply at 6h, a reply at 24h.
    expect(fixture(6).replies.people[0].count).toBe(2);
    expect(fixture(24).replies.people[0].count).toBe(3);
  });
  it('reports the share of turn handovers within thresholds', () => {
    // 6 handovers: 2m, 8m, 1m, 14h19m, 60m, 0m
    expect(a.replies.within.map((w) => w.count)).toEqual([2, 3, 5, 6]);
    expect(a.replies.handovers).toBe(6);
  });
  it('measures double texting from turn sizes', () => {
    expect(a.replies.people[0].multiTurns).toBe(1);
    expect(a.replies.people[1].multiTurns).toBe(1);
  });
});

describe('voices', () => {
  const a = fixture();
  it('counts questions, caps, laughter, greetings and sign-offs', () => {
    expect(a.voices.people[0].questions).toBe(2);
    expect(a.voices.people[1].caps).toBe(1);
    expect(a.voices.people[1].laughs).toBe(1);
    expect(a.voices.people[0].greetings).toEqual([['good morning', 1]]);
    expect(a.voices.people[1].greetings).toEqual([['hello', 1]]);
    expect(a.voices.people[1].signoffs).toEqual([['gn', 1]]);
  });
});

describe('emoji', () => {
  const a = fixture();
  it('counts grapheme emoji per person with skin tones as one', () => {
    expect(a.emoji.people[0].total).toBe(5);
    expect(a.emoji.people[1].total).toBe(0);
    expect(a.emoji.people[0].top).toContainEqual(['😂', 2]);
    expect(a.emoji.people[0].top.find(([e]) => e === '👋🏽')?.[1]).toBe(2);
  });
  it('finds combinations of distinct emoji in one message', () => {
    expect(a.emoji.combos).toEqual([[['😂', '❤️'], 1]]);
  });
  it('extracts ZWJ sequences and normalises variation selectors', () => {
    expect(extractEmojis('a 👩\u200D❤️\u200D👨 b ❤ c ❤️')).toEqual(['👩\u200D❤️\u200D👨', '❤️', '❤️']);
  });
});

describe('awards', () => {
  const a = fixture();
  it('gives Night Owl to the person with the larger late-night share', () => {
    const owl = a.awards.find((w) => w.id === 'nightOwl');
    expect(owl?.winner).toBe(1);
    expect(owl?.values).toEqual([0, 0.4]);
  });
  it('calls a tie when the difference is under 2%', () => {
    expect(a.awards.find((w) => w.id === 'chatterbox')?.winner).toBeNull();
  });
});

describe('tokenize', () => {
  it('splits Unicode words, keeps apostrophes and drops URLs', () => {
    expect(tokenize("I'm fine, merci! Größe 3 https://x.y/z")).toEqual(["i'm", 'fine', 'merci', 'größe', '3']);
  });
});
