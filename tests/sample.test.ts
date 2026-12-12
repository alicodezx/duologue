import { describe, expect, it } from 'vitest';
import { parseChat } from '@/features/parser/whatsappParser';
import { analyse } from '@/features/analytics';
import { buildStory } from '@/features/story/story';
import { buildSampleChat, SAMPLE_NAMES } from '@/features/sample/sampleChat';

describe('sample chat', () => {
  const text = buildSampleChat();
  const r = parseChat(text);
  if (!r.ok) throw new Error(r.detail);
  const a = analyse(r.messages, SAMPLE_NAMES, { sessionGapMs: 6 * 3_600_000 });

  it('is the same for every visitor', () => {
    expect(buildSampleChat()).toBe(text);
  });

  it('parses cleanly as a two-person chat with a realistic size', () => {
    expect(r.participants.map((p) => p.name).sort()).toEqual(['Maya', 'Sam']);
    expect(a.overview.totalMessages).toBeGreaterThan(5000);
    expect(a.overview.totalMessages).toBeLessThan(30000);
  });

  it('gives every page and story screen something to show', () => {
    expect(a.rhythm.longestStreak!.length).toBeGreaterThanOrEqual(30);
    expect(a.rhythm.silences[0].to - a.rhythm.silences[0].from).toBeGreaterThan(10 * 86_400_000);
    expect(a.emoji.top.length).toBeGreaterThan(3);
    expect(a.people[0].media + a.people[1].media).toBeGreaterThan(0);
    const ids = buildStory(a).map((s) => s.id);
    for (const id of ['intro', 'total', 'split', 'busiest', 'hour', 'replies', 'starters', 'streak', 'emoji', 'silence', 'personas'])
      expect(ids).toContain(id);
  });

  it('marks message milestones and yearly anniversaries on the timeline', () => {
    const t = a.timeline;
    const milestones = t.filter((e) => e.type === 'milestone').map((e) => e.value);
    expect(milestones).toEqual([1000, 5000, 10000].filter((n) => n <= a.overview.totalMessages));
    const ann = t.filter((e) => e.type === 'anniversary');
    expect(ann.map((e) => e.value)).toEqual([1]); // 14 May 2024 to mid-July 2025
    expect(new Date(ann[0].start).toISOString().slice(0, 10)).toBe('2025-05-14');
    // Each milestone points at the right message: the nth message between the two people.
    const nth = t.find((e) => e.type === 'milestone' && e.value === 1000)!;
    const pair = r.messages.filter((m) => m.kind !== 'system' && SAMPLE_NAMES.includes(m.sender ?? ''));
    expect(pair[999].i).toBe(nth.index);
  });
});
