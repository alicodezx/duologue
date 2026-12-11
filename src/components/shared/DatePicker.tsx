import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { fmtDate } from '@/utils/format';
import { DAY } from '@/utils/time';
import { prefersReducedMotion } from '@/hooks/useInView';

// Dates are 'YYYY-MM-DD' strings handled as UTC days, like the rest of the app's wall-clock times.
const toDay = (iso: string) => Math.floor(Date.parse(iso) / DAY);
const toIso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

interface Props {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  /** The other end of a from/to pair, so the days between can be shaded. */
  rangeWith?: string;
  placeholder?: string;
  /** Which edge the calendar lines up with. */
  align?: 'left' | 'right';
}

/** A pill that opens a month calendar. Arrow keys move by day or week, Page Up/Down by month. */
export function DatePicker({ label, value, onChange, min, max, rangeWith, placeholder = 'Any day', align = 'left' }: Props) {
  const [open, setOpen] = useState(false);
  const lo = min ? toDay(min) : -Infinity;
  const hi = max ? toDay(max) : Infinity;
  const clamp = (d: number) => Math.min(hi, Math.max(lo, d));
  const initial = () => clamp(value ? toDay(value) : rangeWith ? toDay(rangeWith) : max ? hi : Math.floor(Date.now() / DAY));
  const [focus, setFocus] = useState(initial);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    setFocus(initial());
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep keyboard focus on the focused day while the calendar is open.
  useLayoutEffect(() => {
    if (open) grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus({ preventScroll: true });
  }, [open, focus]);

  // On a short screen the calendar can open below the fold: bring all of it into view.
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => panel.current?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }), 60);
    return () => window.clearTimeout(t);
  }, [open]);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const pick = (d: number) => {
    onChange(toIso(d));
    close();
  };

  const f = new Date(focus * DAY);
  const year = f.getUTCFullYear();
  const month = f.getUTCMonth();
  const firstOfMonth = Date.UTC(year, month, 1) / DAY;
  const lead = (new Date(firstOfMonth * DAY).getUTCDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + daysInMonth) / 7) * 7 }, (_, i) => firstOfMonth - lead + i);

  const shiftMonth = (n: number) => {
    const d = new Date(focus * DAY);
    const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
    const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    setFocus(clamp(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(d.getUTCDate(), last)) / DAY));
  };
  const canPrev = firstOfMonth - 1 >= lo;
  const canNext = firstOfMonth + daysInMonth <= hi;

  const onKey = (e: KeyboardEvent) => {
    const moves: Record<string, () => void> = {
      ArrowLeft: () => setFocus((d) => clamp(d - 1)),
      ArrowRight: () => setFocus((d) => clamp(d + 1)),
      ArrowUp: () => setFocus((d) => clamp(d - 7)),
      ArrowDown: () => setFocus((d) => clamp(d + 7)),
      PageUp: () => shiftMonth(-1),
      PageDown: () => shiftMonth(1),
      Home: () => setFocus((d) => clamp(d - ((new Date(d * DAY).getUTCDay() + 6) % 7))),
      End: () => setFocus((d) => clamp(d + (6 - ((new Date(d * DAY).getUTCDay() + 6) % 7)))),
    };
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (moves[e.key]) {
      e.preventDefault();
      moves[e.key]();
    }
  };

  const sel = value ? toDay(value) : null;
  const other = rangeWith ? toDay(rangeWith) : null;
  const [rs, re] = sel !== null && other !== null ? [Math.min(sel, other), Math.max(sel, other)] : [null, null];

  return (
    <div ref={root} className="relative">
      <span className="mb-1 block text-xs text-ink-2" id={`${id}-label`}>
        {label}
      </span>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => setOpen((o) => !o)}
        className="field inline-flex min-h-[44px] w-[10.5rem] items-center justify-between gap-2 pr-3 pl-4 text-sm transition-colors hover:border-ink"
      >
        <span id={`${id}-value`} className={`num ${value ? 'font-semibold' : 'text-ink-3'}`}>
          {value ? fmtDate(toDay(value) * DAY) : placeholder}
        </span>
        <CalendarDays aria-hidden className="size-4 text-ink-2" />
      </button>

      <div
        ref={panel}
        role="dialog"
        aria-label={`Choose ${label.toLowerCase()} date`}
        data-open={open || undefined}
        onKeyDown={onKey}
        style={{ transformOrigin: align === 'left' ? 'top left' : 'top right' }}
        className={`select-menu absolute top-[calc(100%+8px)] z-40 w-[18.5rem] rounded-[20px] bg-raised p-3 ${align === 'left' ? 'left-0' : 'right-0'}`}
      >
        <div className="flex items-center justify-between pb-2">
          <button type="button" aria-label="Previous month" disabled={!canPrev} onClick={() => shiftMonth(-1)} tabIndex={open ? 0 : -1}
            className="grid size-9 place-items-center rounded-full hover:bg-paper-2 disabled:opacity-30">
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <p className="font-display text-[0.95rem]" aria-live="polite">
            {MONTHS[month]} {year}
          </p>
          <button type="button" aria-label="Next month" disabled={!canNext} onClick={() => shiftMonth(1)} tabIndex={open ? 0 : -1}
            className="grid size-9 place-items-center rounded-full hover:bg-paper-2 disabled:opacity-30">
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
        <div className="grid grid-cols-7 pb-1 text-center text-[11px] font-medium text-ink-3" aria-hidden>
          {WEEK.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div ref={grid} key={`${year}-${month}`} className="cal-grid grid grid-cols-7 gap-y-0.5">
          {cells.map((d) => {
            const inMonth = d >= firstOfMonth && d < firstOfMonth + daysInMonth;
            const disabled = d < lo || d > hi;
            const chosen = d === sel;
            const inRange = rs !== null && re !== null && d > rs && d < re;
            const day = new Date(d * DAY).getUTCDate();
            return (
              <button
                key={d}
                type="button"
                data-day={d}
                tabIndex={open && d === focus ? 0 : -1}
                disabled={disabled}
                aria-pressed={chosen}
                aria-label={fmtDate(d * DAY)}
                onClick={() => pick(d)}
                className={`num mx-auto grid size-9 place-items-center rounded-full text-sm transition-colors ${
                  chosen
                    ? 'bg-ink font-semibold text-paper'
                    : inRange
                      ? 'bg-paper-2'
                      : 'hover:bg-paper-2'
                } ${inMonth ? '' : 'text-ink-3'} ${d === other && !chosen ? 'ring-1 ring-ink-3 ring-inset' : ''} disabled:pointer-events-none disabled:opacity-25 focus-visible:outline-2 focus-visible:outline-offset-1`}
              >
                {day}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-rule pt-2 text-xs">
          <button type="button" className="link min-h-[32px] text-ink-2" tabIndex={open ? 0 : -1} onClick={() => { onChange(''); close(); }}>
            Clear
          </button>
          {min && max && (
            <button type="button" className="link min-h-[32px] text-ink-2" tabIndex={open ? 0 : -1} onClick={() => setFocus(label === 'To' ? hi : lo)}>
              {label === 'To' ? 'Latest day' : 'First day'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
