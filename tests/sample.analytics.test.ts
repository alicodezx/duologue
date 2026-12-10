import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseChat } from '@/features/parser/whatsappParser';
import { analyse } from '@/features/analytics';

const SAMPLE = resolve(__dirname, '..', 'WhatsApp Chat with Preet.txt');

/** Independent re-computation from raw lines (no parser code), for cross-checking. */
function rawFacts(text: string) {
  const re = /^(\d{1,2})\/(\d{1,2})\/(\d{2}), (\d{1,2}):(\d{2})\u202F([AP])M - ([^:]+): /;
  const rows: { ts: number; who: string; day: string }[] = [];
  for (const line of text.split('\n')) {
    const m = re.exec(line);
    if (!m) continue;
    let h = Number(m[4]) % 12;
    if (m[6] === 'P') h += 12;
    rows.push({ ts: Date.UTC(2000 + Number(m[3]), Number(m[1]) - 1, Number(m[2]), h, Number(m[5])), who: m[7], day: `${m[3]}-${m[1]}-${m[2]}` });
  }
  const perDay = new Map<string, number>();
  for (const r of rows) perDay.set(r.day, (perDay.get(r.day) ?? 0) + 1);
  let sessions = 0;
  rows.forEach((r, i) => { if (i === 0 || r.ts - rows[i - 1].ts >= 6 * 3600_000) sessions++; });
  return { rows, activeDays: perDay.size, peak: Math.max(...perDay.values()), sessions };
}

describe.skipIf(!existsSync(SAMPLE))('sample analytics cross-check', () => {
  const text = existsSync(SAMPLE) ? readFileSync(SAMPLE, 'utf8') : '';
  const t0 = performance.now();
  const parsed = parseChat(text);
  if (!parsed.ok) throw new Error(parsed.detail);
  const t1 = performance.now();
  const names = [parsed.participants[0].name, parsed.participants[1].name] as [string, string];
  const a = analyse(parsed.messages, names, { sessionGapMs: 6 * 3600_000 });
  const t2 = performance.now();
  const raw = rawFacts(text);

  it('matches independent totals', () => {
    expect(a.overview.totalMessages).toBe(raw.rows.length);
    expect(a.overview.activeDays).toBe(raw.activeDays);
    expect(a.rhythm.topDays[0].total).toBe(raw.peak);
    expect(a.sessions.count).toBe(raw.sessions);
    expect(a.rhythm.hourly.flat().reduce((x, y) => x + y, 0)).toBe(raw.rows.length);
    expect(a.rhythm.monthly.reduce((n, m) => n + m.counts[0] + m.counts[1], 0)).toBe(raw.rows.length);
  });

  it('runs fast enough for an interactive app', () => {
    // Printed for the record; content-free.
    console.info(`parse ${(t1 - t0).toFixed(0)}ms, analyse ${(t2 - t1).toFixed(0)}ms, ${a.overview.totalMessages} msgs, ${a.sessions.count} sessions, ${a.awards.length} awards, ${a.timeline.length} events`);
    expect(t2 - t0).toBeLessThan(5000);
  });
});
