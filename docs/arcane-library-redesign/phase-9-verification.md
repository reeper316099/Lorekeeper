# Phase 9: Verification and Parity Map sign-off

Branch `arcane-library`. I went through all 57 rows of the [Feature Parity Map](FEATURE-PARITY-MAP.md) in the running app and recorded, row by row, what I actually ran. **31 rows ran and passed, 21 ran in part, 5 were not run.** Nothing I ran behaved differently from before the redesign.

## Summary

- New permanent spec `e2e/parity.spec.ts` (8 tests) drives the real UI against the Go server with invented fixtures. It covers the shell, dashboard, library, drawer, quick add, palette, managers, import, backups and settings, plus layout and CSP.
- The full suite passes: 15 of 15, plus 3 opt-in specs skipped. One run of the full suite failed `links.spec.ts` once; I could not reproduce it (see Problems).
- No page-level horizontal scroll at 375, 768, 1024 and 2560 px, on all 7 screens, in both themes.
- The production CSP is unchanged, and the app made no request outside its own origin during the run.
- Five rows were **not run** because they need the native Wails shell or the live AniList network. For those, the diff against `main` shows only copy and presentation changes (listed below).
- No app code changed in this phase. The only new files are tests and docs.

## What changed

- `e2e/parity.spec.ts` (new, runs by default).
- `e2e/appearance.spec.ts`: one more test, that the OS reduce-motion preference hides the ambient flicker even while its switch is on (this closes a gap I flagged in Phase 8).
- `FEATURE-PARITY-MAP.md`: every row now carries a status (see its key).
- `README.md` (this folder): the index now lists Phases 4 to 9; it had stopped at Phase 3.

## Evidence

Parity Map results by group (full row list in the map):

| Group                           | Ran | Partly | Not run |
| ------------------------------- | --- | ------ | ------- |
| Shell (S1 to S13)               | 10  | 1      | 2       |
| Dashboard (D1 to D6)            | 4   | 2      | 0       |
| Library (L1 to L12)             | 7   | 5      | 0       |
| Drawer, add, palette (T1 to T9) | 4   | 4      | 1       |
| Managers (M1, M2)               | 0   | 2      | 0       |
| Import and backups (I1 to I4)   | 1   | 3      | 0       |
| AniList (A1 to A3)              | 1   | 0      | 2       |
| Settings (G1 to G4)             | 0   | 4      | 0       |
| Cross-cutting (X1 to X4)        | 4   | 0      | 0       |

What "partly" means, row by row:

- **S5**: Dark, Light and System switch the page theme and follow the OS setting. The native title-bar call (`bridge.setTheme`) is a stub in the browser e2e, so it was not exercised.
- **D4**: every chart card is present with its title. I did not click the "Goes with…" links or each chart's filter links. **D5**: I opened a title from Recently updated; I did not open Highest rated, Backlog or Needs a decision.
- **L5**: the column chooser hides and restores a column. Automatic column dropping by width was not checked on its own (the 375 to 2560 px sweep shows no overflow). **L6**: the Status filter, its chip and Clear ran; Category, Tags, Exclude and the More filters were not. **L10**: J, K, X, F and E ran; the `+` and `-` keys did not. **L11**: Add tag and Set status ran, Delete opens its confirm and Cancel works; Move to category was checked for presence only and Delete was not confirmed. **L12**: the generated cover fallback ran; `coverUrl`, `remoteImageUrl` and the desktop image proxy did not.
- **T2**: title, favourite, stepper and section headings ran; the other fields were not edited. **T3**: add and remove a tag ran; autocomplete did not. **T6**: the Activity heading is present; entries were not inspected. **T9**: title search and "Go to Settings" ran; the other commands were not.
- **M1**: add, duplicate refused, rename, reorder click, delete an empty category, and the move-to modal for a category with titles (cancelled). Recolour and the count link did not run. **M2**: Merge and Swap suggestions are present, the filter works, selecting two tags shows the merge control. Rename, hide, the merge itself and open in Library did not run.
- **I2**: column mapping, sheet include, merge policy and Undo import ran. Unknown-status mapping and the warning list contents were not checked. **I3**: the `.csv` download ran; xlsx, the backup zip and templates did not. **I4**: Back up now, the list, and the Restore confirm (cancelled). An actual restore did not run.
- **G1**: accent, density and theme persist across a reload; the custom colour picker and default library were not changed. **G2**: field labels and a status label (save bar and Discard) ran; score labels did not. **G3**: the data-folder change dialog opens and cancels; the Clear AniList cache button is disabled while the cache is empty, so its modal never opened; the backup retention setting was not changed. **G4**: route, accent, density and view persist; theme, sidebar, columns and filters were not individually checked after a reload.

Not run, with the diff against `main` for each:

- **S9** (native menu): `onMenu` is a no-op in the e2e bridge. `App.tsx` changed only to set the new `data-plain`/`data-ambient` attributes and mount the ornament sprite; the menu handlers are untouched.
- **S13** (error boundary, offline): not triggered. `ui/States.tsx` changed by 2 lines (a class name and copy).
- **T5** (AniList panel in the drawer), **A2** (match job), **A3** (account import): need the live AniList service. `AniList.tsx` changed by one line (a description string). The drawer's AniList section was seen to render; its lookups were not run.

