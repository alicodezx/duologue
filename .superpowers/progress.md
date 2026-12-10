# SDD ledger — plan: docs/superpowers/plans/2026-12-10-duologue.md
Ruling: no git commits — folder is not a repo and user did not ask for commits — cost: no per-task history.
Ruling: final review is a self-review (subagent spawn avoided per harness cost guidance).
Task 1: complete (tests: npx vitest run tests/dateDetection.test.ts → 26 passed)
Task 1: Ruling: single-date test changed from [5,5,24] to [3,4,24] for ambiguity; equal day/month is unambiguous — cost: none
Task 2: complete (tests: npx vitest run → 41 passed)
Task 2: Ruling: lone CR inside a message body is a line break (6 sample messages contain bare \r) — cost: body line counts differ from naive \n splits
Task 3: complete (tests: npx vitest run → 58 passed)
Task 4: complete (same run). Ruling: replies within 1m/5m/1h/24h are measured over all handovers incl. across sessions, mean/median over in-session replies only — a 24h share over in-session replies would trivially be 100% — cost: two populations to explain in UI
Task 4: Ruling: turns break at session boundaries — a message after a long gap is a new conversation, not part of the previous turn — cost: none
Task 4: Ruling: phrases only from messages ≤40 tokens — long pastes dominated phrases and cost time — cost: phrases in long messages ignored
Perf: sample (33k msgs) parse ~250ms, analyse ~850ms in worker

## Task 9 — browser verification (done 2026-12-10)
- Desktop 1440 light + dark, mobile 375: all 9 chapters screenshotted; 0 console errors; 0 horizontal overflow.
- Fixes from review: mobile grid overflow (416px), strip follows active chapter, gap selector on mobile, context panel scrolls into view on mobile,
  anchor offset under sticky strip, timeline spine alignment, emoji rate per 100 msgs, "<0.1%" for tiny shares, durations drop zero units,
  Voices rows scale per row, "jan" removed from affection words (ambiguous with January), monthly chart shift markers, replies lede compares p90 when medians tie.
- Flows verified in browser: sample (≈2.6s to dashboard), iOS 24h D/M/Y, 3-person group → pair picker, ambiguous dates → picker, non-WhatsApp file → explanation, clear.
- ECharts split into lazy 'charts' chunk (tree-shaken, ~200 kB gzip).
- Final: 74/74 tests, tsc clean, build clean. Privacy grep: no console, no network, no external URLs, no sample names.
Final review: self-review (no subagent tool)
