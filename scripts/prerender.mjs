// Build step: render the landing page into dist/index.html (see src/prerender.tsx).
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const ssr = resolve(root, 'dist-ssr/prerender.js');
const { render, FAQ } = await import(pathToFileURL(ssr).href);
const html = render();
if (!html.includes('<h1')) throw new Error('Prerender produced no <h1>; refusing to ship an empty page.');

const file = resolve(root, 'dist/index.html');
const page = readFileSync(file, 'utf8');
if (!page.includes('<div id="root"></div>')) throw new Error('dist/index.html has no empty #root to fill.');
// Structured data: the site, the free web app and its author, and the questions answered on the page.
const SITE = 'https://duologue-app.vercel.app/';
const answer = (f) => [f.a, ...(f.steps ?? []).map((s) => `${s.label}: ${s.items.map((x, i) => `${i + 1}. ${x}`).join(' ')}`)].join(' ');
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': SITE + '#website', url: SITE, name: 'Duologue', inLanguage: 'en' },
    {
      '@type': 'WebApplication',
      '@id': SITE + '#app',
      name: 'Duologue',
      alternateName: 'Duologue WhatsApp Chat Analyzer',
      url: SITE,
      description:
        'A free WhatsApp chat analyzer for conversations between two people. It shows who sends more messages, reply times, active hours, top words and emoji, media by type, awards and a shareable recap, and runs entirely in the browser.',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (runs in a web browser)',
      browserRequirements: 'Requires JavaScript and a modern web browser.',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      featureList: [
        'Message, word and media counts per person',
        'Typical reply times and who starts conversations',
        'Activity by hour, weekday, month and year',
        'Most used words, phrases and emoji',
        'Awards and a timeline of notable moments',
        'Full-text search of every message',
        'Word trends over time and period-by-period comparisons',
        'Side-by-side comparison of two saved chats',
        'Story mode with a shareable recap image',
        'Runs locally: messages are never uploaded',
      ],
      image: SITE + 'og.png',
      author: { '@type': 'Person', name: 'alicodezx', url: 'https://github.com/alicodezx' },
      isPartOf: { '@id': SITE + '#website' },
    },
    {
      '@type': 'FAQPage',
      '@id': SITE + '#faq',
      mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: answer(f) } })),
    },
  ],
};
const ld = `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`;
writeFileSync(file, page.replace('<div id="root"></div>', `<div id="root">${html}</div>`).replace('</head>', `  ${ld}\n  </head>`));
rmSync(resolve(root, 'dist-ssr'), { recursive: true, force: true });
console.log(`prerendered landing page: ${(html.length / 1024).toFixed(1)} KB of HTML`);
