import { Check } from 'lucide-react';
import type { Stage } from '@/workers/protocol';

const ORDER: [Stage, string][] = [
  ['read', 'Reading your file'],
  ['messages', 'Finding where each message starts'],
  ['people', 'Identifying who’s talking'],
  ['patterns', 'Mapping when you talk'],
  ['replies', 'Timing every reply'],
  ['words', 'Counting words and emoji'],
  ['story', 'Picking out records and moments'],
];

/** Progress driven by real stages reported from the worker; no artificial delays. */
export function ProcessingSteps({ done, fileName }: { done: Stage[]; fileName: string | null }) {
  const current = ORDER.findIndex(([s]) => !done.includes(s));
  const reached = done.length ? Math.max(...done.map((s) => ORDER.findIndex(([o]) => o === s))) : -1;
  return (
    <div role="status" aria-live="polite">
      <p className="text-sm text-ink-2">{fileName}</p>
      <h2 className="mt-1 text-[clamp(1.8rem,3.5vw,2.6rem)] leading-tight">Reading between the lines…</h2>
      <ol className="mt-8 space-y-1">
        {ORDER.map(([s, label], i) => {
          const finished = i < reached || (i === reached && i < current);
          const active = i === reached;
          return (
            <li key={s} className={`flex min-h-[40px] items-center gap-3 transition-colors duration-500 ${i > reached ? 'text-ink-3' : 'text-ink'}`}>
              <span className="grid w-9 shrink-0 place-items-center" aria-hidden>
                {finished ? (
                  <Check className="anim-pop size-4 text-one-ink" />
                ) : active ? (
                  <span className="bubble-two typing flex items-center gap-[3px] px-2 py-1.5">
                    <span className="size-[5px] rounded-full bg-ink" />
                    <span className="size-[5px] rounded-full bg-ink" />
                    <span className="size-[5px] rounded-full bg-ink" />
                  </span>
                ) : (
                  <span className="size-1.5 rounded-full bg-rule-strong" />
                )}
              </span>
              <span className={active ? 'font-semibold' : ''}>{label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
