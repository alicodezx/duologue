import { useApp } from '@/state/AppState';
import { AwardsChapter } from '@/components/dashboard/AwardsChapter';
import { ChapterRail } from '@/components/dashboard/ChapterRail';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { DashboardProvider } from '@/components/dashboard/DashboardContext';
import { EmojiChapter } from '@/components/dashboard/EmojiChapter';
import { ExploreChapter } from '@/components/dashboard/ExploreChapter';
import { MethodChapter } from '@/components/dashboard/MethodChapter';
import { OverviewChapter } from '@/components/dashboard/OverviewChapter';
import { RepliesChapter } from '@/components/dashboard/RepliesChapter';
import { RhythmChapter } from '@/components/dashboard/RhythmChapter';
import { TimelineChapter } from '@/components/dashboard/TimelineChapter';
import { VoicesChapter } from '@/components/dashboard/VoicesChapter';
import { SiteFooter } from '@/components/layout/SiteFooter';

export function DashboardPage() {
  const { state } = useApp();
  const a = state.analysis;
  if (!a) return null;
  return (
    <DashboardProvider a={a} messages={state.messages}>
      <DashboardHeader />
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-10 pt-6 xl:grid-cols-[11rem_minmax(0,1fr)]">
        <ChapterRail />
        <main id="main" className={`min-w-0 transition-opacity ${state.recomputing ? 'opacity-60' : ''}`}>
          <OverviewChapter />
          <RhythmChapter />
          <RepliesChapter />
          <VoicesChapter />
          <EmojiChapter />
          <AwardsChapter />
          <TimelineChapter />
          <ExploreChapter />
          <MethodChapter />
        </main>
      </div>
      <SiteFooter />
    </DashboardProvider>
  );
}
