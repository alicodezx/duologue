import { comparisonPeriod } from '@/features/analytics/periods';
import { useApp } from '@/state/AppState';
import { fmtDate } from '@/utils/format';

/** Says plainly that the pages show only part of the chat, and what changes are compared with. */
export function PeriodBanner() {
  const { state, actions } = useApp();
  const r = state.range;
  if (!r) return null;
  return (
    <div className="wrap pt-4">
      <div className="anim-rise flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] bg-one-soft px-5 py-3 text-sm">
        <p>
          <span className="font-semibold num">Showing {fmtDate(r.from)} to {fmtDate(r.to)} only.</span>{' '}
          {state.baseline
            ? `Changes are compared with ${fmtDate(comparisonPeriod(r).from)} to ${fmtDate(comparisonPeriod(r).to)}.`
            : 'There is too little before this period to compare with.'}
        </p>
        <button type="button" className="btn btn-primary min-h-[38px] px-4 text-sm" onClick={() => actions.setRange(null)}>
          Show all time
        </button>
      </div>
    </div>
  );
}
