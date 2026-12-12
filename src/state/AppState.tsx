import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import type { Analysis, Pair } from '@/features/analytics/types';
import type { DateOrder } from '@/features/parser/dateDetection';
import type { Message } from '@/features/parser/whatsappParser';
import { chatId, deleteAllChats, deleteChat, getChatText, listChats, putChat, type SavedChatMeta } from '@/features/persistence/storage';
import { SAMPLE_FILE } from '@/features/sample/sampleMeta';
import type { Period } from '@/features/analytics/periods';
import { DAY, HOUR } from '@/utils/time';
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
  /** Chats saved on this device (opt-in), most recently opened first. */
  savedChats: SavedChatMeta[];
  /** Id of the open chat (a hash of its text); null for the sample, which is never saved. */
  currentId: string | null;
  /** The period the dashboard covers (null: all time). */
  range: Period | null;
  /** The same analysis for the period before `range`, for comparisons. */
  baseline: Analysis | null;
  /** Two saved chats being compared side by side, by id. */
  compare: [string, string] | null;
}

type Action =
  | { type: 'go'; phase: Phase }
  | { type: 'start'; fileName: string }
  | { type: 'regap'; ms: number }
  | { type: 'worker'; msg: FromWorker }
  | { type: 'fail'; error: AppError }
  | { type: 'savedChats'; list: SavedChatMeta[] }
  | { type: 'current'; id: string | null }
  | { type: 'range'; range: Period | null }
  | { type: 'compare'; ids: [string, string] | null }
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
  savedChats: [],
  currentId: null,
  range: null,
  baseline: null,
  compare: null,
};

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'go':
      return { ...s, phase: a.phase, error: a.phase === 'upload' ? null : s.error };
    case 'start':
      return { ...s, phase: 'processing', fileName: a.fileName, stages: ['read'], error: null, analysis: null, messages: [], recomputing: false, range: null, baseline: null, compare: null };
    case 'regap':
      return { ...s, sessionGapMs: a.ms, recomputing: true };
    case 'fail':
      return { ...s, phase: 'upload', error: a.error, recomputing: false };
    case 'savedChats':
      return { ...s, savedChats: a.list };
    case 'current':
      return { ...s, currentId: a.id };
    case 'range':
      return { ...s, range: a.range, recomputing: true };
    case 'compare':
      return { ...s, compare: a.ids };
    case 'reset':
      return { ...initial, sessionGapMs: s.sessionGapMs, savedChats: s.savedChats };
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
        range: m.range,
        baseline: m.baseline,
      };
    }
  }
}

interface Actions {
  openFile: (file: File) => void;
  /** Loads the made-up sample chat (Maya and Sam) so people can look around before using their own. */
  openSample: () => void;
  /** Opens a chat saved on this device. */
  openSaved: (id: string) => Promise<void>;
  /** Saves the open chat on this device. Resolves false if the browser refused (storage full or blocked). */
  saveCurrent: () => Promise<boolean>;
  /** Removes the open chat's saved copy. */
  unsaveCurrent: () => Promise<void>;
  deleteSaved: (id: string) => Promise<void>;
  deleteAllSaved: () => Promise<void>;
  /** Shows two saved chats side by side. */
  openCompare: (ids: [string, string]) => void;
  closeCompare: () => void;
  chooseDateOrder: (order: DateOrder) => void;
  choosePair: (names: Pair<string>) => void;
  setSessionGap: (ms: number) => void;
  /** Limits every page to a period, or back to all time with null. */
  setRange: (range: Period | null) => void;
  /** Closes the open chat. Saved copies stay; they are deleted from the saved-chats list. */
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
  const loadToken = useRef(0);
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

  const refreshSaved = useCallback(() => listChats().then((list) => dispatch({ type: 'savedChats', list })), []);

  useEffect(() => {
    refreshSaved();
    return () => worker.current?.terminate();
  }, [refreshSaved]);

