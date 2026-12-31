# Duologue

A free, private WhatsApp chat analyzer for conversations between two people. Open a chat export and see how it moves: who writes more, who replies faster, when you talk, how you each write, your emoji, awards, milestones, trends over time, and a searchable archive, plus a full-screen story that ends in a shareable recap.

**Live: [duologue-app.vercel.app](https://duologue-app.vercel.app)** · Try it without a file: press **Try a sample chat** (Maya and Sam are made up, and so is every message).

**Everything runs in your browser.** The file is parsed and analysed in a Web Worker on your device. No message is uploaded, logged or sent to a server, an AI service or a third party.

![Duologue overview of the made-up sample chat](docs/images/overview.png)

![Duologue home page](docs/images/landing.png)

## Features

**Reading a chat**

- **Ten pages**, one per chapter, each with its own URL (`#/replies`) so the back button works: Overview, When, Replies, Voices, Emoji, Awards, Timeline, Trends, Read it back (search) and Method & privacy
- **Overview**: messages, words and media per person, including media by type (photos, voice notes, videos, stickers, documents) when the export labels it
- **When**: activity by month, hour, weekday and year, a calendar of every day, a weekday-by-hour heatmap, busiest days, streaks and silences
- **Replies**: typical reply times, who starts and ends conversations, follow-ups (writing again after 15 minutes without a reply) and each person's longest waits
- **Voices and Emoji**: most used words, phrases, laughs, greetings and emoji for each person, and descriptive "persona" titles
- **Awards**: sixteen titles, each decided by one stated rule, plus records
- **Timeline**: peaks, marathons, silences, surges, message milestones (the 1,000th, 10,000th…), anniversaries, and **On this day** from earlier years
- **Trends**: any word, phrase or emoji month by month, and how share of messages, reply times, conversation starters and follow-ups changed
- **Read it back**: full-text search with filters by person, type, date and emoji, and "show in conversation" context
- **Conversation gap** setting: how long a silence must last before a new conversation starts (1, 3, 6 or 12 hours)

**Comparing**

- **Periods**: limit every page to a year, the last 12 or 3 months, or a custom range. Periods are trimmed to the dates the chat covers and compared with the same length of time before ("↓ 25% on the period before")
- **Two saved chats** side by side across thirteen measures

**Sharing**

- **Story mode**: a full-screen, tap-through recap with an animated aurora background, ending in a 1080×1350 recap image to save, copy or share (names hidden unless you turn them on)
- **Card links**: a link to the recap card that carries only the card's numbers, in the URL fragment (`#card=…`), which browsers never send to a server

**Saving (opt-in)**

- After a chat loads, the app asks whether to keep it on this device. Saved chats are listed on the home page, reopen in one tap with their settings, and can be deleted one at a time or all at once. They live only in this browser's IndexedDB. The same export is never saved twice.

**Design**

- Light and dark themes, a custom design system (Archivo with its width axis, tomato and cyan for the two people), spring animations that respect "reduce motion", and [Fluent Emoji 3D](https://github.com/microsoft/fluentui-emoji) artwork for every emoji

## Privacy

- Parsing and analysis happen in the visitor's browser tab. Messages never leave the device.
- Saving a chat is opt-in and can be undone at any time.
- Card links contain only the numbers on the recap card, never a message, and only include names when the card shows them.
- The live site counts anonymous page visits with [Vercel Web Analytics](https://vercel.com/docs/analytics): no cookies, sent to the site's own `/_vercel/insights` path, page path only (the `#…` part and any query string are dropped). It never records anything about a chat.
- There are no other third-party requests: fonts and emoji are bundled, and a Content Security Policy is set in `index.html`.

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer (developed on Node 24)
- npm (comes with Node)

## Setup

```bash
git clone https://github.com/alicodezx/duologue.git
cd duologue
npm install
npm run dev
```

Then open the address Vite prints (by default http://localhost:5173).

## Scripts

| Command             | What it does                                                                  |
| ------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`       | Start the dev server with hot reload                                          |
| `npm test`          | Run the test suite (Vitest)                                                   |
| `npm run typecheck` | Type-check the project without building                                       |
| `npm run build`     | Type-check, build to `dist/`, then pre-render the landing page (see below)    |
| `npm run preview`   | Serve the production build locally                                            |

The production build is a static site: the contents of `dist/` can be hosted on any static host. No backend is needed.

### Pre-rendering

`npm run build` runs three steps: the normal Vite build, an SSR build of `src/prerender.tsx`, and `scripts/prerender.mjs`, which renders the landing page to HTML and writes it into `dist/index.html` together with JSON-LD structured data. Search engines, AI crawlers and link previews therefore see the real content without running JavaScript. In the browser, `src/main.tsx` hydrates that markup in place (a shared card link renders fresh instead). Anything rendered on the landing page must give the same markup on the server and on first render in the browser, so read browser-only values such as `navigator` in an effect, not during render.

## SEO files

`public/` contains `robots.txt` (allows all crawlers), `sitemap.xml`, `llms.txt` (a plain summary for AI systems), `og.png` (the 1200×630 link preview, drawn from the made-up sample), the web manifest and icons. Titles, descriptions, Open Graph tags and the canonical URL are in `index.html`. The landing page's questions section and its FAQ structured data both come from `src/features/seo/faq.ts`.

## Deployment

The live site is hosted on [Vercel](https://vercel.com) at https://duologue-app.vercel.app. The GitHub repo is connected to the Vercel project, so:

- every push to `main` builds and deploys to production automatically;
- pushes to other branches get their own preview URL.

Build settings live in `vercel.json` (Vite, `npm run build`, output `dist/`, caching and security headers, and a permanent redirect from the old `duologue-gilt.vercel.app` address). `.vercelignore` keeps chat exports and local files from ever being uploaded (with exceptions for the two public `.txt` files crawlers read). To deploy by hand from your machine: `npx vercel@latest deploy --prod`.

## Getting a chat export

**Android:** open the chat → ⋮ menu → More → Export chat → **Without media**.
**iPhone:** open the chat → tap the contact's name → Export Chat → **Without Media**.

Save or send yourself the `.txt` file (unzip it first if your phone produced a `.zip`), then open it in Duologue.

For media by type (photos, voice notes, stickers…), export from an iPhone, or on Android choose **Include media** and open the `.txt` from inside the download. Android "Without media" exports write every attachment as "Media omitted", so only totals are available.

### Supported formats

- Android (`date, time - Name: message`) and iPhone (`[date, time] Name: message`) exports
- 12-hour and 24-hour clocks, including spellings such as `p. m.`
- Day-first and month-first dates. The order is detected from the data; if every date could be read either way, the app asks rather than guessing.
- Multi-line messages, system notices, emoji and other Unicode
- Placeholders (deleted messages, omitted media, edits, missed calls, polls, locations, the encryption notice) in English, Spanish, Portuguese, German, French, Italian, Dutch, Indonesian, Turkish and Russian exports. In other languages they count as ordinary text.
- Group chats: you choose which two people to compare
- Files up to 200 MB

Timestamps are read exactly as written in the export (the phone's local time) and are never shifted to your current timezone.

## Project structure

```
src/
  features/
    parser/        Export parsing, date-order detection, placeholder languages, media types
    analytics/     All statistics (rhythm, replies, waiting, voices, emoji, awards, timeline, trends, periods)
    explore/       Message search, word trends and period stats
    story/         Story screens, recap image and card links
    compare/       Analysing a saved chat for the side-by-side comparison
    persistence/   Opt-in IndexedDB storage for saved chats
    sample/        The made-up sample chat (seeded, so everyone sees the same one)
    emoji/         Fluent Emoji lookup
    seo/           Landing page questions (also used for structured data)
  workers/         Web Worker that parses and analyses off the main thread
  state/           App state and flow (landing → upload → processing → dashboard)
  components/      UI: charts (ECharts), dashboard chapters, story, upload, landing, shared controls
  pages/           Top-level pages (landing, upload, dashboard, compare, shared card)
  prerender.tsx    Server render of the landing page for the build
  utils/           Time and formatting helpers (all UTC-based)
scripts/           Build-time pre-render
public/            Static files: emoji artwork, icons, SEO files
tests/             Unit tests (parser, analytics, languages, periods, trends, links, sample)
docs/              Design spec and implementation notes
```

## Tests

Unit tests use small hand-written fixtures and the made-up sample chat, and need no real data. Two extra suites (`tests/parser.test.ts` → "sample export integration", and `tests/sample.analytics.test.ts`) cross-check the parser and analytics against the real export the app was developed with. That file is private and not in the repository, so these suites are skipped on a fresh clone. They are written for that specific export (Android, 12-hour, month-first), so they are not a generic harness for other chats.

Chat exports are listed in `.gitignore` (`WhatsApp Chat with *.txt`) so a real conversation is never committed by accident.

## Tech

React 18, TypeScript, Vite, Tailwind CSS v4, ECharts, TanStack Virtual, Lucide icons, `@vercel/analytics`, a self-hosted variable font (Archivo, using its width axis for display type), and self-hosted [Fluent Emoji 3D](https://github.com/microsoft/fluentui-emoji) artwork by Microsoft (MIT licence, see `public/emoji/LICENSE.txt`).

## License

[MIT](LICENSE). The Fluent Emoji artwork keeps its own MIT license, in `public/emoji/LICENSE.txt`.
