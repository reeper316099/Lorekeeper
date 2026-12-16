# Phase 1: Safety net

Branch: `arcane-library`. Approved at the Phase 0 gate: keep the accent setting (swatches recolour the brass accent only), keep responsive layout down to 375 px, build the Ex Libris screen (A3), plus the housekeeping items A9 and A10.

## Summary

- Existing coverage was already strong (42 unit tests, 5 e2e specs with an axe WCAG 2.1 AA audit in both themes), so no new behaviour tests were needed. I added **measurement and evidence tooling** instead.
- `npm run capture` photographs **every screen** (42 images) from the synthetic fixtures: both themes, desktop and 375 px phone, plus overlays and empty states. This closes the Phase 0 gap.
- `npm run perf` records a startup baseline (first paint, dashboard ready, library rows, heap).
- `scratch/` and `reference/` are now gitignored, as the style prompt assumes.
- No app source file changed.

## What changed

| File                            | Change                                                                                                                                             |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `e2e/capture-all.spec.ts` (new) | Opt-in (`CAPTURE=1`). Writes `{dark,light}-<screen>.png` to `CAPTURE_DIR` (default `scratch/captures/current`). Never writes to `docs/screenshots` |
| `e2e/perf.spec.ts` (new)        | Opt-in (`PERF=1`). Reloads 9 times and prints medians. Never gates CI                                                                              |
| `package.json`                  | Scripts `capture` and `perf`                                                                                                                       |
| `.gitignore`                    | `scratch/` and `reference/`                                                                                                                        |

Both new specs skip unless their env var is set, so `npm run e2e` still runs the same 5 tests (now reports 3 skipped, up from 1).

## Evidence

- Before set: 42 screenshots in `scratch/captures/before/` (7.6 MB, kept local and gitignored to avoid bloating the repo). Each theme has: welcome, library-empty, dashboard, library-table, library-cards, library-filter-open, drawer, library-bulk, quick-add, palette, help, categories, tags, import-export, anilist-review, anilist-import, settings, and at 375 px: phone-dashboard, phone-library, phone-drawer, phone-menu.
- I opened two of them (dark palette, light phone menu) to confirm they show invented titles only.
- The 8 screenshots committed in Phase 0 remain in `before/`.
- Regenerate any time: `CAPTURE_DIR=scratch/captures/after npm run capture`.

## Checks run

| Check           | Result                                                        |
| --------------- | ------------------------------------------------------------- |
| typecheck       | ran and passed (0 errors)                                     |
| lint            | ran and passed (0 errors, 0 warnings)                         |
| unit tests      | ran and passed (42 / 42)                                      |
| e2e             | ran and passed (5 passed, 3 skipped = the three opt-in specs) |
| capture spec    | ran and passed (42 images, 32 s)                              |
| perf spec       | ran and passed, 3 runs of 9 reloads                           |
| Go tests, build | unchanged since Phase 0, not re-run (no app or Go change)     |

## Startup baseline (Chromium headless, this Mac, Go server, 114 synthetic titles)

Three runs, each the median of 9 reloads:

| Metric                                   | Run 1 | Run 2 | Run 3 |
| ---------------------------------------- | ----- | ----- | ----- |
| First contentful paint                   | 60 ms | 56 ms | 60 ms |
| Dashboard ready ("Total titles" visible) | 91 ms | 76 ms | 84 ms |
| Dashboard to library rows                | 76 ms | 78 ms | 80 ms |

Heap after opening the Library was about 16 to 17 MB in the earlier runs. Budget for the redesign: stay within about +20% of these numbers, and the JS stays at 541 kB or less. These are Chromium numbers on a fast machine with a local server; they say nothing about the Wails webviews.

## Parity Map

No rows ticked (no app change). 57 rows open.

## Decisions

- Kept captures out of git: 7.6 MB per set, regenerated on demand. The reports link the command instead.
- Made the specs opt-in so CI time and flakiness don't change.
- The perf numbers are medians of repeated reloads, and I show all three runs because single runs vary by about 15 ms.

## Problems and risks

- First perf version reported FCP 0 ms (the paint entry wasn't ready) and the first dashboard wait hung, because the last route is persisted across reloads. Both fixed in the spec.
- Still untested: the real Wails webviews (WebView2, WKWebView, WebKitGTK). I will say so in every later report.
- Font and texture weight is unknown until the Phase 2 mockups.

## Approval List updates

Approved: A3 (Ex Libris), A9 (.gitignore), A10 (capture spec). Still open: A1 Plain reading, A2 ambient toggle, A4 Ledger, A5 customisable Atrium, A7 font packages, A8 gallery. A6 (sound) stays dropped.

## Needs from me

1. Phase 2 question, so you can answer early: should I **draw the hero art in SVG** (my default, original and tiny), or will you supply art?
2. Any preference among the three directions before I start: Candlelit Reading Room, Scriptorium, Observatory Stacks (I'll build all three anyway).

## Next phase

Phase 2: three standalone HTML mockups in `scratch/arcane/` (Atrium, shelf, Reading Desk, dark and light), with contrast numbers, font sizes and a recommendation. **Waiting for "go".**
