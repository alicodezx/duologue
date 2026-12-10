import { useState } from 'react';
import type { Pair } from '@/features/analytics/types';
import type { Participant } from '@/features/parser/whatsappParser';
import { fmtInt } from '@/utils/format';

/** Group chats: choose the two people whose conversation to analyse. */
export function PairPicker({ participants, onChoose }: { participants: Participant[]; onChoose: (p: Pair<string>) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (name: string) =>
    setPicked((p) => (p.includes(name) ? p.filter((x) => x !== name) : p.length < 2 ? [...p, name] : [p[1], name]));
  const max = participants[0]?.count ?? 1;

  return (
    <div>
      <h2 className="text-[clamp(1.8rem,3.5vw,2.6rem)] leading-tight">This is a group chat</h2>
      <p className="prose-measure mt-3 text-ink-2">
        {participants.length} people wrote in it. Duologue compares two people, so choose a pair. Only their messages are analysed, and a
        reply is counted when one of them answers the other.
      </p>
      <fieldset className="mt-8">
        <legend className="mb-3 text-sm font-semibold">Choose two ({picked.length}/2)</legend>
        <ul className="max-h-[22rem] divide-y divide-rule overflow-y-auto rounded-[var(--radius-panel)] bg-raised px-4">
          {participants.map((p) => {
            const on = picked.includes(p.name);
            const order = picked.indexOf(p.name);
            return (
              <li key={p.name}>
                <label className={`flex min-h-[48px] cursor-pointer items-center gap-3 px-1 py-2 ${on ? 'bg-paper-2' : ''}`}>
                  <input type="checkbox" className="size-4 accent-[var(--color-ink)]" checked={on} onChange={() => toggle(p.name)} />
                  <span className={`size-2.5 rounded-full ${order === 0 ? 'bg-one' : order === 1 ? 'bg-two' : 'bg-rule'}`} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <span className="hidden h-1.5 w-24 rounded-full bg-paper-2 sm:block" aria-hidden>
                    <span className="block h-full rounded-full bg-ink-3" style={{ width: `${(p.count / max) * 100}%` }} />
                  </span>
                  <span className="num w-20 text-right text-sm text-ink-2">{fmtInt(p.count)}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <button
        type="button"
        className="btn btn-primary mt-6 disabled:cursor-not-allowed disabled:opacity-40"
        disabled={picked.length !== 2}
        onClick={() => onChoose([picked[0], picked[1]])}
      >
        Compare these two
      </button>
    </div>
  );
}
