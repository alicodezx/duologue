import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Analysis } from '@/features/analytics/types';
import type { ExploreQuery } from '@/features/explore/search';
import type { Message } from '@/features/parser/whatsappParser';
import { goChapter } from './chapters';
import type { Period } from '@/features/analytics/periods';

export interface ExploreRequest extends ExploreQuery {
  /** Human description of where the request came from, e.g. "Messages on 3 May 2025". */
  label?: string;
  /** Parser index to open in context once results show. */
  focus?: number;
}

interface Ctx {
  a: Analysis;
  /** The same analysis for the period before the chosen one; null for all time or when that period is empty. */
  baseline: Analysis | null;
  /** The period on screen (null: all time). */
  range: Period | null;
  messages: Message[];
  request: ExploreRequest | null;
  /** Sends the explorer a query and opens its page. */
  explore: (q: ExploreRequest) => void;
  /** Incremented on each request so the explorer can react to repeated identical requests. */
  requestId: number;
  /** Whether the full-screen story is open. */
  storyOpen: boolean;
  setStoryOpen: (open: boolean) => void;
}

const DashCtx = createContext<Ctx | null>(null);

export function DashboardProvider({ a, baseline = null, range = null, messages, children }: { a: Analysis; baseline?: Analysis | null; range?: Period | null; messages: Message[]; children: ReactNode }) {
  const [request, setRequest] = useState<ExploreRequest | null>(null);
  const [requestId, setRequestId] = useState(0);
  const [storyOpen, setStoryOpen] = useState(false);
  const explore = useCallback((q: ExploreRequest) => {
    setRequest(q);
    setRequestId((n) => n + 1);
    goChapter('explore');
  }, []);
  const value = useMemo(
    () => ({ a, baseline, range, messages, request, explore, requestId, storyOpen, setStoryOpen }),
    [a, baseline, range, messages, request, explore, requestId, storyOpen],
  );
  return <DashCtx.Provider value={value}>{children}</DashCtx.Provider>;
}

export function useDash() {
  const v = useContext(DashCtx);
  if (!v) throw new Error('useDash outside DashboardProvider');
  return v;
}
