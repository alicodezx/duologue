import { describe, expect, it } from 'vitest';
import { parseChat } from '@/features/parser/whatsappParser';
import { analyse } from '@/features/analytics';

const MIN = 60_000;
const HOUR = 60 * MIN;

// Worked by hand:
// Ann 10:00, Ann 10:20 (a follow-up after 20 min), Bob 10:25, Bob 10:26, Ann 12:00, Bob next day 09:00.
function fixture() {
  const r = parseChat([
    '20/03/2024, 10:00 - Ann: hello?',
    '20/03/2024, 10:20 - Ann: you there',
    '20/03/2024, 10:25 - Bob: sorry, yes',
    '20/03/2024, 10:26 - Bob: what is up',
    '20/03/2024, 12:00 - Ann: never mind',
    '21/03/2024, 09:00 - Bob: morning',
  ].join('\n'));
  if (!r.ok) throw new Error(r.detail);
  return analyse(r.messages, ['Ann', 'Bob'], { sessionGapMs: 6 * HOUR });
}

describe('waiting and follow-ups', () => {
  it('counts follow-ups after 15 minutes without a reply', () => {
    const w = fixture().waiting;
    expect(w.people[0].followUps).toBe(1);
    expect(w.people[0].longestFollowUp?.ms).toBe(20 * MIN);
    expect(w.people[1].followUps).toBe(0); // Bob's 1-minute second message is not a follow-up
    expect(w.people[0].followUpShare).toBeCloseTo(1 / 2); // one of Ann's two turns
  });

  it('records the longest waits for each person, overnight included', () => {
    const w = fixture().waiting;
    expect(w.people[0].longestWaits.map((x) => x.ms)).toEqual([21 * HOUR, 5 * MIN]);
    expect(w.people[1].longestWaits.map((x) => x.ms)).toEqual([94 * MIN]);
  });

  it('builds monthly trends aligned with the monthly counts', () => {
    const a = fixture();
    expect(a.trends.starts).toEqual([[1, 1]]); // Ann starts day one, Bob starts day two
    expect(a.trends.followUps).toEqual([[1, 0]]);
    expect(a.trends.replyMedian).toEqual([[null, null]]); // fewer than 3 replies each
    expect(a.trends.replyCount).toEqual([[1, 1]]);
  });
});
