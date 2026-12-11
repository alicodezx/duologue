import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import type { Analysis, Pair } from '@/features/analytics/types';
import type { DateOrder } from '@/features/parser/dateDetection';
import type { Message } from '@/features/parser/whatsappParser';
import { clearChat, loadChat, saveChat, type SavedChat } from '@/features/persistence/storage';
import { HOUR } from '@/utils/time';
import type { ChatMeta, FromWorker, Stage, ToWorker } from '@/workers/protocol';

export type Phase = 'landing' | 'upload' | 'processing' | 'choose-pair' | 'choose-date' | 'dashboard';

export interface AppError {
  code: string;
  detail: string;
}

export interface State {
  phase: Phase;
  fileName: string | null;
  stages: Stage[];
  error: AppError | null;
  meta: ChatMeta | null;
  analysis: Analysis | null;
  messages: Message[];
  firstDate: [number, number, number] | null;
  recomputing: boolean;
  sessionGapMs: number;
  persisted: boolean;
  saved: SavedChat | null;
}

type Action =
  | { type: 'go'; phase: Phase }
  | { type: 'start'; fileName: string }
  | { type: 'regap'; ms: number }
  | { type: 'worker'; msg: FromWorker }
  | { type: 'fail'; error: AppError }
  | { type: 'persisted'; value: boolean }
  | { type: 'saved'; saved: SavedChat | null }
  | { type: 'reset' };

const initial: State = {
  phase: 'landing',
  fileName: null,
  stages: [],
  error: null,
  meta: null,
  analysis: null,
  messages: [],
  firstDate: null,
  recomputing: false,
  sessionGapMs: 6 * HOUR,
  persisted: false,
  saved: null,
};

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'go':
      return { ...s, phase: a.phase, error: a.phase === 'upload' ? null : s.error };
    case 'start':
      return { ...s, phase: 'processing', fileName: a.fileName, stages: ['read'], error: null, analysis: null, messages: [], recomputing: false };
    case 'regap':
      return { ...s, sessionGapMs: a.ms, recomputing: true };
    case 'fail':
      return { ...s, phase: 'upload', error: a.error, recomputing: false };
    case 'persisted':
      return { ...s, persisted: a.value };
    case 'saved':
      return { ...s, saved: a.saved };
    case 'reset':
      return { ...initial, sessionGapMs: s.sessionGapMs };
    case 'worker': {
      const m = a.msg;
      if (m.type === 'stage') return s.recomputing ? s : { ...s, stages: s.stages.includes(m.stage) ? s.stages : [...s.stages, m.stage] };
      if (m.type === 'error') {
        if (m.error === 'ambiguous-dates') return { ...s, phase: 'choose-date', firstDate: m.firstDate ?? null };
        return { ...s, phase: 'upload', error: { code: m.error, detail: m.detail }, recomputing: false };
      }
      if (m.type === 'needs-pair') return { ...s, phase: 'choose-pair', meta: m.meta };
      return {
        ...s,
        phase: 'dashboard',
        meta: m.meta,
        analysis: m.analysis,
        messages: m.messages ?? s.messages,
        recomputing: false,
      };
    }
  }
}

interface Actions {
  openFile: (file: File) => void;
  /** Loads the made-up sample chat (Maya and Sam) so people can look around before using their own. */
  openSample: () => void;
  reopenSaved: () => void;
  chooseDateOrder: (order: DateOrder) => void;
  choosePair: (names: Pair<string>) => void;
  setSessionGap: (ms: number) => void;
  setPersisted: (keep: boolean) => Promise<void>;
  clearAll: () => Promise<void>;
  go: (phase: Phase) => void;
}

const Ctx = createContext<{ state: State; actions: Actions } | null>(null);

