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
            <li key={s} className={`flex min-h-[36px] items-center gap-3 transition-colors ${i > reached ? 'text-ink-3' : 'text-ink'}`}>
              <span className="grid size-5 place-items-center" aria-hidden>
                {finished ? (
                  <Check className="size-4 text-cobalt-ink" />
                ) : active ? (
                  <span className="size-2 animate-pulse rounded-full bg-marigold" />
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
