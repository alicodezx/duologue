import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { App } from './App';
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {import.meta.env.PROD && <Analytics beforeSend={(e) => ({ ...e, url: strip(e.url) })} />}
  </StrictMode>,
);
