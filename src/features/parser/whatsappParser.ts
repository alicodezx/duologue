import { detectDateOrder, toYMD, type DateConfidence, type DateOrder } from './dateDetection';
import { matchHeader, to24h, type HeaderStyle, type RawHeader } from './formats';
import { classifyBody, isSystemText, type MessageKind } from './messageTypes';

export interface Message {
  /** Position in the export, 0-based, system lines included. */
  i: number;
  /** Wall-clock time as written in the export, encoded as a UTC epoch (read it with getUTC*). */
  ts: number;
  sender: string | null;
  text: string;
  kind: MessageKind;
  edited: boolean;
}

export interface Participant {
  name: string;
  count: number;
}

export interface FormatInfo {
  style: HeaderStyle;
  dateOrder: DateOrder;
  dateConfidence: DateConfidence;
  clock: '12h' | '24h';
}

export type ParseErrorCode = 'empty' | 'not-whatsapp' | 'ambiguous-dates' | 'no-messages';

export type ParseResult =
  | {
      ok: true;
      messages: Message[];
      participants: Participant[];
      isGroup: boolean;
      format: FormatInfo;
      warnings: string[];
    }
  | { ok: false; error: ParseErrorCode; detail: string };

export interface ParseOptions {
  /** Forces a day/month order when the file cannot prove one. */
  dateOrder?: DateOrder;
}

// A sender prefix that is really a group event, e.g. `Sam changed the subject from "a: b"`.
const ANDROID_SYSTEM_PREFIX = /\s(changed|added|removed|created|left|joined|deleted|pinned|turned|reset)\s/i;

interface Draft {
  h: RawHeader;
  lines: string[];
}

export function parseChat(input: string, options: ParseOptions = {}): ParseResult {
  const text = input.replace(/^\uFEFF/, '');
  if (text.trim() === '') {
    return { ok: false, error: 'empty', detail: 'The file is empty.' };
  }

  // CRLF and LF end lines; a lone CR inside a message is a soft line break.
  const lines = text.split(/\r?\n/).map((l) => (l.includes('\r') ? l.replace(/\r/g, '\n') : l));
  if (lines[lines.length - 1] === '') lines.pop();

  const drafts: Draft[] = [];
  let orphanLines = 0;
  let firstContentLineIsHeader: boolean | null = null;

  for (const line of lines) {
    const h = matchHeader(line);
    if (firstContentLineIsHeader === null && line.trim() !== '') firstContentLineIsHeader = h !== null;
    if (h) drafts.push({ h, lines: [] });
    else if (drafts.length) drafts[drafts.length - 1].lines.push(line);
    else orphanLines++;
  }

  if (!drafts.length || !firstContentLineIsHeader) {
    return {
      ok: false,
      error: 'not-whatsapp',
      detail:
        'No WhatsApp message lines were found. Each message in an export starts with a date and time, like "9/10/24, 10:34 PM - Name: Hello".',
    };
  }

  const detected = detectDateOrder(drafts.map((d) => [d.h.a, d.h.b, d.h.c]));
  if (detected.confidence === 'ambiguous' && !options.dateOrder) {
    return {
      ok: false,
      error: 'ambiguous-dates',
      detail:
        'Every date in this file could be read as day/month or month/day, so the order cannot be proven. Choose the format your phone uses.',
    };
  }
  const order = options.dateOrder ?? detected.order;
  const confidence: DateConfidence = options.dateOrder ? 'certain' : detected.confidence;

  const warnings: string[] = [];
  if (orphanLines) warnings.push(`${orphanLines} line(s) before the first message were ignored.`);

  const messages: Message[] = [];
  const counts = new Map<string, number>();
  let invalidDates = 0;
  let has12h = false;

  for (const d of drafts) {
    const [y, mo, day] = toYMD([d.h.a, d.h.b, d.h.c], order);
    if (mo < 1 || mo > 12 || day < 1 || day > 31) {
      invalidDates++;
      // Not a real header under the detected order: keep its text with the previous message.
      if (messages.length) messages[messages.length - 1].text += '\n' + reconstruct(d);
      continue;
    }
    if (d.h.ampm) has12h = true;
    const ts = Date.UTC(y, mo - 1, day, to24h(d.h.hour, d.h.ampm), d.h.minute, d.h.second);
    const { sender, body } = splitSender(d.h.rest, d.h.style);
    const fullBody = d.lines.length ? body + '\n' + d.lines.join('\n') : body;

    if (sender === null) {
      messages.push({ i: messages.length, ts, sender: null, text: fullBody, kind: 'system', edited: false });
      continue;
    }
    const c = classifyBody(fullBody);
    messages.push({ i: messages.length, ts, sender, text: c.text, kind: c.kind, edited: c.edited });
    counts.set(sender, (counts.get(sender) ?? 0) + 1);
  }

  if (invalidDates) warnings.push(`${invalidDates} line(s) looked like timestamps but had impossible dates and were kept as message text.`);

  const participants = [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  if (!participants.length) {
    return { ok: false, error: 'no-messages', detail: 'The file only contains WhatsApp system notices, no messages from people.' };
  }

  return {
    ok: true,
    messages,
    participants,
    isGroup: participants.length > 2,
    format: { style: drafts[0].h.style, dateOrder: order, dateConfidence: confidence, clock: has12h ? '12h' : '24h' },
    warnings,
  };
}

function splitSender(rest: string, style: HeaderStyle): { sender: string | null; body: string } {
  const idx = rest.indexOf(': ');
  const endsWithColon = idx === -1 && rest.endsWith(':');
  if (idx === -1 && !endsWithColon) return { sender: null, body: rest };

  const sender = (endsWithColon ? rest.slice(0, -1) : rest.slice(0, idx)).replace(/[\u200E\u200F]/g, '').trim();
  const body = endsWithColon ? '' : rest.slice(idx + 2);
  if (!sender || sender.length > 80) return { sender: null, body: rest };

  if (style === 'android' && ANDROID_SYSTEM_PREFIX.test(` ${sender} `) && isSystemText(rest)) {
    return { sender: null, body: rest };
  }
  // iOS writes system notices with the chat name as sender and an LRM before the text.
  if (style === 'ios' && body.startsWith('\u200E') && isSystemText(body)) {
    return { sender: null, body: body.replace(/^\u200E/, '') };
  }
  return { sender, body };
}

function reconstruct(d: Draft): string {
  const t = `${d.h.a}/${d.h.b}/${d.h.c}, ${d.h.hour}:${String(d.h.minute).padStart(2, '0')}${d.h.ampm ? ' ' + d.h.ampm : ''} - ${d.h.rest}`;
  return d.lines.length ? t + '\n' + d.lines.join('\n') : t;
}
