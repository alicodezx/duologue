import { lazy, Suspense, useEffect, useState } from 'react';
import { CardPage } from '@/pages/CardPage';
import { ComparePage } from '@/pages/ComparePage';
import { CARD_PREFIX, readCardLink } from '@/features/story/recapLink';
import { AppStateProvider, useApp, useIsSaved } from '@/state/AppState';
import { SAMPLE_FILE } from '@/features/sample/sampleMeta';
import { LandingPage } from '@/pages/LandingPage';
import { UploadPage } from '@/pages/UploadPage';

// The dashboard (and the charting library) loads only once there is something to show.
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));

function Screens() {
  const { state } = useApp();
  const saved = useIsSaved();
  const { phase } = state;
  // A shared recap link (#card=…) shows that card, whatever else is open.
  const [cardHash, setCardHash] = useState(() => (typeof location !== 'undefined' && location.hash.startsWith(CARD_PREFIX) ? location.hash : null));
  useEffect(() => {
    const on = () => setCardHash(location.hash.startsWith(CARD_PREFIX) ? location.hash : null);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  // Chapter pages live in the URL hash (#/replies); outside the dashboard, drop it.
  useEffect(() => {
    if (phase !== 'dashboard' && window.location.hash.startsWith('#/')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [phase]);

  // Warn before leaving with an unsaved analysis open.
  useEffect(() => {
    if (phase !== 'dashboard' || saved || state.fileName === SAMPLE_FILE) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [phase, saved, state.fileName]);

  if (cardHash !== null) return <CardPage card={readCardLink(cardHash)} />;
  if (state.compare) return <ComparePage ids={state.compare} />;
  if (phase === 'landing') return <LandingPage />;
  if (phase === 'dashboard') {
    return (
      <Suspense fallback={<div className="grid min-h-dvh place-items-center text-ink-2">Preparing your story…</div>}>
        <DashboardPage />
      </Suspense>
    );
  }
  return <UploadPage />;
}

export function App() {
  return (
    <AppStateProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <Screens />
    </AppStateProvider>
  );
}
