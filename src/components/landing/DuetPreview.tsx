import type { CSSProperties } from 'react';
import { fmtHour } from '@/utils/format';

// Illustrative shape only (clearly labelled as an example): one late-night writer, one daytime writer.
/** Bell curve on a 24-hour circle. */
const curve = (h: number, peak: number, width: number) => {
  const d = Math.min(Math.abs(h - peak), 24 - Math.abs(h - peak));
  return Math.exp(-(d * d) / width);
};
const shape = (h: number, peaks: [number, number][], base: number) => base + peaks.reduce((s, [p, w]) => s + curve(h, p, w), 0);
const A = Array.from({ length: 24 }, (_, h) => shape(h, [[23, 8], [13, 10]], 0.05) * (h >= 3 && h < 8 ? 0.25 : 1));
const B = Array.from({ length: 24 }, (_, h) => shape(h, [[9, 6], [17, 12]], 0.04) * (h < 7 ? 0.2 : 1));
const MAX = Math.max(...A, ...B);

/** The hero: two people's day, mirrored about a spine. Bars grow once, in sequence, on load. */
export function DuetPreview() {
  return (
    <figure className="relative">
      <div className="flex items-baseline justify-between pb-3 text-sm">
        <span className="font-semibold text-a">Maya</span>
        <span className="text-xs text-ink-2">messages by hour</span>
        <span className="font-semibold text-b">Sam</span>
      </div>
      <div className="relative" aria-hidden>
        <span className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-ink/25" />
        {A.map((a, h) => (
          <div key={h} className="grid h-[15px] grid-cols-[1fr_2.6rem_1fr] items-center sm:h-[17px]">
            <div className="flex justify-end">
              <span
                className="bar-grow block h-[9px] rounded-l-full bg-one sm:h-[11px]"
                style={{ width: `${(a / MAX) * 100}%`, ['--origin' as string]: 'right', ['--delay' as string]: `${200 + h * 35}ms` }}
              />
            </div>
            <span className="num text-center text-[10px] text-ink-3">{h % 3 === 0 ? fmtHour(h).replace(' ', '') : ''}</span>
            <div>
              <span
                className="bar-grow block h-[9px] rounded-r-full bg-two sm:h-[11px]"
                style={{ width: `${(B[h] / MAX) * 100}%`, ['--delay' as string]: `${200 + h * 35}ms` }}
              />
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <span className="bubble-one anim-pop block p-4" style={{ '--pd': '1100ms' } as CSSProperties}>
          <span className="block font-medium">Maya replies in</span>
          <span className="num font-display text-[1.9rem] leading-none">48s</span>
        </span>
        <span className="bubble-two anim-pop block p-4 text-right" style={{ '--pd': '1260ms' } as CSSProperties}>
          <span className="block font-medium">Sam replies in</span>
          <span className="num font-display text-[1.9rem] leading-none">3m 10s</span>
        </span>
      </figcaption>
      <p className="mt-3 text-xs text-ink-3">An example conversation, for illustration.</p>
    </figure>
  );
}
