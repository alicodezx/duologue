// Optional, opt-in persistence. Chats are stored only in this browser's IndexedDB, and only after
// the person chooses to save them. Each can be deleted on its own, or all at once.
//
// Two stores: 'chats' holds a small summary per chat (enough to list them without reading any
// messages), 'texts' holds each chat's export text. Both are keyed by the chat's id, a SHA-256 of
// its text, so opening the same export again updates one entry instead of saving a copy.

import type { Pair } from '../analytics/types';
import type { DateOrder } from '../parser/dateDetection';

const DB = 'duologue';
const VERSION = 2;
const CHATS = 'chats';
const TEXTS = 'texts';
const LEGACY = 'chat'; // version 1: one chat under the key 'current'

export interface SavedChatMeta {
  id: string;
  fileName: string;
  names: Pair<string> | null;
  dateOrder?: DateOrder;
  sessionGapMs: number;
  /** Messages between the pair. */
  messages: number;
  /** First and last message day, as timestamps. */
  from: number;
  to: number;
  savedAt: number;
  /** When it was last opened, for ordering the list. */
  openedAt: number;
}

interface LegacyChat {
  text: string;
  fileName: string;
  names: Pair<string> | null;
  dateOrder?: DateOrder;
  sessionGapMs: number;
  savedAt: number;
}

/** Stable id for an export's text. */
export async function chatId(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      if (!db.objectStoreNames.contains(CHATS)) db.createObjectStore(CHATS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(TEXTS)) db.createObjectStore(TEXTS);
      // Move a chat kept by version 1 into the new stores.
      if (e.oldVersion === 1 && db.objectStoreNames.contains(LEGACY)) {
        const t = req.transaction!;
        const get = t.objectStore(LEGACY).get('current');
        get.onsuccess = () => {
          const old = get.result as LegacyChat | undefined;
          if (old) pendingMigration = old;
          db.deleteObjectStore(LEGACY);
        };
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('storage blocked'));
  });
}

let pendingMigration: LegacyChat | null = null;

function run<T>(stores: string[], mode: IDBTransactionMode, fn: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  return open().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const t = db.transaction(stores, mode);
        const req = fn(t);
        t.oncomplete = () => {
          db.close();
          resolve(req ? req.result : undefined);
        };
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error ?? new Error('storage aborted'));
      }),
  );
}

// Listing also finishes a version-1 migration, so calls run one at a time: an overlapping call
// could otherwise read the list before the migrated chat is written, and finish last.
let queue: Promise<unknown> = Promise.resolve();

/** Saved chats, most recently opened first. Empty if storage is unavailable. */
export function listChats(): Promise<SavedChatMeta[]> {
  const next = queue.then(readList, readList);
  queue = next;
  return next;
}

async function readList(): Promise<SavedChatMeta[]> {
  try {
    const all = (await run<SavedChatMeta[]>([CHATS], 'readonly', (t) => t.objectStore(CHATS).getAll())) ?? [];
    if (pendingMigration) {
      const old = pendingMigration;
      pendingMigration = null;
      const meta = await migrate(old);
      if (meta) all.push(meta);
    }
    return all.sort((a, b) => b.openedAt - a.openedAt);
  } catch {
    return [];
  }
}

async function migrate(old: LegacyChat): Promise<SavedChatMeta | null> {
  try {
    const id = await chatId(old.text);
    const meta: SavedChatMeta = {
      id, fileName: old.fileName, names: old.names, dateOrder: old.dateOrder, sessionGapMs: old.sessionGapMs,
      messages: 0, from: 0, to: 0, savedAt: old.savedAt, openedAt: old.savedAt,
    };
    await putChat(meta, old.text);
    return meta;
  } catch {
    return null;
  }
}

/** Saves or updates a chat. Pass the text when saving it for the first time. */
export function putChat(meta: SavedChatMeta, text?: string): Promise<void> {
  return run([CHATS, TEXTS], 'readwrite', (t) => {
    t.objectStore(CHATS).put(meta);
    if (text !== undefined) t.objectStore(TEXTS).put(text, meta.id);
  }).then(() => undefined);
}

export async function getChatText(id: string): Promise<string | undefined> {
  try {
    return await run<string>([TEXTS], 'readonly', (t) => t.objectStore(TEXTS).get(id));
  } catch {
    return undefined;
  }
}

export function deleteChat(id: string): Promise<void> {
  return run([CHATS, TEXTS], 'readwrite', (t) => {
    t.objectStore(CHATS).delete(id);
    t.objectStore(TEXTS).delete(id);
  })
    .then(() => undefined)
    .catch(() => undefined);
}

export function deleteAllChats(): Promise<void> {
  return run([CHATS, TEXTS], 'readwrite', (t) => {
    t.objectStore(CHATS).clear();
    t.objectStore(TEXTS).clear();
  })
    .then(() => undefined)
    .catch(() => undefined);
}
