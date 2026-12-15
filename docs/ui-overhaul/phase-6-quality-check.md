# Phase 6: Quality Check

**Status:** Complete
**Date:** 2026-12-15
**Branch:** ui-redesign

## Goal

Prove the redesign ships clean:

- The build has no warnings, and the app logs no console errors or warnings.
- Every flow works.
- Both themes and every screen size look right.
- Contrast and keyboard access meet WCAG 2.1 AA.

Anything found gets fixed before the final summary.

## What I Did

1. Ran every automated check the repo has: Prettier, TypeScript, ESLint, the Vitest unit tests (including the token contrast test), the Go test suite, the production build and the Playwright end-to-end suite (with the axe WCAG 2.1 AA audit of every screen in both themes).
2. Fixed the last build warning (the 541 kB single JavaScript chunk) by splitting vendor code.
3. Reloaded the dev build, then visited every route and every overlay and read the console.
4. Scanned every route for horizontal overflow at 375, 768, 1024 and 2560px wide, and looked at the screens in both themes.
5. Tested the keyboard paths the new design added (mobile menu, tabs, palette, drawer, quick-add validation) on top of the e2e keyboard test.
6. Fixed what came up (listed under Problems).

## Checklist

### Build and code health

| Check                     | How                                                | Result                                                                                                                  |
| ------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Formatting                | `npx prettier --check .`                           | ✅ All files formatted                                                                                                  |
| Types                     | `npm run typecheck`                                | ✅ 0 errors                                                                                                             |
| Lint                      | `npm run lint`                                     | ✅ 0 errors, 0 warnings                                                                                                 |
| Unit tests                | `npm test`                                         | ✅ 42 / 42 passed (24 of them are token contrast pairs)                                                                 |
| Go tests                  | `go test ./...`                                    | ✅ All packages ok                                                                                                      |
| Production build          | `npm run build -w apps/web`                        | ✅ No warnings. JS is now `index` 143 kB, `vendor` 180 kB and `react` 219 kB (was one 541 kB chunk with a size warning) |
| Desktop e2e build         | `npm run build:e2e`                                | ✅ Built, no warnings                                                                                                   |
| No spreadsheets committed | the repo's pre-commit `check-no-spreadsheets` hook | ✅ ok on every commit                                                                                                   |

### Console

