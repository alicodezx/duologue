import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseChat } from '@/features/parser/whatsappParser';

const NNBSP = '\u202F';
const wall = (y: number, mo: number, d: number, h: number, mi: number, s = 0) => Date.UTC(y, mo - 1, d, h, mi, s);

function ok(text: string, opts?: Parameters<typeof parseChat>[1]) {
  const r = parseChat(text, opts);
  if (!r.ok) throw new Error(`expected ok, got ${r.error}: ${r.detail}`);
  return r;
}

const ANDROID = [
  `9/9/24, 2:12${NNBSP}PM - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them. *Learn more*`,
  `9/10/24, 10:34${NNBSP}AM - Preet: Kidhar?`,
  `9/10/24, 10:35${NNBSP}AM - Ali Muhammad: Exams:`,
  `PF Monday 28 Oct 11:30 to 1:00`,
  `Note: bring calculator`,
  ``,
  `last line`,
  `9/10/24, 12:05${NNBSP}PM - Preet: <Media omitted>`,
  `9/10/24, 12:06${NNBSP}PM - Preet: `,
  `9/13/24, 12:00${NNBSP}AM - Ali Muhammad: midnight <This message was edited>`,
  `9/13/24, 12:01${NNBSP}AM - Preet pinned a message.`,
].join('\n');

describe('parseChat (Android)', () => {
  const r = ok(ANDROID);
  it('separates system lines from messages', () => {
    expect(r.messages.filter((m) => m.kind === 'system')).toHaveLength(2);
    expect(r.messages.filter((m) => m.kind !== 'system')).toHaveLength(5);
  });
  it('keeps multiline bodies with colons and times intact', () => {
    expect(r.messages[2].text).toBe('Exams:\nPF Monday 28 Oct 11:30 to 1:00\nNote: bring calculator\n\nlast line');
    expect(r.messages[2].sender).toBe('Ali Muhammad');
  });
  it('reads 12-hour times including 12 AM as midnight', () => {
    expect(r.messages[1].ts).toBe(wall(2024, 9, 10, 10, 34));
    expect(r.messages[5].ts).toBe(wall(2024, 9, 13, 0, 0));
    expect(r.format.clock).toBe('12h');
    expect(r.format.dateOrder).toBe('MDY');
  });
  it('classifies placeholders, empty bodies and edits', () => {
    expect(r.messages[3].kind).toBe('media');
    expect(r.messages[4].kind).toBe('empty');
    expect(r.messages[5]).toMatchObject({ kind: 'text', edited: true, text: 'midnight' });
  });
  it('lists participants by message count, excluding system lines', () => {
    expect(r.participants.map((p) => p.name).sort()).toEqual(['Ali Muhammad', 'Preet']);
  });
});

