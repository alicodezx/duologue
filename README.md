# Duologue

Private analytics for a WhatsApp conversation between two people. Drop in a chat export and get an editorial-style read of it: when you talk, how fast you each reply, how you each write, your emoji, a set of awards, a timeline of notable moments, and a searchable archive.

**Live: [duologue-app.vercel.app](https://duologue-app.vercel.app)**

**Everything runs in your browser.** The file is parsed and analysed in a Web Worker on your device. Nothing is uploaded, logged or sent anywhere, and nothing is saved unless you tick "Keep on this device" (which stores it in this browser's IndexedDB, and can be cleared at any time).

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

| Command             | What it does                                         |
| ------------------- | ---------------------------------------------------- |
| `npm run dev`       | Start the dev server with hot reload                 |
| `npm test`          | Run the test suite (Vitest)                          |
| `npm run typecheck` | Type-check the project without building              |
| `npm run build`     | Type-check and build a production bundle to `dist/`  |
| `npm run preview`   | Serve the production build locally                   |

The production build is a static site: the contents of `dist/` can be hosted on any static host. No backend is needed.

## Deployment

The live site is hosted on [Vercel](https://vercel.com) at https://duologue-app.vercel.app. The GitHub repo is connected to the Vercel project, so:

- every push to `main` builds and deploys to production automatically;
- pushes to other branches get their own preview URL.

Build settings live in `vercel.json` (Vite, `npm run build`, output `dist/`, plus caching and security headers). `.vercelignore` keeps chat exports and local files from ever being uploaded. To deploy by hand from your machine: `npx vercel@latest deploy --prod`.

## Getting a chat export

**Android:** open the chat → ⋮ menu → More → Export chat → **Without media**.
**iPhone:** open the chat → tap the contact's name → Export Chat → **Without Media**.

Save or send yourself the `.txt` file (unzip it first if your phone produced a `.zip`), then open it in Duologue.

### Supported formats

- Android (`date, time - Name: message`) and iPhone (`[date, time] Name: message`) exports
- 12-hour and 24-hour clocks
- Day-first and month-first dates. The order is detected from the data; if every date could be read either way, the app asks rather than guessing.
- Multi-line messages, system notices, media/deleted/edited placeholders, emoji and other Unicode
- Group chats: you choose which two people to compare
- Files up to 200 MB

Timestamps are read exactly as written in the export (the phone's local time) and are never shifted to your current timezone.

## Project structure

```
src/
  features/
    parser/        WhatsApp export parsing and date-order detection
    analytics/     All statistics (rhythm, replies, voices, emoji, awards, timeline)
    explore/       Message search and period stats
    persistence/   Opt-in IndexedDB storage
  workers/         Web Worker that parses and analyses off the main thread
  state/           App state and flow (landing → upload → processing → dashboard)
  components/      UI: charts (ECharts), dashboard chapters, upload, landing
  pages/           Top-level pages
  utils/           Time and formatting helpers (all UTC-based)
tests/             Parser and analytics tests
docs/              Design spec and implementation plan
```

## Tests

Unit tests use small hand-written fixtures and need no real data. Two extra suites (`tests/parser.test.ts` → "sample export integration", and `tests/sample.analytics.test.ts`) cross-check the parser and analytics against the real export the app was developed with. That file is private and not in the repository, so these suites are skipped on a fresh clone. They are written for that specific export (Android, 12-hour, month-first), so they are not a generic harness for other chats.

Chat exports are listed in `.gitignore` (`WhatsApp Chat with *.txt`) so a real conversation is never committed by accident.

## Tech

React 18, TypeScript, Vite, Tailwind CSS v4, ECharts, TanStack Virtual, Lucide icons, a self-hosted variable font (Archivo, using its width axis for display type), and self-hosted [Fluent Emoji 3D](https://github.com/microsoft/fluentui-emoji) artwork by Microsoft (MIT licence, see `public/emoji/LICENSE.txt`). There are no third-party requests at runtime, and a Content Security Policy is set in `index.html`. The live site counts anonymous page visits with [Vercel Web Analytics](https://vercel.com/docs/analytics) (no cookies, sent to the site's own `/_vercel/insights` path, page path only), and never anything from a chat: messages are processed in the browser and never sent anywhere.
