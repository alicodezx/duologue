import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Wordmark } from '@/components/layout/Wordmark';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Emoji } from '@/components/shared/Emoji';
import { analyseSaved } from '@/features/compare/analyseSaved';
import type { Analysis, Pair } from '@/features/analytics/types';
import { getChatText } from '@/features/persistence/storage';
import { useApp } from '@/state/AppState';
import { fmtDec, fmtDuration, fmtHour, fmtInt, fmtPct, fmtSpan, plural } from '@/utils/format';

type Loaded = { status: 'loading' } | { status: 'error'; detail: string } | { status: 'ready'; a: Pair<Analysis> };

const first = (name: string) => name.split(/\s+/)[0] || name;

/** Two saved chats side by side: the same measures, worked out for each. */
export function ComparePage({ ids }: { ids: [string, string] }) {
  const { state, actions } = useApp();
  const metas = ids.map((id) => state.savedChats.find((c) => c.id === id));
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const results = await Promise.all(
          ids.map(async (id) => {
            const meta = state.savedChats.find((c) => c.id === id);
            const text = meta && (await getChatText(id));
            if (!meta || !text) throw new Error('One of these chats could not be read from this browser’s storage.');
            return analyseSaved(meta, text);
          }),
        );
        if (live) setLoaded({ status: 'ready', a: results as Pair<Analysis> });
      } catch (e) {
        if (live) setLoaded({ status: 'error', detail: e instanceof Error ? e.message : 'Something went wrong.' });
      }
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids[0], ids[1]]);

  const title = (i: 0 | 1) => {
    const n = metas[i]?.names;
    return n ? `${first(n[0])} & ${first(n[1])}` : (metas[i]?.fileName ?? 'Chat');
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="wrap flex min-h-16 items-center justify-between gap-3">
        <button type="button" onClick={actions.closeCompare} aria-label="Duologue home">
          <Wordmark />
        </button>
        <ThemeToggle />
      </header>
      <main id="main" className="wrap flex-1 pt-6 pb-12">
        <button type="button" onClick={actions.closeCompare} className="link inline-flex min-h-[44px] items-center gap-2 text-sm text-ink-2">
          <ArrowLeft className="size-4" aria-hidden /> Back
        </button>
        <h1 className="mt-2 text-[clamp(2.2rem,5vw,3.6rem)] leading-[0.95]">
          {title(0)} <span className="text-ink-3">vs</span> {title(1)}
        </h1>
        <p className="prose-measure mt-4 text-ink-2">
          The same measures for two chats saved on this device, worked out in your browser. Each chat keeps its own conversation gap setting.
        </p>

        {loaded.status === 'loading' && (
          <p className="mt-10 flex items-center gap-3 text-ink-2" role="status">
            <Loader2 className="size-5 animate-spin" aria-hidden /> Reading both chats…
          </p>
        )}
        {loaded.status === 'error' && (
          <p className="panel mt-10 p-6 text-danger" role="alert">
            {loaded.detail}
          </p>
        )}
        {loaded.status === 'ready' && <CompareTable a={loaded.a} titles={[title(0), title(1)]} ids={ids} />}
      </main>
      <SiteFooter />
    </div>
  );
}

interface Row {
  label: string;
  /** Number used for the bars; omit for rows that don't compare as quantities. */
  values?: Pair<number>;
  show: Pair<ReactNode>;
}

