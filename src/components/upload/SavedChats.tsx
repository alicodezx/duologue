import { useState } from 'react';
import { ArrowRight, Check, Trash2 } from 'lucide-react';
import { useApp } from '@/state/AppState';
import { fmtDate, plural } from '@/utils/format';

const month = (ts: number) => fmtDate(ts).split(' ').slice(1).join(' ');

/**
 * Chats saved on this device, newest first. Each opens in one tap; deleting asks once, inline,
 * because it cannot be undone.
 */
export function SavedChats({ className = '' }: { className?: string }) {
  const { state, actions } = useApp();
  const [confirm, setConfirm] = useState<string | null>(null);
  // Compare mode: tap two chats, then Compare.
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 2 ? [...p, id] : [p[1], id]));
  const list = state.savedChats;
  if (!list.length) return null;

  return (
    <section aria-labelledby="saved-chats" className={className}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="saved-chats" className="font-sans text-base font-semibold">
          Saved on this device
        </h2>
        {picking ? (
          <span className="flex items-center gap-2 text-sm">
            <span className="text-ink-2" aria-live="polite">Pick two ({picked.length} of 2)</span>
            <button type="button" className="link min-h-[32px] font-semibold" disabled={picked.length !== 2}
              onClick={() => actions.openCompare([picked[0], picked[1]])}>
              Compare
            </button>
            <button type="button" className="link min-h-[32px] text-ink-2" onClick={() => { setPicking(false); setPicked([]); }}>
              Cancel
            </button>
          </span>
        ) : list.length > 1 &&
          (confirm === '*' ? (
            <span className="flex items-center gap-2 text-sm">
              Delete all {list.length}?
              <button type="button" className="link min-h-[32px] font-semibold text-danger" onClick={() => actions.deleteAllSaved().then(() => setConfirm(null))}>
                Delete
              </button>
              <button type="button" className="link min-h-[32px] text-ink-2" onClick={() => setConfirm(null)}>
                Keep
              </button>
            </span>
          ) : (
            <span className="flex items-center gap-4">
              <button type="button" className="link min-h-[32px] text-sm font-semibold" onClick={() => { setPicking(true); setConfirm(null); }}>
                Compare two
              </button>
              <button type="button" className="link min-h-[32px] text-sm text-ink-2" onClick={() => setConfirm('*')}>
                Delete all
              </button>
            </span>
          ))}
      </div>
      <ul className="panel mt-3 divide-y divide-rule">
        {list.map((c) => {
          const title = c.names ? `${c.names[0]} & ${c.names[1]}` : c.fileName;
          const range = c.from && c.to ? (month(c.from) === month(c.to) ? month(c.from) : `${month(c.from)} to ${month(c.to)}`) : null;
          return (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => (picking ? toggle(c.id) : actions.openSaved(c.id))}
                aria-pressed={picking ? picked.includes(c.id) : undefined}
                className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                aria-label={picking ? `Choose ${title} to compare` : `Open ${title}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold group-hover:underline">{title}</span>
                  <span className="num block text-sm text-ink-2">
                    {[c.messages ? plural(c.messages, 'message') : null, range, `saved ${fmtDate(c.savedAt)}`].filter(Boolean).join(', ')}
                  </span>
                </span>
                {picking ? (
                  <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors ${picked.includes(c.id) ? 'border-ink bg-ink text-paper' : 'border-rule-strong'}`}>
                    {picked.includes(c.id) && <Check className="size-3.5" />}
                  </span>
                ) : (
                  <ArrowRight aria-hidden className="size-4 shrink-0 text-ink-2 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-ink" />
                )}
              </button>
              {picking ? null : confirm === c.id ? (
                <span className="flex shrink-0 items-center gap-2 text-sm">
                  <button type="button" className="link min-h-[32px] font-semibold text-danger" onClick={() => actions.deleteSaved(c.id).then(() => setConfirm(null))}>
                    Delete
                  </button>
                  <button type="button" className="link min-h-[32px] text-ink-2" onClick={() => setConfirm(null)}>
                    Keep
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirm(c.id)}
                  className="grid size-10 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-paper-2 hover:text-ink"
                  aria-label={`Delete ${title} from this device`}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-ink-2">Stored in this browser only. Nobody else can see them, and clearing your browser data removes them.</p>
    </section>
  );
}
