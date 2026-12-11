import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './App';

/**
 * Renders the landing page to HTML at build time (scripts/prerender.mjs), so search engines,
 * AI crawlers and link previews see the real content without running JavaScript. In the
 * browser, main.tsx hydrates this same markup instead of replacing it.
 */
export function render(): string {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

export { FAQ } from './features/seo/faq';
