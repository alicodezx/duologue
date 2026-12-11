import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { App } from './App';
import { CARD_PREFIX } from './features/story/recapLink';
import './styles/index.css';

/**
 * Anonymous page-visit counts (Vercel Web Analytics: no cookies, sent to this site's own domain).
 * Only the bare page address is sent: the #/chapter part and any query string are dropped, and
 * nothing about a chat is ever included. Live site only, so local development reports nothing.
 */
const strip = (url: string) => {
  const u = new URL(url);
  return u.origin + u.pathname;
};

const tree = (
  <StrictMode>
    <App />
    {import.meta.env.PROD && <Analytics beforeSend={(e) => ({ ...e, url: strip(e.url) })} />}
  </StrictMode>
);
const root = document.getElementById('root')!;
// The production build ships the landing page pre-rendered (scripts/prerender.mjs). Take that
// markup over in place, so nothing flashes or replays. A shared card link opens on a different
// screen than the pre-rendered one, so it renders fresh instead.
if (root.firstElementChild && !location.hash.startsWith(CARD_PREFIX)) hydrateRoot(root, tree);
else {
  root.textContent = '';
  createRoot(root).render(tree);
}
