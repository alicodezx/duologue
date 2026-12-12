import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T> {
  value: T;
  label: string;
  /** Optional second line under the label in the menu. */
  hint?: string;
}

interface Props<T> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  /** Accessible name of the control. */
  label: string;
  /** Text on the button; defaults to the chosen option's label. */
  display?: string;
  title?: string;
  className?: string;
  /** Values that still call onChange when chosen again (for options that open something). */
  reselect?: T[];
}

/**
 * Pill button that opens a small menu. Follows the listbox pattern: arrow keys, Home/End,
 * Enter/Space to choose, Escape or Tab to close, focus returns to the button.
 */
export function Select<T extends string | number>({ value, options, onChange, label, display, title, className = '', reselect = [] }: Props<T>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const chosen = Math.max(0, options.findIndex((o) => o.value === value));

  useEffect(() => {
    if (!open) return;
    setActive(chosen);
    list.current?.focus();
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const choose = (i: number) => {
    setOpen(false);
    button.current?.focus();
    if (options[i].value !== value || reselect.includes(options[i].value)) onChange(options[i].value);
  };

  const onListKey = (e: KeyboardEvent) => {
    const last = options.length - 1;
    const keys: Record<string, () => void> = {
      ArrowDown: () => setActive((i) => Math.min(last, i + 1)),
      ArrowUp: () => setActive((i) => Math.max(0, i - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => choose(active),
      ' ': () => choose(active),
      Escape: () => {
        setOpen(false);
        button.current?.focus();
      },
      Tab: () => setOpen(false),
    };
    const run = keys[e.key];
    if (!run) return;
    if (e.key !== 'Tab') e.preventDefault();
    run();
  };

  const onButtonKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
    }
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        ref={button}
        type="button"
        title={title}
        aria-label={`${label}: ${options[chosen]?.label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onButtonKey}
        className="field inline-flex min-h-[40px] items-center gap-1.5 pr-2.5 pl-3.5 text-sm font-semibold whitespace-nowrap transition-colors hover:border-ink sm:gap-2 sm:pr-3 sm:pl-4"
      >
        <span className="num leading-none">{display ?? options[chosen]?.label}</span>
        <ChevronDown
          aria-hidden
          className={`size-4 text-ink-2 transition-transform duration-300 [transition-timing-function:var(--spring)] ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <ul
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        tabIndex={-1}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onKeyDown={onListKey}
        data-open={open || undefined}
        className="select-menu absolute top-[calc(100%+8px)] right-0 z-40 min-w-full rounded-[18px] bg-raised p-1.5 outline-none"
      >
        {options.map((o, i) => {
          const selected = i === chosen;
          return (
            <li
              key={String(o.value)}
              id={`${id}-${i}`}
              role="option"
              aria-selected={selected}
              onPointerMove={() => setActive(i)}
              onClick={() => choose(i)}
              style={{ '--i': i } as React.CSSProperties}
              className={`select-option flex min-h-[40px] cursor-pointer items-center justify-between gap-6 rounded-[12px] px-3 py-1.5 text-sm whitespace-nowrap ${
                i === active ? 'bg-paper-2' : ''
              }`}
            >
              <span>
                <span className={`num block ${selected ? 'font-semibold' : ''}`}>{o.label}</span>
                {o.hint && <span className="block text-xs text-ink-2">{o.hint}</span>}
              </span>
              <Check aria-hidden className={`size-4 shrink-0 transition-opacity ${selected ? 'opacity-100' : 'opacity-0'}`} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
