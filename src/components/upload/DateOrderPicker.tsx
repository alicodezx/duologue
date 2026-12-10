import type { DateOrder } from '@/features/parser/dateDetection';
import { toYMD } from '@/features/parser/dateDetection';
import { fmtDateLong } from '@/utils/format';

/** Shown when no date in the file proves whether it is day/month or month/day. */
export function DateOrderPicker({ sample, onChoose }: { sample: [number, number, number] | null; onChoose: (o: DateOrder) => void }) {
  const read = (o: DateOrder) => {
    if (!sample) return null;
    const [y, m, d] = toYMD(sample, o);
    return fmtDateLong(Date.UTC(y, m - 1, d));
  };
  const options: [DateOrder, string][] = [
    ['DMY', 'Day first (31/12)'],
    ['MDY', 'Month first (12/31)'],
  ];
  return (
    <div>
      <h2 className="text-[clamp(1.8rem,3.5vw,2.6rem)] leading-tight">Which way round are your dates?</h2>
      <p className="prose-measure mt-3 text-ink-2">
        Every date in this chat could be read either way{sample ? <> (the first is written <span className="num font-semibold text-ink">{sample.join('/')}</span>)</> : null}.
        Rather than guess and get every statistic wrong, tell us how your phone writes dates.
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {options.map(([o, label]) => (
          <button key={o} type="button" onClick={() => onChoose(o)} className="rounded-[var(--radius-panel)] border-2 border-transparent bg-raised p-5 text-left hover:border-ink">
            <span className="block font-semibold">{label}</span>
            {sample && <span className="mt-1 block text-sm text-ink-2">First message: {read(o)}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
