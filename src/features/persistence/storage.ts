// Optional, opt-in persistence. The chat is stored only in this browser's IndexedDB and only
// after the person ticks "Keep on this device"; clearChat() removes every trace.

import type { Pair } from '../analytics/types';
import type { DateOrder } from '../parser/dateDetection';

const DB = 'duologue';
const STORE = 'chat';
const KEY = 'current';

export interface SavedChat {
  text: string;
  fileName: string;
  names: Pair<string> | null;
  dateOrder?: DateOrder;
  sessionGapMs: number;
  savedAt: number;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    t.onerror = () => reject(t.error);
  });
}

export const saveChat = (c: SavedChat) => tx('readwrite', (s) => s.put(c, KEY)).then(() => undefined);
export const loadChat = () => tx<SavedChat | undefined>('readonly', (s) => s.get(KEY)).catch(() => undefined);
export const clearChat = () => tx('readwrite', (s) => s.delete(KEY)).then(() => undefined).catch(() => undefined);
