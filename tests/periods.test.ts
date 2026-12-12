import { describe, expect, it } from 'vitest';
import { comparisonPeriod, dayPeriod, periodLabel, periodMessages, previousPeriod } from '@/features/analytics/periods';
import type { Message } from '@/features/parser/whatsappParser';

const year = (y: number) => ({ from: Date.UTC(y, 0, 1), to: Date.UTC(y + 1, 0, 1) - 1 });
const months = (y: number, m: number, n: number) => ({ from: Date.UTC(y, m, 1), to: Date.UTC(y, m + n, 1) - 1 });

describe('periods', () => {
  it('compares a year with the year before, even across a leap year', () => {
    expect(comparisonPeriod(year(2025))).toEqual(year(2024));
    expect(comparisonPeriod(year(2024))).toEqual(year(2023));
  });
  it('compares whole months with the same number of months before', () => {
    expect(comparisonPeriod(months(2025, 3, 3))).toEqual(months(2025, 0, 3)); // Apr–Jun vs Jan–Mar
    expect(comparisonPeriod(months(2025, 0, 12))).toEqual(year(2024));
  });
  it('compares any other span with the same length just before', () => {
    const p = dayPeriod(20_000, 20_009); // 10 days
    expect(comparisonPeriod(p)).toEqual(previousPeriod(p));
    expect(previousPeriod(p)).toEqual(dayPeriod(19_990, 19_999));
  });
  it('labels periods the way people say them', () => {
    expect(periodLabel(year(2025))).toBe('2025');
    expect(periodLabel(months(2025, 2, 1))).toBe('March 2025');
    expect(periodLabel(months(2025, 2, 12))).toBe('Mar 2025 to Feb 2026');
    expect(periodLabel(dayPeriod(Date.UTC(2025, 2, 3) / 86_400_000, Date.UTC(2025, 3, 9) / 86_400_000))).toBe('3 Mar 2025 to 9 Apr 2025');
  });
  it('accepts a period only when both people wrote in it', () => {
    const m = (i: number, sender: string, y: number): Message => ({ i, ts: Date.UTC(y, 5, 1), sender, text: 'hi', kind: 'text', edited: false });
    const msgs = [m(0, 'A', 2024), m(1, 'B', 2024), m(2, 'A', 2025), m(3, 'A', 2025)];
    expect(periodMessages(msgs, ['A', 'B'], year(2024))).toHaveLength(2);
    expect(periodMessages(msgs, ['A', 'B'], year(2025))).toBeNull();
  });
});