function CompareTable({ a, titles, ids }: { a: Pair<Analysis>; titles: Pair<string>; ids: [string, string] }) {
  const { actions } = useApp();
  const both = <T,>(f: (x: Analysis) => T): Pair<T> => [f(a[0]), f(a[1])];
  const people = (x: Analysis, f: (w: 0 | 1) => string) => (
    <span className="block">
      <span className="text-a">{first(x.names[0])}</span> {f(0)}
      <span className="mx-1.5 text-ink-3">/</span>
      <span className="text-b">{first(x.names[1])}</span> {f(1)}
    </span>
  );
  const peakHour = (x: Analysis) => {
    const h = x.rhythm.hourly.map((p) => p[0] + p[1]);
    return h.indexOf(Math.max(...h));
  };
  const silence = (x: Analysis) => (x.rhythm.silences[0] ? x.rhythm.silences[0].to - x.rhythm.silences[0].from : 0);

  const rows: Row[] = [
    { label: 'Messages', values: both((x) => x.overview.totalMessages), show: both((x) => fmtInt(x.overview.totalMessages)) },
    { label: 'Time span', values: both((x) => x.overview.spanDays), show: both((x) => fmtSpan(x.overview.spanDays)) },
    { label: 'Messages per day you talked', values: both((x) => x.overview.avgPerActiveDay), show: both((x) => fmtDec(x.overview.avgPerActiveDay)) },
    {
      label: 'Days with messages',
      values: both((x) => (x.overview.spanDays ? x.overview.activeDays / x.overview.spanDays : 0)),
      show: both((x) => `${fmtPct(x.overview.spanDays ? x.overview.activeDays / x.overview.spanDays : 0)} of days`),
    },
    { label: 'Who sends more', show: both((x) => people(x, (w) => fmtPct(x.people[w].messages / (x.overview.totalMessages || 1)))) },
    { label: 'Typical reply time', show: both((x) => people(x, (w) => fmtDuration(x.replies.people[w].median))) },
    { label: 'Who starts conversations', show: both((x) => people(x, (w) => fmtPct(x.sessions.initiated[w] / (x.sessions.count || 1)))) },
    { label: 'Follow-ups', show: both((x) => people(x, (w) => fmtInt(x.waiting.people[w].followUps))) },
    { label: 'Words per message', values: both((x) => x.overview.avgWordsPerMessage), show: both((x) => fmtDec(x.overview.avgWordsPerMessage)) },
    { label: 'Longest streak', values: both((x) => x.rhythm.longestStreak?.length ?? 0), show: both((x) => plural(x.rhythm.longestStreak?.length ?? 0, 'day')) },
    { label: 'Longest silence', values: both(silence), show: both((x) => (silence(x) ? fmtDuration(silence(x)) : 'None')) },
    { label: 'Busiest hour', show: both((x) => fmtHour(peakHour(x))) },
    { label: 'Top emoji', show: both((x) => (x.emoji.top[0] ? <span className="inline-flex items-center gap-2"><Emoji e={x.emoji.top[0][0]} /> {plural(x.emoji.top[0][1], 'time')}</span> : 'None')) },
  ];

  return (
    <>
      <div className="panel mt-10 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left">
          <caption className="sr-only">Two saved chats compared</caption>
          <thead>
            <tr className="border-b border-rule text-sm">
              <th scope="col" className="w-[30%] px-5 py-4 font-medium text-ink-2">Measure</th>
              {titles.map((t) => (
                <th key={t} scope="col" className="px-5 py-4 font-display text-base">{t}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.map((r) => {
              const max = r.values ? Math.max(r.values[0], r.values[1], 1e-9) : 0;
              return (
                <tr key={r.label}>
                  <th scope="row" className="px-5 py-3.5 text-sm font-normal text-ink-2">{r.label}</th>
                  {([0, 1] as const).map((i) => (
                    <td key={i} className="num px-5 py-3.5 align-top text-[0.95rem] font-semibold">
                      {r.show[i]}
                      {r.values && (
                        <span aria-hidden className="mt-1.5 block h-1.5 rounded-full bg-paper-2">
                          <span className="block h-full rounded-full bg-ink" style={{ width: `${(r.values[i] / max) * 100}%` }} />
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {ids.map((id, i) => (
          <button key={id} type="button" className="btn btn-quiet" onClick={() => actions.openSaved(id)}>
            Open {titles[i]}
          </button>
        ))}
      </div>
    </>
  );
}
