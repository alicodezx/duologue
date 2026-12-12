/// <reference lib="webworker" />
import { analyse } from '@/features/analytics';
import { comparisonPeriod, periodMessages, type Period } from '@/features/analytics/periods';
import type { Pair } from '@/features/analytics/types';
import { matchHeader } from '@/features/parser/formats';
import { parseChat, type Message } from '@/features/parser/whatsappParser';
import { HOUR } from '@/utils/time';
import type { ChatMeta, FromWorker, ToWorker } from './protocol';

// Everything here runs off the main thread. The chat text never leaves this worker except as
// the parsed messages sent back to the page; nothing is logged or sent anywhere.

declare const self: DedicatedWorkerGlobalScope;

let all: Message[] = [];
let meta: ChatMeta | null = null;
let names: Pair<string> | null = null;
let pairMessages: Message[] = [];
let sessionGapMs = 6 * HOUR;
let range: Period | null = null;

const post = (msg: FromWorker) => self.postMessage(msg);

function run(sendMessages: boolean) {
  if (!meta || !names) return;
  // A period with too little in it falls back to all time rather than showing empty pages.
  const inRange = range ? periodMessages(pairMessages, names, range) : null;
  if (range && !inRange) range = null;
  const analysis = analyse(inRange ?? pairMessages, names, { sessionGapMs }, (stage) => post({ type: 'stage', stage }));
  let baseline = null;
  if (range) {
    const before = periodMessages(pairMessages, names, comparisonPeriod(range), 10);
    if (before) baseline = analyse(before, names, { sessionGapMs });
  }
  post({ type: 'result', analysis, meta, messages: sendMessages ? pairMessages : undefined, range, baseline });
}

function choose(pair: Pair<string>) {
  names = pair;
  pairMessages = all.filter((m) => m.kind !== 'system' && (m.sender === pair[0] || m.sender === pair[1]));
  run(true);
}

self.onmessage = (e: MessageEvent<ToWorker>) => {
  const msg = e.data;
  try {
    if (msg.type === 'load') {
      post({ type: 'stage', stage: 'messages' });
      const r = parseChat(msg.text, { dateOrder: msg.dateOrder });
      if (!r.ok) {
        let firstDate: [number, number, number] | undefined;
        if (r.error === 'ambiguous-dates') {
          const line = msg.text.split('\n').find((l) => matchHeader(l));
          const h = line ? matchHeader(line) : null;
          if (h) firstDate = [h.a, h.b, h.c];
        }
        post({ type: 'error', error: r.error, detail: r.detail, firstDate });
        return;
      }
      post({ type: 'stage', stage: 'people' });
      all = r.messages;
      meta = {
        participants: r.participants,
        isGroup: r.isGroup,
        format: r.format,
        warnings: r.warnings,
        systemMessages: r.messages.length - r.participants.reduce((n, p) => n + p.count, 0),
      };
      if (r.participants.length < 2) {
        post({ type: 'error', error: 'no-messages', detail: 'Only one person sent messages in this chat, so there is nothing to compare.' });
        return;
      }
      if (r.isGroup) post({ type: 'needs-pair', meta });
      else choose([r.participants[0].name, r.participants[1].name]);
    } else if (msg.type === 'choose') {
      choose(msg.names);
    } else if (msg.type === 'range') {
      range = msg.range;
      run(false);
    } else if (msg.type === 'regap') {
      sessionGapMs = msg.sessionGapMs;
      run(false);
    }
  } catch (err) {
    post({ type: 'error', error: 'internal', detail: err instanceof Error ? err.message : 'Unexpected error while analysing.' });
  }
};
