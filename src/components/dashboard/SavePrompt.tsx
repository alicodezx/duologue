import { useState } from 'react';
import { Check, HardDriveDownload } from 'lucide-react';
import { useApp, useIsSaved } from '@/state/AppState';

// Chats the person said "Not now" to, for this visit only.
const dismissed = new Set<string>();

/**
 * Asks once per chat whether to keep it on this device. Saving is never automatic: the chat is
 * stored only after the person says yes.
 */
export function SavePrompt() {
  const { state, actions } = useApp();
  const saved = useIsSaved();
  const [status, setStatus] = useState<'ask' | 'done' | 'failed'>('ask');
  const [, rerender] = useState(0);
  const id = state.currentId;

  if (!id || !state.analysis) return null;
  if (status === 'ask' && (saved || dismissed.has(id))) return null;
  if (status === 'done' && !saved) return null;

  return (
    <div className="wrap pt-4" role="region" aria-label="Save this chat">
      <div className="anim-rise flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] bg-paper-2 px-5 py-3 text-sm">
        {status === 'done' ? (
          <p className="flex items-center gap-2" role="status">
            <Check className="size-4" aria-hidden /> Saved on this device. It’s on the home page next time you visit.
          </p>
        ) : (
          <p className="flex items-start gap-2">
            <HardDriveDownload className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              <span className="font-semibold">Keep this chat on this device?</span> You can reopen it next time without the file. It stays in this
              browser only.
              {status === 'failed' && <span className="block text-danger">The browser didn’t allow saving. Its storage may be full or turned off.</span>}
            </span>
          </p>
        )}
        <div className="flex gap-2">
          {status === 'done' ? (
            <button type="button" className="btn btn-quiet min-h-[38px] px-4 text-sm" onClick={() => { dismissed.add(id); setStatus('ask'); }}>
              OK
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-quiet min-h-[38px] px-4 text-sm" onClick={() => { dismissed.add(id); rerender((n) => n + 1); }}>
                Not now
              </button>
              <button type="button" className="btn btn-primary min-h-[38px] px-4 text-sm" onClick={() => actions.saveCurrent().then((ok) => setStatus(ok ? 'done' : 'failed'))}>
                Save
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