| Check                                                                                                                 | Result                                                                               |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Fresh load, then every route (Dashboard, Library table and cards, Categories, Tags, Import/Export, AniList, Settings) | ✅ No errors, no warnings (only Vite's connect messages and React's DevTools notice) |
| Every overlay (detail drawer, command palette, quick add including validation, shortcuts help)                        | ✅ No errors, no warnings                                                            |
| React key warnings (HelpModal, audit #15)                                                                             | ✅ Gone (fixed in Phase 4)                                                           |

### Flows (each one clicked through)

| Flow                                                                                                   | Result                      |
| ------------------------------------------------------------------------------------------------------ | --------------------------- |
| First run → import workbook → open library (e2e `smoke`)                                               | ✅                          |
| Search, tag filter, clear filters (e2e `smoke`, plus active-filter chips by hand)                      | ✅                          |
| Progress +/− from a table row, the dashboard shelf and the drawer stepper                              | ✅                          |
| Export .xlsx (e2e `smoke`), restart keeps data (e2e `smoke`)                                           | ✅                          |
| Drawer: add, edit and remove links; notes save on blur (e2e `links`)                                   | ✅                          |
| Drawer: delete gives an Undo toast                                                                     | ✅                          |
| Bulk select → set status / add tag / move / delete with a confirmation modal                           | ✅                          |
| Column chooser + responsive column dropping                                                            | ✅                          |
| Table ↔ card view; J/K/E/X/F/± shortcuts (paused while a dialog is open)                               | ✅                          |
| Categories: add (duplicate name shows an inline error), rename, recolour, reorder, delete with move-to | ✅                          |
| Tags: filter, pick two → merge form, hide switch, suggestions Merge/Swap                               | ✅                          |
| Import wizard: all 5 steps, Undo import, Import another (e2e helper)                                   | ✅                          |
| Backups: Back up now, Restore via confirmation modal                                                   | ✅                          |
| AniList: tabs, queue empty state, account import form                                                  | ✅ (sync stays on hold, M8) |
| Settings: theme, accent, density, labels save bar (Discard and Save), change-folder modal              | ✅                          |
| Command palette: search titles, Go to AniList (new), theme switch, help                                | ✅                          |
| Quick add: N shortcut, empty-title validation, create → toast with Open                                | ✅                          |
| API unreachable → offline error state with Try again                                                   | ✅                          |

### Themes and sizes

| Check                                                       | Result                                                                 |
| ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| Dark theme, every screen                                    | ✅                                                                     |
| Light theme, every screen                                   | ✅                                                                     |
| System theme follows the OS and updates live                | ✅ (Phase 3; rechecked)                                                |
| 375px phone: no page-level horizontal overflow on any route | ✅ (the AniList queue tabs scroll inside their own strip, as designed) |
| 768px tablet                                                | ✅ No overflow, slide-over menu                                        |
| 1024px laptop                                               | ✅ No overflow, persistent sidebar, Library drops low-priority columns |
| 2560px ultrawide                                            | ✅ Content capped at 1280px and centred, no stretched lines            |
| Collapsed sidebar rail                                      | ✅ Icons only, labels kept for screen readers                          |

### Contrast (WCAG 2.1 AA)

| Check                                                                                                                        | Result                                                            |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Token pairs: text, secondary and muted text, brand text, status inks, borders, on-primary, in both themes (`tokens.test.ts`) | ✅ All ≥ 4.5:1 for text, ≥ 3:1 for UI                             |
| axe audit of every screen and overlay, dark (e2e `a11y`)                                                                     | ✅ 0 violations                                                   |
| axe audit of every screen and overlay, light (e2e `a11y`)                                                                    | ✅ 0 violations                                                   |
| Audit #6 (light "behind" stat 1.80:1, accent on light 3.2:1, borders ≈1.35:1)                                                | ✅ Fixed (warning ink, darkened primary text, 3:1 strong borders) |

### Keyboard and screen readers

| Check                                                                                                      | Result                                                     |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Skip link is the first Tab stop and moves focus to main (e2e)                                              | ✅                                                         |
| Palette, drawer, quick add: focus trapped, Escape closes, focus restored (e2e)                             | ✅                                                         |
| Mobile menu: focus moves in, Tab stays inside, Escape closes and returns focus to ☰, navigating closes it | ✅                                                         |
| Tabs (AniList): ← / → move and select                                                                      | ✅                                                         |
| Visible focus ring on every control (`--focus-ring`)                                                       | ✅                                                         |
| Icon-only buttons all have names (Close dialog, Close details, Move up, Remove link …, Delete view …)      | ✅                                                         |
| Accessible name contains the visible label (axe `label-content-name-mismatch`)                             | ✅ Fixed this phase                                        |
| Reduced motion turns transitions off (e2e)                                                                 | ✅                                                         |
| Windows high-contrast (forced colours) keeps borders and focus visible                                     | ✅ (`base.css` and `components.css` forced-colours blocks) |

## Files Created

- `docs/ui-overhaul/phase-6-quality-check.md`: this file.

## Files Modified

- `apps/web/vite.config.ts`: Rolldown `codeSplitting` groups (`react`, `vendor`) so no chunk is over 500 kB.
- `apps/web/src/styles/screens.css`: the drawer title field ends long titles with "…".
- These Phase 5 fixes also came out of this pass and are recorded there: `components/Shell.tsx` (theme toggle and collapse button names) and `styles/shell.css` (collapsed labels visually hidden instead of `display: none`).

## Key Decisions and Reasoning

- **Split vendor chunks instead of raising `chunkSizeWarningLimit`.** Raising the limit only hides the warning. Splitting React and the other dependencies from app code means an app-only update re-downloads 143 kB instead of 541 kB, and it works under the strict CSP (`script-src 'self'`) because all chunks are same-origin files.
- **The overflow scan ignores intentional scroll areas** (virtualised table, mapping tables, tag strips, tab strips). Those are designed to scroll. What matters is that the page itself never scrolls sideways.
- **The skipped e2e spec is skipped on purpose.** `screenshots.spec.ts` only runs when explicitly enabled; it captures marketing screenshots and is not a correctness test.

## Problems Hit and How They Were Solved

| Problem                                                                                                                      | Fix                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Build warning: "Some chunks are larger than 500 kB" (541 kB)                                                                 | Split `react` and `vendor` chunks with Rolldown `codeSplitting` groups                                                                    |
| axe `label-content-name-mismatch` on the sidebar theme toggle (`aria-label="Toggle theme"` vs visible "Dark theme · system") | Took off the `aria-label`; the visible text plus screen-reader-only ", switch to light" is now the name. Done during Phase 5 verification |
| Collapse button would read "Expand sidebar" while visibly saying "Collapse"                                                  | The label text now flips with the state                                                                                                   |
| Long titles in the drawer's title field were cut mid-word on phones                                                          | `text-overflow: ellipsis`                                                                                                                 |
| The Playwright browser cache was wiped by the system between runs                                                            | Reinstalled the same Chromium build; not a code problem                                                                                   |

## How to Verify This Phase

```bash
npx prettier --check . && npm run typecheck && npm run lint && npm test
```

```bash
go -C go test ./...
```

```bash
npm run build -w apps/web
```

```bash
npm run build:e2e && npm run e2e
```

The build output should show three JS chunks, all under 500 kB, and no `(!)` warning. The e2e run should show 5 passed, 1 skipped.

## What Comes Next

Phase 7 is the final summary: the "UI REDESIGN COMPLETE" report in chat and in `phase-7-final-summary.md`, plus a README that links all seven phases.
