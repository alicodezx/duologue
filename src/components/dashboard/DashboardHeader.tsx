import { useEffect, useRef, useState } from 'react';
import { Loader2, Play } from 'lucide-react';
import { useDash } from './DashboardContext';
import { Wordmark } from '@/components/layout/Wordmark';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Swatch } from '@/components/shared/Person';
import { useApp } from '@/state/AppState';
import { HOUR } from '@/utils/time';

export const GAP_OPTIONS = [1, 3, 6, 12].map((h) => h * HOUR);

export function DashboardHeader() {
  const { state, actions } = useApp();
  const a = state.analysis!;
  const { setStoryOpen } = useDash();
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  return (
    <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur-md">
      <div className="wrap flex min-h-16 items-center gap-2 sm:gap-4">
        <button type="button" onClick={() => actions.go('landing')} aria-label="Duologue home" className="shrink-0">
          <Wordmark />
        </button>
        <p className="hidden min-w-0 items-center gap-2 truncate text-sm md:flex">
          <Swatch who={0} />
          <span className="truncate font-semibold">{a.names[0]}</span>
          <span className="text-ink-3">&amp;</span>
          <Swatch who={1} />
          <span className="truncate font-semibold">{a.names[1]}</span>
        </p>
        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <label className="flex items-center gap-2 text-sm text-ink-2" title="How long a silence must last before the next message counts as a new conversation">
            <span className="sr-only sm:not-sr-only">Conversation gap</span>
            <select
              className="field min-h-[38px] rounded-full py-0 pr-7 pl-3 text-sm font-medium sm:pl-4"
              value={state.sessionGapMs}
              onChange={(e) => actions.setSessionGap(Number(e.target.value))}
            >
              {GAP_OPTIONS.map((ms) => (
                <option key={ms} value={ms}>
                  {ms / HOUR} h
                </option>
              ))}
            </select>
          </label>
          {state.recomputing && <Loader2 className="size-4 animate-spin text-ink-2" aria-label="Recalculating" />}
          <button
            type="button"
            className="btn btn-quiet hidden min-h-[40px] px-3 text-sm sm:inline-flex sm:px-4"
            onClick={() => setStoryOpen(true)}
          >
            <Play className="size-3.5 fill-current" aria-hidden /> Story
          </button>
          <ThemeToggle />
          {confirming ? (
            <div className="flex items-center gap-1" role="group" aria-label="Confirm clearing">
              <button ref={confirmRef} type="button" className="btn min-h-[40px] bg-danger px-4 text-sm text-white" onClick={() => actions.clearAll()}>
                Clear chat
              </button>
              <button type="button" className="btn min-h-[40px] px-3 text-sm text-ink-2" onClick={() => setConfirming(false)}>
                Keep
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-quiet min-h-[40px] px-3 text-sm sm:px-4" onClick={() => setConfirming(true)}>
              Clear
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