Layout and CSP (X3, X4), measured in `parity.spec.ts`:

- At 375, 768, 1024 and 2560 px, in Dark and Light, on all 7 screens, neither the document nor any page container overflowed. I proved the detector works by injecting a 3000 px element at 375 px: it reported overflow.
- Every network request stayed on the app's own origin (no CDN fonts or textures). The page's CSP meta tag still has `script-src 'self'` and `font-src 'self' data:`, and no CSP violation reached the console.

Screens I had never opened by eye, now viewed (dark theme, invented data): the phone menu, the shortcuts dialog, the command palette, Add a title, and the dashboard. All read well. The "stray sparkline stroke" under Total titles is the 30-day updates sparkline; the demo data has 0 updates this month, so it draws flat. Correct, not a bug.

Perf (single run, same machine): first contentful paint 44 ms, dashboard ready 69 ms, dashboard to library rows 80 ms, JS heap 18.4 MB. Bundle unchanged from Phase 8 (CSS 87.8 kB, JS 150.3 kB, fonts 133 kB).

### Contrast report

Contrast is checked by script, not by eye: `apps/web/src/styles/tokens.test.ts` and `apps/web/src/lib/accent.test.ts` (both in the 91 unit tests, all passing), plus axe in the e2e suite.

- Text, secondary and muted text on `--bg`, `--surface`, `--elevated` and `--hover`, in both themes: at least 4.5:1.
- Input borders and `--border-strong`: at least 3:1.
- Button text: primary (both ends of the gradient), wax and the cream on the wax hover colour, and `--on-secondary`: at least 4.5:1.
- Leather rail and wood bar: text, muted and accent text on them, both themes.
- Status inks (success, warning, danger, info, violet) on their tinted chips, both themes.
- **Text over textures**: the grain is modelled at its worst case (6% toward the text colour) for 11 text and surface pairs per theme, including the rail and wood bar. All pass.
- Custom accents: the ink clamp is tested on 18 accents (including black, white, yellow, cyan and a near-white pink) in both themes; every result is at least 4.5:1. A live check with white, black, yellow and navy accents gave clamped inks.
- axe WCAG 2.1 AA: 0 violations on every screen in both themes, and on Settings, Dashboard and Library with Plain reading on.

Known limit: contrast over the real rendered texture was computed from token values, not sampled from screenshot pixels, and an accent used as a fill against a surface (3:1) was not checked for arbitrary custom accents.

## Checks run

- Prettier (whole repo): ran and passed.
- Typecheck: ran and passed, 0 errors.
- Lint plus design check: ran and passed.
- Unit tests: ran and passed, 91 of 91.
- Go tests with `-count=1` (no cache): ran and passed, every package.
- Production build: ran and passed, no warnings.
- End-to-end: ran and passed on the last two full runs, 15 of 15 each, 3 opt-in specs skipped. One earlier full run had one failure (see Problems).
- Perf spec: ran and passed (single run).
- Capture spec: ran and passed, 42 images (21 per theme). I looked at five of them, as listed above.
- OS reduce-motion hides the ambient flicker: ran and passed (new test).
- Wails webviews (WKWebView, WebView2, WebKitGTK): **not run**. I have never run the redesigned UI inside a Wails window.
- CPU cost of the ambient flicker: **not measured**.
- CI on `main` and the `go-v0.2.0` release builds: **not checked**.

## Parity Map

57 rows: 31 ran (☑), 21 partly run (◐), 5 not run (▢). See the map's key. I used ☑ only for rows where every listed behaviour ran.

## Decisions

- I wrote the sign-off as a permanent spec rather than a throwaway script, so a future change can be checked against the same rows.
- Rows that could not run in Chromium are marked not run, not ticked. Ticking them on the strength of "the code did not change much" would have been a claim I had not tested.
- I did not widen the spec to chase every partly-run row (for example every filter). The remaining parts of those rows are in code the redesign did not touch behaviourally, but I have not run them.

## Problems and risks

- **One unexplained flake.** In the first full e2e run of this phase, `links.spec.ts` failed. It then passed 4 of 4 alone and 2 of 2 in later full runs. I did not capture the error text, so I do not know the cause. It passed in the Phase 8 runs, and nothing in `Drawer.tsx` changed in this phase.
- **Theme and accent race (unchanged).** Changing theme and then accent within a moment can flip the theme back, because Settings re-syncs from the server's saved copy while a save is in flight. Seen only in a scripted test; you chose to leave it.
- The Playwright Chromium cache was wiped again partway through; I reinstalled it with `npx playwright install chromium` (the same step you approved earlier).
- Wails webviews are still untested, and that is the biggest open risk: fonts, `color-mix`, `oklab` and the fixed full-window lamp layer have only run in Chromium.

## Approval List updates

No change. A4 (global Ledger), A5 (customisable Atrium) and A8 (component gallery) stay closed as "not built" unless you say otherwise.

## Needs from me

- "Go" for Phase 10 (docs, `DESIGN.md`, changelog).
- Whether you want me to run the five unexercised rows another way (for example, a manual pass in the built desktop app, which only you can do).

## Next phase

Phase 10: documentation. A `DESIGN.md` describing the materials, tokens, switches and checks; a changelog entry; README touch-ups. Then I give you the push commands.
