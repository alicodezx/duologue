import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { Counter } from '@/components/shared/Counter';
import { RiseText } from '@/components/shared/RiseText';
import { useDash } from '@/components/dashboard/DashboardContext';
import { positionOf } from '@/features/explore/search';
import { buildStory, type Slide, type Tone } from '@/features/story/story';
import { prefersReducedMotion } from '@/hooks/useInView';
import { fmtInt } from '@/utils/format';
import { RecapShare } from './RecapShare';
import { Aurora } from './Aurora';
import { Emoji } from '@/components/shared/Emoji';

/** How long each screen stays before moving on by itself. */
const SLIDE_MS = 6500;

const TONE: Record<Tone, string> = {
  ink: 'bg-ink text-paper',
  paper: 'bg-paper text-ink',
  // Text on the person colours is always near-black, in both themes, for contrast.
  one: 'bg-one text-[#16161d]',
  two: 'bg-two text-[#16161d]',
};

/** Full-screen, tap-through recap: one measured fact per screen, ending on the shareable image. */
export function StoryPlayer({ onClose }: { onClose: () => void }) {
  const { a, messages } = useDash();
  const slides = useMemo(
    () => buildStory(a, (i) => messages[positionOf(messages, i)]?.sender ?? null),
    [a, messages],
  );
  const count = slides.length + 1; // + the recap screen
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useMemo(prefersReducedMotion, []);
  const dialog = useRef<HTMLDivElement>(null);
  const finale = at === slides.length;
  const tone: Tone = finale ? 'paper' : slides[at].tone;

  const next = useCallback(() => setAt((i) => Math.min(i + 1, count - 1)), [count]);
  const prev = useCallback(() => setAt((i) => Math.max(i - 1, 0)), []);

  // Focus, scroll lock, and focus return on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === ' ' && !(e.target as HTMLElement).closest('button, input, label')) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'Tab' && dialog.current) {
        // Keep focus inside the story while it's open.
        const items = dialog.current.querySelectorAll<HTMLElement>('button:not([disabled]), input');
        if (!items.length) return;
        const [firstEl, lastEl] = [items[0], items[items.length - 1]];
        if (e.shiftKey && (document.activeElement === firstEl || document.activeElement === dialog.current)) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, onClose]);

  // Tap the left third to go back, anywhere else to go on. Controls keep their own clicks.
  const onTap = (e: PointerEvent<HTMLDivElement>) => {
    if (finale || (e.target as HTMLElement).closest('button, a, input, label')) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (e.clientX - box.left < box.width / 3) prev();
    else next();
  };

  const auto = !reduced && !finale;

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label="Your story"
      tabIndex={-1}
      className={`story fixed inset-0 z-50 isolate flex flex-col overflow-hidden outline-none ${TONE[tone]}`}
    >
      <Aurora tone={tone} step={at} />
      <div className="wrap relative z-[1] flex w-full items-center gap-3 pt-4 sm:pt-6">
        <ol className="flex flex-1 gap-1.5" aria-label={`Screen ${at + 1} of ${count}`}>
          {Array.from({ length: count }, (_, i) => (
            <li key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-current/20">
              <span
                key={i === at ? `run-${at}` : 'still'}
                className={`block h-full w-full origin-left rounded-full bg-current ${i === at && auto ? 'story-fill' : ''}`}
                style={{
                  transform: i < at || (i === at && !auto) ? 'none' : i === at ? undefined : 'scaleX(0)',
                  animationDuration: `${SLIDE_MS}ms`,
                  animationPlayState: paused ? 'paused' : 'running',
                }}
                onAnimationEnd={i === at && auto ? next : undefined}
              />
            </li>
          ))}
        </ol>
        {auto && (
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full hover:bg-current/10"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play' : 'Pause'}
          >
            {paused ? <Play className="size-5" /> : <Pause className="size-5" />}
          </button>
        )}
        <button type="button" className="grid size-10 place-items-center rounded-full hover:bg-current/10" onClick={onClose} aria-label="Close story">
          <X className="size-5" />
        </button>
      </div>

      <div className="relative z-[1] flex min-h-0 flex-1 overflow-y-auto" onPointerUp={onTap}>
        {/* my-auto rather than items-center: centred when it fits, scrollable from the top when it doesn't. */}
        <div key={at} className="wrap my-auto w-full py-8 sm:py-10" aria-live="polite">
          {finale ? <RecapShare a={a} /> : <Screen slide={slides[at]} />}
        </div>
      </div>

      <div className="wrap relative z-[1] flex w-full items-center justify-between pb-5 sm:pb-8">
        <button type="button" className="btn btn-quiet min-h-[40px] border-current/25 bg-transparent px-4 text-sm text-current" onClick={prev} disabled={at === 0}>
          <ChevronLeft className="size-4" aria-hidden /> Back
        </button>
        <p className="hidden text-sm opacity-60 sm:block">{finale ? 'The end' : 'Tap, or use the arrow keys'}</p>
        {finale ? (
          <button type="button" className="btn btn-quiet min-h-[40px] border-current/25 bg-transparent px-4 text-sm text-current" onClick={() => setAt(0)}>
            Watch again
          </button>
        ) : (
          <button type="button" className="btn btn-quiet min-h-[40px] border-current/25 bg-transparent px-4 text-sm text-current" onClick={next}>
            Next <ChevronRight className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

function Screen({ slide }: { slide: Slide }) {
  const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;
  return (
    <div className="max-w-5xl">
      <p className="anim-rise text-lg font-semibold sm:text-xl" style={d(60)}>
        {slide.lead}
      </p>
      {slide.duel ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {([0, 1] as const).map((w) => (
            <div
              key={w}
              className={`${w ? 'bubble-two sm:text-right' : 'bubble-one'} anim-pop p-6 sm:p-8`}
              style={{ '--pd': `${180 + w * 170}ms` } as CSSProperties}
            >
              <p
                className={`display-num leading-[0.95] [overflow-wrap:break-word] ${
                  // Words (persona titles) get a smaller size than numbers so they never break mid-word.
                  /^[\d.,%\s]+[a-z%]{0,2}$/i.test(slide.duel!.values[w])
                    ? 'text-[clamp(2.4rem,7vw,4.8rem)]'
                    : 'text-[clamp(1.7rem,4.2vw,3.2rem)]'
                }`}
              >
                {slide.duel!.values[w]}
              </p>
              <p className="mt-3 font-semibold">{slide.duel!.captions[w]}</p>
            </div>
          ))}
        </div>
      ) : (
        <h2 className="mt-2 text-[clamp(3.4rem,13vw,10rem)] leading-[0.9] [overflow-wrap:break-word]" aria-label={slide.big}>
          {slide.count !== undefined ? (
            <span className="anim-rise inline-block" style={d(140)} aria-hidden>
              <Counter value={slide.count} format={fmtInt} duration={1400} />
            </span>
          ) : slide.id === 'emoji' ? (
            <span className="anim-pop inline-block text-[0.8em]" style={{ '--pd': '140ms' } as CSSProperties} aria-hidden>
              <Emoji e={slide.big ?? ''} />
            </span>
          ) : (
            <span aria-hidden>
              <RiseText text={slide.big ?? ''} start={140} step={70} />
            </span>
          )}
        </h2>
      )}
      {slide.after && (
        <p className="anim-rise mt-6 max-w-2xl text-lg leading-snug sm:text-2xl" style={d(slide.duel ? 620 : 520)}>
          {slide.after}
        </p>
      )}
    </div>
  );
}
