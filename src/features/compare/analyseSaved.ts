import type { Analysis } from '../analytics/types';
import type { SavedChatMeta } from '../persistence/storage';
import type { FromWorker, ToWorker } from '@/workers/protocol';

/**
 * Analyses a saved chat in its own short-lived worker, leaving the main analysis untouched.
 * Resolves with the analysis for the saved pair of people; nothing leaves the browser.
 */
export function analyseSaved(meta: SavedChatMeta, text: string): Promise<Analysis> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../../workers/analysis.worker.ts', import.meta.url), { type: 'module' });
    const done = (fn: () => void) => {
      worker.terminate();
      fn();
    };
    const same = (a: Analysis) => !meta.names || (a.names[0] === meta.names[0] && a.names[1] === meta.names[1]);
    worker.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data;
      if (m.type === 'result' && same(m.analysis)) done(() => resolve(m.analysis));
      else if (m.type === 'error') done(() => reject(new Error(m.detail)));
    };
    worker.onerror = () => done(() => reject(new Error('The analysis stopped unexpectedly.')));
    const send = (msg: ToWorker) => worker.postMessage(msg);
    send({ type: 'regap', sessionGapMs: meta.sessionGapMs });
    send({ type: 'load', text, dateOrder: meta.dateOrder });
    // Group chats wait for a pair; one-to-one chats pick it themselves and this simply re-confirms it.
    if (meta.names) send({ type: 'choose', names: meta.names });
  });
}
