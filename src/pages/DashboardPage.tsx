import { useEffect, useRef, useState, useMemo } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useApp } from '@/state/AppState';
import { AwardsChapter } from '@/components/dashboard/AwardsChapter';
import { ChapterRail } from '@/components/dashboard/ChapterRail';
import { CHAPTERS, useChapter, type ChapterId } from '@/components/dashboard/chapters';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { DashboardProvider, useDash } from '@/components/dashboard/DashboardContext';
import { StoryPlayer } from '@/components/story/StoryPlayer';
import { SAMPLE_FILE } from '@/features/sample/sampleMeta';
import { inPeriod } from '@/features/analytics/periods';
import { SavePrompt } from '@/components/dashboard/SavePrompt';
import { PeriodBanner } from '@/components/dashboard/PeriodBanner';
import { EmojiChapter } from '@/components/dashboard/EmojiChapter';
import { ExploreChapter } from '@/components/dashboard/ExploreChapter';
import { MethodChapter } from '@/components/dashboard/MethodChapter';
import { OverviewChapter } from '@/components/dashboard/OverviewChapter';
import { RepliesChapter } from '@/components/dashboard/RepliesChapter';
import { RhythmChapter } from '@/components/dashboard/RhythmChapter';
import { TimelineChapter } from '@/components/dashboard/TimelineChapter';
import { TrendsChapter } from '@/components/dashboard/TrendsChapter';
import { VoicesChapter } from '@/components/dashboard/VoicesChapter';
import { SiteFooter } from '@/components/layout/SiteFooter';

const PAGES: Record<ChapterId, () => JSX.Element | null> = {
  overview: OverviewChapter,
  rhythm: RhythmChapter,
  replies: RepliesChapter,
  voices: VoicesChapter,
  emoji: EmojiChapter,
  awards: AwardsChapter,
  timeline: TimelineChapter,
  trends: TrendsChapter,
  explore: ExploreChapter,
  method: MethodChapter,
};

export function DashboardPage() {
  const { state } = useApp();
  // A freshly opened chat always starts on the overview, whatever the URL said before.
  useState(() => {
    window.history.replaceState(null, '', '#/overview');
    return true;
  });
  const chapter = useChapter();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  // Each chapter is its own page: start it at the top, and move keyboard focus to its title.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.querySelector<HTMLElement>('h2[tabindex="-1"]')?.focus({ preventScroll: true });
  }, [chapter]);

  // While a period is chosen, every page (search and word trends included) sees only its messages.
  const range = state.range;
  const visible = useMemo(() => (range ? state.messages.filter((m) => inPeriod(m.ts, range)) : state.messages), [state.messages, range]);
  const a = state.analysis;
  if (!a) return null;
  const Page = PAGES[chapter];
  return (
    <DashboardProvider a={a} baseline={state.baseline} range={range} messages={visible}>
      <DashboardHeader />
      <ChapterRail />
      {state.fileName === SAMPLE_FILE ? <SampleBanner /> : <SavePrompt />}
      <PeriodBanner />
      <div className="wrap">
        <main ref={main} id="main" key={chapter} className={`min-w-0 transition-opacity ${state.recomputing ? 'opacity-60' : ''}`}>
          <Page />
          <Pager current={chapter} />
        </main>
      </div>
      <SiteFooter />
      <StoryMount />
    </DashboardProvider>
  );
}

/** Says plainly that the numbers on screen are from the made-up sample, with a way to use a real chat. */
function SampleBanner() {
  const { actions } = useApp();
  return (
    <div className="wrap pt-4">
      <div className="anim-rise flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] bg-two-soft px-5 py-3 text-sm">
        <p>
          <span className="font-semibold">You're looking at a sample.</span> Maya and Sam are made up, and so is every message.
        </p>
        <button type="button" className="btn btn-primary min-h-[40px] px-4 text-sm" onClick={() => actions.go('upload')}>
          Open your own chat
        </button>
      </div>
    </div>
  );
}

function StoryMount() {
  const { storyOpen, setStoryOpen } = useDash();
  return storyOpen ? <StoryPlayer onClose={() => setStoryOpen(false)} /> : null;
}

/** Previous and next chapter, so the story can be read straight through. */
function Pager({ current }: { current: ChapterId }) {
  const i = CHAPTERS.findIndex((c) => c.id === current);
  const prev = CHAPTERS[i - 1];
  const next = CHAPTERS[i + 1];
  const card =
    'group panel flex min-h-[8.5rem] flex-col justify-between gap-4 p-6 transition-colors duration-300 hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper';
  return (
    <nav aria-label="More chapters" className="grid gap-3 pb-2 sm:grid-cols-2">
      {prev ? (
        <a href={`#/${prev.id}`} className={`${card} ${next ? '' : 'sm:col-span-2'}`}>
          <span className="flex items-center gap-2 text-sm font-medium opacity-70">
            <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
            Previous
          </span>
          <span>
            <span className="block font-display text-[1.6rem] leading-tight">{prev.label}</span>
            <span className="mt-1 block text-sm opacity-70">{prev.blurb}</span>
          </span>
        </a>
      ) : null}
      {next && (
        <a href={`#/${next.id}`} className={`${card} sm:items-end sm:text-right ${prev ? '' : 'sm:col-span-2'}`}>
          <span className="flex items-center gap-2 text-sm font-medium opacity-70">
            Next
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
          <span>
            <span className="block font-display text-[1.6rem] leading-tight">{next.label}</span>
            <span className="mt-1 block text-sm opacity-70">{next.blurb}</span>
          </span>
        </a>
      )}
    </nav>
  );
}