/** Max accepted file size. Exports are plain text; 200 MB is several million messages. */
export const MAX_BYTES = 200 * 1024 * 1024;

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const worker = useRef<Worker | null>(null);
  // Raw text is kept only in memory (and in IndexedDB if the person opts in).
  const text = useRef<string>('');
  const dateOrder = useRef<DateOrder | undefined>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;

  const send = useCallback((msg: ToWorker) => {
    if (!worker.current) {
      worker.current = new Worker(new URL('../workers/analysis.worker.ts', import.meta.url), { type: 'module' });
      worker.current.onmessage = (e: MessageEvent<FromWorker>) => {
        dispatch({ type: 'worker', msg: e.data });
      };
      worker.current.onerror = () => dispatch({ type: 'fail', error: { code: 'internal', detail: 'The analysis stopped unexpectedly. Try the file again.' } });
    }
    worker.current.postMessage(msg);
  }, []);

  useEffect(() => {
    loadChat().then((saved) => {
      if (saved) {
        dispatch({ type: 'saved', saved });
        dispatch({ type: 'persisted', value: true });
      }
    });
    return () => worker.current?.terminate();
  }, []);

  // Keep the saved copy in step with the chosen pair and settings.
  useEffect(() => {
    if (!state.persisted || !state.analysis || !text.current) return;
    saveChat({
      text: text.current,
      fileName: state.fileName ?? 'chat.txt',
      names: state.analysis.names,
      dateOrder: dateOrder.current,
      sessionGapMs: state.sessionGapMs,
      savedAt: Date.now(),
    }).catch(() => undefined);
  }, [state.persisted, state.analysis, state.fileName, state.sessionGapMs]);

  const begin = useCallback(
    (content: string, fileName: string, order?: DateOrder, pair?: Pair<string> | null, gapMs = stateRef.current.sessionGapMs) => {
      text.current = content;
      dateOrder.current = order;
      // A fresh worker for every file: replies from a file that was still being read can never
      // arrive late and show under the new file's name.
      worker.current?.terminate();
      worker.current = null;
      dispatch({ type: 'start', fileName });
      send({ type: 'regap', sessionGapMs: gapMs });
      send({ type: 'load', text: content, dateOrder: order });
      if (pair) send({ type: 'choose', names: pair });
    },
    [send],
  );

  const actions = useMemo<Actions>(
    () => ({
      openFile(file) {
        if (!/\.txt$/i.test(file.name) && file.type !== 'text/plain') {
          dispatch({ type: 'fail', error: { code: 'type', detail: `“${file.name}” isn’t a .txt file. WhatsApp exports a chat as a .txt file (inside a .zip on iPhone: unzip it first).` } });
          return;
        }
        if (file.size === 0) {
          dispatch({ type: 'fail', error: { code: 'empty', detail: 'That file is empty.' } });
          return;
        }
        if (file.size > MAX_BYTES) {
          dispatch({ type: 'fail', error: { code: 'size', detail: 'That file is over 200 MB, which is larger than any chat export this app can analyse in a browser tab.' } });
          return;
        }
        file.text().then(
          (content) => begin(content, file.name),
          () => dispatch({ type: 'fail', error: { code: 'read', detail: 'The browser could not read that file. Try choosing it again.' } }),
        );
      },
      openSample() {
        // Loaded on demand, so the generator isn't in the first download.
        import('@/features/sample/sampleChat').then(({ buildSampleChat, SAMPLE_FILE, SAMPLE_NAMES }) =>
          begin(buildSampleChat(), SAMPLE_FILE, 'DMY', SAMPLE_NAMES),
        );
      },
      reopenSaved() {
        const s = stateRef.current.saved;
        if (!s) return;
        dispatch({ type: 'regap', ms: s.sessionGapMs });
        begin(s.text, s.fileName, s.dateOrder, s.names, s.sessionGapMs);
      },
      chooseDateOrder(order) {
        begin(text.current, stateRef.current.fileName ?? 'chat.txt', order);
      },
      choosePair(pair) {
        dispatch({ type: 'go', phase: 'processing' });
        send({ type: 'choose', names: pair });
      },
      setSessionGap(ms) {
        dispatch({ type: 'regap', ms });
        send({ type: 'regap', sessionGapMs: ms });
      },
      async setPersisted(keep) {
        dispatch({ type: 'persisted', value: keep });
        if (!keep) {
          await clearChat();
          dispatch({ type: 'saved', saved: null });
        }
      },
      async clearAll() {
        worker.current?.terminate();
        worker.current = null;
        text.current = '';
        await clearChat();
        dispatch({ type: 'reset' });
        window.scrollTo({ top: 0 });
      },
      go(phase) {
        dispatch({ type: 'go', phase });
        window.scrollTo({ top: 0 });
      },
    }),
    [begin, send],
  );

  return <Ctx.Provider value={{ state, actions }}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside provider');
  return v;
}
