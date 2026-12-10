# Duologue — Design

Date: 2026-12-10 · Status: approved by user

## Intent

A private, in-browser web app that turns a WhatsApp `.txt` export of a conversation between two people into an explorable data story: overview, habits, response timing, personality, emoji, awards, timeline and message search. It must feel personal and editorial, not like a template dashboard, and every number must be derived from parsed data.

## Goals / non-goals / anti-goals

- Goals: accurate parsing of Android + iOS exports (12h/24h, D/M vs M/D, multiline, system lines, placeholders); defensible statistics with transparent methodology; distinctive visual identity; fully client-side; handles 100k+ messages.
- Non-goals: accounts, backend, sharing service, AI interpretation, sentiment analysis, media analysis.
- Anti-goals: fabricated or interpretive insights ("he loves you"); silent misparses; generic card-grid dashboard; message content leaving the device or appearing in console logs.

## Constraints

- No existing code; sample `WhatsApp Chat with Preet.txt` in root (never hardcode its names/counts).
- Stack: React 18 + TypeScript + Vite + Tailwind v4, ECharts (tree-shaken `echarts/core`), `@tanstack/react-virtual`, Lucide icons, `@fontsource` fonts (self-hosted, no font CDN request), Vitest.
- No network calls with user data. Persistence: none by default; optional "remember on this device" (IndexedDB) with an explicit clear button.

## Approaches considered

1. **Single-page React app, parse + analyse in a Web Worker, ECharts** (chosen). Keeps the UI responsive on huge files, ECharts gives calendar heatmaps/canvas rendering.
2. React + Recharts on the main thread. Simpler, but Recharts has no heatmap/calendar and main-thread parsing of 30MB freezes the tab.
3. Static HTML + D3. Maximum control, but slower to build well and harder to keep maintainable.

## Format knowledge (from sample)

- Line: `M/D/YY, h:mm AM - Sender: body`. U+202F (or NBSP / space / none) before AM/PM.
- iOS variant: `[DD/MM/YYYY, HH:MM:SS] Sender: body`, often with U+200E marks.
- Continuation lines (1,097 in sample) contain colons and times; message boundaries only at full timestamp-prefix lines.
- System lines: no `Sender: ` part (pins, block/unblock, encryption notice, group events). "You" = exporter.
- Placeholders: `<Media omitted>`, `<attached: …>` (iOS), `image omitted` etc., `This message was deleted`, `You deleted this message`, `<View once voice message omitted>`, `<Video note omitted>`, `X.vcf (file attached)`, `null`, empty body; suffix `<This message was edited>`.

## Parser design (`src/features/parser`)

- `formats.ts`: candidate line-prefix grammars (Android dash, iOS bracket) with tolerant separators and invisible marks stripped.
- `dateDetection.ts`: collect raw date triples from all candidate header lines; decide order (DMY/MDY/YMD) by fields > 12, then by chronological monotonicity score; year 2-digit → 2000+. If ambiguous with no evidence → return `ambiguous` with a user-facing explanation and allow the user to choose.
- `whatsappParser.ts`: streaming line loop; header line starts a message; others append to previous body (or are counted as orphan lines before first header). Produces `Message { id, ts, sender|null, body, kind, edited }`. Kind: text, media, deleted, viewOnce, contact, location, poll, empty, system.
- Validation: < 5 recognised headers or < 50% of non-empty lines recognised → error with explanation.
- Participants: senders by count. >2 → group mode: user picks two; analysis filters to messages from those two (turns become their alternation, noted in methodology).

## Analytics design (`src/features/analytics`)

Pure functions over `Message[]` (time = local wall-clock as exported; no timezone conversion since exports carry none).

- **Sessions**: new session when gap since previous message ≥ `sessionGap` (default 6h, configurable: 1h/3h/6h/12h).
- **Turns**: consecutive messages from the same sender merged. Response = first message of a turn by B following a turn by A *within the same session*; response time = start of B's turn − last message of A's turn. Gaps across sessions are not responses. Median reported alongside mean; outliers beyond session gap are excluded by construction.
- **Initiator** = sender of first message of each session. **Last word** = sender of last message of each session.
- **Words**: Unicode-aware tokenisation (`\p{L}\p{N}`), text messages only; stop words (English + common Roman Urdu/Hindi) excluded from "top words" but shown toggleable.
- **Emoji**: `Intl.Segmenter` graphemes matched by `\p{Extended_Pictographic}`; combinations = ≥2 distinct emoji appearing in the same message.
- **Awards**: each with an explicit formula shown in UI (e.g. Night Owl = highest share of own messages between 00:00–04:59; Double Texter = highest share of turns with ≥3 messages). Ties / differences < 2% → "too close to call".
- **Timeline events**: first message, top months, peak day, longest sessions, longest silences (≥ 7 days), significant shifts (month volume vs trailing 3-month mean ≥ ±60% with min volume), latest message.

## Experience

- Landing → Upload (drop/pick, export instructions, validation) → Processing (real progress stages from worker) → (group: pick two) → Dashboard.
- Dashboard = long scroll of chapters with a left chapter rail (bottom sheet nav on mobile): Overview, Rhythm, Replies, Voices (personality), Emoji, Awards, Timeline, Explore. Header holds theme toggle, session-gap setting, "Clear conversation".
- Explore: keyword search, sender + date range filters, quick filters (links, media placeholders, longest, emoji, a word, a day), virtualised result list with "show context" (±3 messages).

## Visual system

- Concept: the duet. Two inks, mirrored about a centre spine (left = person A, right = person B), echoing chat bubbles.
- Colour (light): paper `#F1F2EE`, ink `#1A1C20`, rule `#D6D8D2`, muted text `#5B5F66`, person A cobalt `#2F5BEA`, person B marigold `#E3A21A` (text-safe B tone `#9A6A00`). Dark: paper `#15171B`, ink `#ECEDE8`, A `#7C9BFF`, B `#F2B94B`.
- Type: Young Serif (display, headlines, big numbers); Hanken Grotesk (UI, body), `font-variant-numeric: tabular-nums` for stats. Sentence case labels; no all-caps eyebrows.
- Layout: 12-col grid, max ~1200px; chapters vary composition (mirrored bars, big-number prose, full-bleed heatmap, award ledger list). Minimal radius (6px on interactive controls, 0–2px on data), no stacked shadows.
- Motion: one orchestrated hero moment; number counters on first view; user-triggered expansions only. `prefers-reduced-motion` respected.

## Left to the builder

Exact stop-word lists, chart detail styling, copy, mobile nav specifics, award copy text.