describe('parseChat (other formats)', () => {
  it('parses 24h DMY Android with NBSP and CRLF/BOM', () => {
    const r = ok('\uFEFF15/01/2024, 21:05 - Ana Lucía: hola\r\n16/01/2024, 08:00 - Bo: olá: tudo bem?\r\n');
    expect(r.format.dateOrder).toBe('DMY');
    expect(r.format.clock).toBe('24h');
    expect(r.messages[0]).toMatchObject({ sender: 'Ana Lucía', text: 'hola', ts: wall(2024, 1, 15, 21, 5) });
    expect(r.messages[1].text).toBe('olá: tudo bem?');
  });
  it('parses iOS bracket exports with seconds and LRM marks', () => {
    const r = ok([
      '[15/01/2024, 21:05:33] Sam Lee: \u200EMessages and calls are end-to-end encrypted. No one outside of this chat can read them.',
      '[15/01/2024, 21:05:40] Sam Lee: hey 👋🏽',
      '\u200E[15/01/2024, 21:06:02] Jo: \u200Eimage omitted',
      '[16/01/2024, 9:07:00 AM] Jo: two',
      'lines',
    ].join('\n'));
    expect(r.messages[0].kind).toBe('system');
    expect(r.messages[0].sender).toBeNull();
    expect(r.messages[1]).toMatchObject({ sender: 'Sam Lee', text: 'hey 👋🏽', ts: wall(2024, 1, 15, 21, 5, 40) });
    expect(r.messages[2].kind).toBe('media');
    expect(r.messages[3].text).toBe('two\nlines');
    expect(r.participants.map((p) => p.name).sort()).toEqual(['Jo', 'Sam Lee']);
  });
  it('treats a continuation line that only contains a time as body text', () => {
    const r = ok('13/2/24, 9:00 - A: plan\n12:30 - note: buy milk\n13/2/24, 9:01 - B: ok');
    expect(r.messages[0].text).toBe('plan\n12:30 - note: buy milk');
  });
  it('detects group chats with more than two participants', () => {
    const r = ok('13/2/24, 9:00 - A: x\n13/2/24, 9:01 - B: y\n13/2/24, 9:02 - C: z\n13/2/24, 9:03 - A added D');
    expect(r.participants).toHaveLength(3);
    expect(r.isGroup).toBe(true);
  });
  it('flags ambiguous date order and accepts an explicit override', () => {
    const text = '3/4/24, 9:00 - A: x\n3/4/24, 9:01 - B: y';
    const r = parseChat(text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('ambiguous-dates');
    expect(ok(text, { dateOrder: 'DMY' }).messages[0].ts).toBe(wall(2024, 4, 3, 9, 0));
  });
  it('rejects empty and non-WhatsApp text with a reason', () => {
    const e = parseChat('');
    expect(e.ok).toBe(false);
    if (!e.ok) expect(e.error).toBe('empty');
    const n = parseChat('Dear diary,\nToday was fine.\nNothing else.');
    expect(n.ok).toBe(false);
    if (!n.ok) expect(n.error).toBe('not-whatsapp');
  });
});

const SAMPLE = resolve(__dirname, '..', 'WhatsApp Chat with Preet.txt');
describe.skipIf(!existsSync(SAMPLE))('sample export integration', () => {
  const text = existsSync(SAMPLE) ? readFileSync(SAMPLE, 'utf8') : '';
  const r = ok(text);
  // Independent counts, computed from raw lines without the parser.
  // A bare CR inside a message is a line break too.
  const lines = text.split(/\r\n|\n|\r/);
  const isHeader = (l: string) => /^\d{1,2}\/\d{1,2}\/\d{2}, \d{1,2}:\d{2}\u202F[AP]M - /.test(l);
  const headerLines = lines.filter(isHeader);
  const sysLines = headerLines.filter((l) => !/^[^-]+ - [^:]+: |^[^-]+ - [^:]+:$/.test(l));

  it('parses one message per header line', () => {
    expect(r.messages).toHaveLength(headerLines.length);
    expect(r.messages.filter((m) => m.kind === 'system')).toHaveLength(sysLines.length);
  });
  it('identifies exactly two participants with independent counts', () => {
    const counts: Record<string, number> = {};
    for (const l of headerLines) {
      const m = /^[^-]+ - ([^:]+): ?/.exec(l);
      if (m && !sysLines.includes(l)) counts[m[1]] = (counts[m[1]] ?? 0) + 1;
    }
    expect(Object.fromEntries(r.participants.map((p) => [p.name, p.count]))).toEqual(counts);
  });
  it('preserves every continuation line inside a message body', () => {
    const continuation = lines.filter((l, i) => !isHeader(l) && !(i === lines.length - 1 && l === '')).length;
    const bodyExtraLines = r.messages.reduce((n, m) => n + (m.text.split('\n').length - 1), 0);
    expect(bodyExtraLines).toBe(continuation);
  });
  it('reads first and last timestamps correctly', () => {
    expect(r.messages[0].ts).toBe(wall(2024, 9, 9, 14, 12));
    expect(r.messages[r.messages.length - 1].ts).toBe(wall(2026, 12, 10, 0, 3));
    expect(r.format).toMatchObject({ dateOrder: 'MDY', clock: '12h', style: 'android' });
  });
});