  // Keep a saved chat's summary in step with the chosen pair, settings and figures.
  useEffect(() => {
    const { currentId, analysis, savedChats } = state;
    const saved = savedChats.find((c) => c.id === currentId);
    if (!saved || !analysis || state.range) return;
    const next = { ...saved, ...summary(analysis), sessionGapMs: state.sessionGapMs, dateOrder: dateOrder.current, openedAt: Date.now() };
    putChat(next).then(refreshSaved, () => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.analysis, state.currentId]);

  const begin = useCallback(
    (content: string, fileName: string, order?: DateOrder, pair?: Pair<string> | null, gapMs = stateRef.current.sessionGapMs) => {
      text.current = content;
      dateOrder.current = order;
      // A fresh worker for every file: replies from a file that was still being read can never
      // arrive late and show under the new file's name.
      worker.current?.terminate();
      worker.current = null;
      dispatch({ type: 'start', fileName });
      // The id identifies this export among saved chats. The sample is never saved, so it has none.
      const token = ++loadToken.current;
      dispatch({ type: 'current', id: null });
      if (fileName !== SAMPLE_FILE) {
        chatId(content).then(
          (id) => token === loadToken.current && dispatch({ type: 'current', id }),
          () => undefined,
        );
      }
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
      async openSaved(id) {
        const meta = stateRef.current.savedChats.find((c) => c.id === id);
        const content = meta && (await getChatText(id));
        if (!meta || !content) {
          dispatch({ type: 'fail', error: { code: 'saved', detail: 'That saved chat could not be read from this browser’s storage. It may have been cleared.' } });
          await deleteChat(id);
          refreshSaved();
          return;
        }
        dispatch({ type: 'regap', ms: meta.sessionGapMs });
        begin(content, meta.fileName, meta.dateOrder, meta.names, meta.sessionGapMs);
      },
      async saveCurrent() {
        const { currentId, analysis, fileName, sessionGapMs, range, messages } = stateRef.current;
        if (!currentId || !analysis || !text.current) return false;
        const now = Date.now();
        try {
          await putChat(
            { id: currentId, fileName: fileName ?? 'chat.txt', names: analysis.names, dateOrder: dateOrder.current, sessionGapMs, savedAt: now, openedAt: now, ...(range ? summaryOfMessages(messages) : summary(analysis)) },
            text.current,
          );
          await refreshSaved();
          return true;
        } catch {
          return false;
        }
      },
      async unsaveCurrent() {
        const id = stateRef.current.currentId;
        if (id) await deleteChat(id);
        await refreshSaved();
      },
      async deleteSaved(id) {
        await deleteChat(id);
        await refreshSaved();
      },
      openCompare(ids) {
        dispatch({ type: 'compare', ids });
        window.scrollTo({ top: 0 });
      },
      closeCompare() {
        dispatch({ type: 'compare', ids: null });
        window.scrollTo({ top: 0 });
      },
      async deleteAllSaved() {
        await deleteAllChats();
        await refreshSaved();
      },
      chooseDateOrder(order) {
        begin(text.current, stateRef.current.fileName ?? 'chat.txt', order);
      },
      choosePair(pair) {
        dispatch({ type: 'go', phase: 'processing' });
        send({ type: 'choose', names: pair });
      },
      setRange(range) {
        dispatch({ type: 'range', range });
        send({ type: 'range', range });
      },
      setSessionGap(ms) {
        dispatch({ type: 'regap', ms });
        send({ type: 'regap', sessionGapMs: ms });
      },
      async clearAll() {
        worker.current?.terminate();
        worker.current = null;
        text.current = '';
        loadToken.current++;
        dispatch({ type: 'reset' });
        window.scrollTo({ top: 0 });
      },
      go(phase) {
        dispatch({ type: 'go', phase });
        window.scrollTo({ top: 0 });
      },
    }),
    [begin, send, refreshSaved],
  );

  return <Ctx.Provider value={{ state, actions }}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside provider');
  return v;
}

/** Figures shown in the saved-chats list, so it can be drawn without reading any messages. */
function summary(a: Analysis): Pick<SavedChatMeta, 'messages' | 'from' | 'to'> {
  const days = a.rhythm.daily;
  return { messages: a.overview.totalMessages, from: (days[0]?.day ?? 0) * DAY, to: (days[days.length - 1]?.day ?? 0) * DAY };
}

/** The same figures from the full message list, used while the dashboard shows only a period. */
function summaryOfMessages(messages: Message[]): Pick<SavedChatMeta, 'messages' | 'from' | 'to'> {
  const day = (ts: number) => Math.floor(ts / DAY) * DAY;
  return { messages: messages.length, from: day(messages[0]?.ts ?? 0), to: day(messages[messages.length - 1]?.ts ?? 0) };
}

/** Whether the open chat is saved on this device. */
export function useIsSaved(): boolean {
  const { state } = useApp();
  return state.currentId !== null && state.savedChats.some((c) => c.id === state.currentId);
}
