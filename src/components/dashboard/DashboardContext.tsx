import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Analysis } from '@/features/analytics/types';
import type { ExploreQuery } from '@/features/explore/search';
import type { Message } from '@/features/parser/whatsappParser';

export interface ExploreRequest extends ExploreQuery {
  /** Human description of where the request came from, e.g. "Messages on 3 May 2025". */
  label?: string;
  /** Parser index to open in context once results show. */
  focus?: number;
}

interface Ctx {
  a: Analysis;
  messages: Message[];
  request: ExploreRequest | null;
  /** Sends the explorer a query and scrolls to it. */
  explore: (q: ExploreRequest) => void;
  /** Incremented on each request so the explorer can react to repeated identical requests. */
  requestId: number;
}

const DashCtx = createContext<Ctx | null>(null);

export function DashboardProvider({ a, messages, children }: { a: Analysis; messages: Message[]; children: ReactNode }) {
  const [request, setRequest] = useState<ExploreRequest | null>(null);
  const [requestId, setRequestId] = useState(0);
  const explore = useCallback((q: ExploreRequest) => {
    setRequest(q);
    setRequestId((n) => n + 1);
    requestAnimationFrame(() => document.getElementById('explore')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);
  const value = useMemo(() => ({ a, messages, request, explore, requestId }), [a, messages, request, explore, requestId]);
  return <DashCtx.Provider value={value}>{children}</DashCtx.Provider>;
}

export function useDash() {
  const v = useContext(DashCtx);
  if (!v) throw new Error('useDash outside DashboardProvider');
  return v;
}
