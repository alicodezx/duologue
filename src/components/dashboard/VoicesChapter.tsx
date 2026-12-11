import { useMemo, type CSSProperties } from 'react';
import { Block, Chapter, Method } from '@/components/shared/Chapter';
import { MirrorRows } from '@/components/shared/MirrorRows';
import { personaFor } from '@/features/analytics/persona';
import type { Ranked, Who } from '@/features/analytics/types';
import { fmtDec, fmtInt, fmtPct } from '@/utils/format';
import { useDash } from './DashboardContext';

export function VoicesChapter() {
  const { a, explore } = useDash();
  const names = a.names;
  const personas = useMemo(() => [personaFor(a, 0), personaFor(a, 1)] as const, [a]);
  const V = a.voices.people;
  const P = a.people;
  const rate = (n: number, w: Who) => (P[w].textMessages ? n / P[w].textMessages : 0);
  const search = (text: string) => explore({ text, label: `Messages with “${text}”` });

  const metrics: { key: string; label: string; values: [number, number]; display: [string, string] }[] = [
    { key: 'words', label: 'Words per message', values: [P[0].avgWords, P[1].avgWords], display: [fmtDec(P[0].avgWords), fmtDec(P[1].avgWords)] },
    { key: 'q', label: 'Asks questions', values: [rate(V[0].questions, 0), rate(V[1].questions, 1)], display: [fmtPct(rate(V[0].questions, 0)), fmtPct(rate(V[1].questions, 1))] },
    { key: 'ex', label: 'Uses “!”', values: [rate(V[0].exclaims, 0), rate(V[1].exclaims, 1)], display: [fmtPct(rate(V[0].exclaims, 0)), fmtPct(rate(V[1].exclaims, 1))] },
    { key: 'laugh', label: 'Laughs in text', values: [rate(V[0].laughs, 0), rate(V[1].laughs, 1)], display: [fmtPct(rate(V[0].laughs, 0)), fmtPct(rate(V[1].laughs, 1))] },
    { key: 'caps', label: 'ALL CAPS', values: [rate(V[0].caps, 0), rate(V[1].caps, 1)], display: [fmtPct(rate(V[0].caps, 0)), fmtPct(rate(V[1].caps, 1))] },
    { key: 'aff', label: 'Affectionate words', values: [V[0].affection, V[1].affection], display: [fmtInt(V[0].affection), fmtInt(V[1].affection)] },
    { key: 'vocab', label: 'Different words', values: [V[0].uniqueWords, V[1].uniqueWords], display: [fmtInt(V[0].uniqueWords), fmtInt(V[1].uniqueWords)] },
    { key: 'links', label: 'Links shared', values: [P[0].links, P[1].links], display: [fmtInt(P[0].links), fmtInt(P[1].links)] },
    { key: 'media', label: 'Media sent', values: [P[0].media, P[1].media], display: [fmtInt(P[0].media), fmtInt(P[1].media)] },
    { key: 'del', label: 'Deleted', values: [P[0].deleted, P[1].deleted], display: [fmtInt(P[0].deleted), fmtInt(P[1].deleted)] },
    { key: 'edit', label: 'Edited', values: [P[0].edited, P[1].edited], display: [fmtInt(P[0].edited), fmtInt(P[1].edited)] },
  ];

  return (
    <Chapter
      id="voices"
      index={4}
      title="How you each sound"
      lede="Light-hearted portraits built only from counts: how long, how often, which words. They describe habits, not feelings."
    >
      <div className="grid gap-3 md:grid-cols-2">
        {([0, 1] as const).map((w) => (
          <article key={w} className={`${w ? 'bubble-two md:text-right' : 'bubble-one'} anim-pop p-6 md:p-8`} style={{ '--pd': `${w * 160}ms` } as CSSProperties}>
            <p className="text-[0.95rem] font-semibold">{names[w]}</p>
            <h3 className="mt-2 text-[clamp(1.7rem,3vw,2.3rem)] leading-tight">{personas[w].title}</h3>
            <ul className={`mt-5 space-y-3 text-[0.98rem] ${w ? 'md:ml-auto' : ''} max-w-[28rem]`}>
              {personas[w].lines.map((l) => (
                <li key={l.id}>{l.text}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <Block className="mt-12" title="Side by side" note="Rates are shares of each person’s own text messages.">
        <MirrorRows caption="Writing habits compared" rows={metrics} scale="row" labelWidth="9.5rem" />
      </Block>

      <div className="mt-12 grid gap-12 md:grid-cols-2">
        {([0, 1] as const).map((w) => (
          <Block key={w} title={`${names[w]}’s words`} note="Most used, leaving out filler words. Click one to find it.">
            <WordBars words={V[w].topWords.slice(0, 12)} who={w} onPick={search} />
          </Block>
        ))}
      </div>

      {a.voices.topPhrases.length > 0 && (
        <Block className="mt-12" title="Phrases you keep coming back to" note="Two- and three-word phrases used at least three times.">
          <ul className="flex flex-wrap gap-2">
            {a.voices.topPhrases.slice(0, 16).map(([p, n]) => (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => search(p)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-transparent bg-raised px-3.5 text-sm hover:border-ink"
                >
                  {p} <span className="num text-xs text-ink-2">{fmtInt(n)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Block>
      )}

      <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        <Small title="How you laugh" lists={[V[0].laughForms, V[1].laughForms]} onPick={search} />
        <Small title="How you say hello" lists={[V[0].greetings, V[1].greetings]} onPick={search} />
        <Small title="How you sign off" lists={[V[0].signoffs, V[1].signoffs]} onPick={search} />
        <Small title="Words of affection" lists={[V[0].affectionForms, V[1].affectionForms]} onPick={search} />
      </div>

      <Method>
        <p>Words are counted in text messages only; links are removed first. Filler words in English, romanised Urdu/Hindi and a few other languages are left out of the top-word lists.</p>
        <p>Greetings are counted at the start of a conversation and sign-offs at its end, and only when the message is short.</p>
        <p>Laughter counts haha, hehe, lol, lmao, rofl, xd and similar spellings. A single “ha” is skipped because in several languages it means “yes”.</p>
        <p>Portrait lines appear only when one person’s figure is at least 25% higher than the other’s and above a minimum, so small differences don’t become personality.</p>
      </Method>
    </Chapter>
  );
}

function WordBars({ words, who, onPick }: { words: Ranked; who: Who; onPick: (w: string) => void }) {
  const max = words[0]?.[1] ?? 1;
  if (!words.length) return <p className="text-sm text-ink-2">Not enough text to rank words.</p>;
  return (
    <ol className="space-y-1">
      {words.map(([word, n]) => (
        <li key={word}>
          <button type="button" onClick={() => onPick(word)} className="group grid min-h-[34px] w-full grid-cols-[7.5rem_1fr_auto] items-center gap-3 text-left text-sm">
            <span className="truncate group-hover:underline">{word}</span>
            <span className="h-2 rounded-full bg-paper-2">
              <span className={`bar-grow block h-full rounded-full ${who ? 'bg-two' : 'bg-one'}`} style={{ width: `${(n / max) * 100}%` }} />
            </span>
            <span className="num w-12 text-right text-ink-2">{fmtInt(n)}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function Small({ title, lists, onPick }: { title: string; lists: [Ranked, Ranked]; onPick: (w: string) => void }) {
  const { a } = useDash();
  return (
    <div>
      <h3 className="font-sans text-[0.95rem] font-semibold">{title}</h3>
      <div className="mt-3 space-y-4">
        {([0, 1] as const).map((w) => (
          <div key={w}>
            <p className={`text-xs font-semibold ${w ? 'text-b' : 'text-a'}`}>{a.names[w]}</p>
            {lists[w].length ? (
              <ul className="mt-1">
                {lists[w].slice(0, 4).map(([x, n]) => (
                  <li key={x}>
                    <button
                      type="button"
                      className="group -mx-2 flex min-h-[36px] w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-[10px] px-2 text-left text-sm hover:bg-paper-2"
                      onClick={() => onPick(x)}
                      aria-label={`${x}, ${fmtInt(n)}. Find messages.`}
                    >
                      <span className="underline decoration-rule-strong underline-offset-4 group-hover:decoration-ink">{x}</span>
                      <span className="num text-ink-2">{fmtInt(n)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-ink-3">None found</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
