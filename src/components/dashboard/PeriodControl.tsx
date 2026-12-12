import { useEffect, useMemo, useRef, useState } from 'react';
import { Select } from '@/components/shared/Select';
import { DatePicker } from '@/components/shared/DatePicker';
import { clipPeriod, dayPeriod, periodLabel, periodMessages, type Period } from '@/features/analytics/periods';
import { useApp } from '@/state/AppState';
import { DAY } from '@/utils/time';

const iso = (ts: number) => new Date(ts).toISOString().slice(0, 10);
const same = (a: Period | null, b: Period | null) => a?.from === b?.from && a?.to === b?.to;

/** Header control that limits every page to a year, recent months or a custom range. */
export function PeriodControl() {
  const { state, actions } = useApp();
  const all = state.messages;
  const names = state.analysis!.names;
  const [custom, setCustom] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');
  const panel = useRef<HTMLDivElement>(null);

  // Periods worth offering: each year with messages from both people, and the most recent months.
  const options = useMemo(() => {
    const out: { value: string; label: string; period: Period | null; hint?: string }[] = [{ value: 'all', label: 'All time', period: null }];
    if (!all.length) return out;
    const firstTs = all[0].ts;
    const lastTs = all[all.length - 1].ts;
    const years = new Date(lastTs).getUTCFullYear() - new Date(firstTs).getUTCFullYear();
    if (years >= 1) {
      for (let y = new Date(lastTs).getUTCFullYear(); y >= new Date(firstTs).getUTCFullYear(); y--) {
        const p = clipPeriod({ from: Date.UTC(y, 0, 1), to: Date.UTC(y + 1, 0, 1) - 1 }, firstTs, lastTs);
        if (periodMessages(all, names, p)) out.push({ value: `y${y}`, label: String(y), period: p });
      }
    }
    const last = new Date(lastTs);
    for (const [n, label] of [[12, 'Last 12 months'], [3, 'Last 3 months']] as const) {
      const p = clipPeriod({ from: Date.UTC(last.getUTCFullYear(), last.getUTCMonth() - n + 1, 1), to: Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 1) - 1 }, firstTs, lastTs);
      if (p.from > firstTs && periodMessages(all, names, p)) out.push({ value: `m${n}`, label, period: p, hint: periodLabel(p) });
    }
    out.push({ value: 'custom', label: 'Custom range…', period: null, hint: 'Pick two dates' });
    return out;
  }, [all, names]);

  const current = state.range ? (options.find((o) => o.period && same(o.period, state.range))?.value ?? 'custom') : 'all';

  useEffect(() => {
    if (!custom) return;
    const away = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest('[role=dialog]')) setCustom(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [custom]);

  const choose = (value: string) => {
    if (value === 'custom') {
      setFrom(state.range ? iso(state.range.from) : '');
      setTo(state.range ? iso(state.range.to) : '');
      setError('');
      setCustom(true);
      return;
    }
    actions.setRange(options.find((o) => o.value === value)?.period ?? null);
  };

  const apply = () => {
    if (!from || !to) return setError('Choose both dates.');
    const p = dayPeriod(Math.floor(Date.parse(from) / DAY), Math.floor(Date.parse(to) / DAY));
    if (!periodMessages(all, names, p)) return setError('Both people need messages in that range.');
    actions.setRange(p);
    setCustom(false);
  };

  if (!all.length) return null;
  const min = iso(all[0].ts);
  const max = iso(all[all.length - 1].ts);

  return (
    <div className="relative" ref={panel}>
      <Select
        label="Period"
        title="Show the whole chat, or only part of it"
        value={current}
        display={state.range ? (options.find((o) => o.period && same(o.period, state.range))?.label ?? periodLabel(state.range)) : 'All time'}
        onChange={choose}
        reselect={['custom']}
        options={options.map((o) => ({ value: o.value, label: o.label, hint: o.hint }))}
      />
      {custom && (
        <div role="group" aria-label="Custom period" className="panel absolute top-[calc(100%+8px)] right-0 z-40 w-[22.5rem] max-w-[calc(100vw-2rem)] p-4 ring-1 ring-rule">
          <div className="flex flex-wrap items-end gap-2">
            <DatePicker label="From" value={from} onChange={setFrom} rangeWith={to} min={min} max={to || max} />
            <DatePicker label="To" value={to} onChange={setTo} rangeWith={from} min={from || min} max={max} align="right" />
          </div>
          {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn btn-quiet min-h-[38px] px-4 text-sm" onClick={() => setCustom(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary min-h-[38px] px-4 text-sm" onClick={apply}>
              Show this period
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
