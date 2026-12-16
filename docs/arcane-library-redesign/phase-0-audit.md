# Phase 0: Audit, mood study, metaphor map

Branch: `arcane-library` (cut from `main` at `be85cb1`, release 0.2.0). Only files under `docs/arcane-library-redesign/` were added. No app file was touched.

## Summary

- Lorekeeper is a good fit for this style: libraries become **wings**, categories **shelves**, titles **volumes**, tags the **subject index**. The full table is in [METAPHOR-MAP.md](METAPHOR-MAP.md).
- The baseline is green and well covered: typecheck, lint, 42 unit tests (24 are token contrast pairs), Go tests, build and 5 end-to-end tests (including an axe WCAG 2.1 AA audit of every screen in both themes). That is a good safety net, so Phase 1 can be small.
- The redesign has to stay inside a hard contract: 57 features in [FEATURE-PARITY-MAP.md](FEATURE-PARITY-MAP.md), plus the accessible names the e2e specs look up. Plain labels stay plain, which matches §4.2 principle 9.
- Two things in the prompt don't exist in the app today: a global **Ledger** screen and an **Ex Libris** (About) screen. Both go on the Approval List.
- No mood-board folder exists (`reference/arcane-moodboard/` is absent), so §4 is used as written.

## What changed

New files only:

- `docs/arcane-library-redesign/README.md` (index)
- `docs/arcane-library-redesign/phase-0-audit.md` (this report)
- `docs/arcane-library-redesign/METAPHOR-MAP.md`
- `docs/arcane-library-redesign/FEATURE-PARITY-MAP.md`
- `docs/arcane-library-redesign/before/*.png` (8 "before" screenshots)

## Evidence

Before screenshots come from the repo's own Playwright script (`e2e/screenshots.spec.ts`) using the synthetic fixtures only, so every title is invented. They are in `before/`: dashboard dark and light, library table, library cards dark and light, detail drawer, import wizard, tag cleanup. The script writes into `docs/screenshots/` (tracked README images), so I copied the output and restored those files; the README images are unchanged.

Not yet captured: AniList, Settings, Categories, palette, quick add, help, empty and error states, 375 px width. That is a gap against §3 ("capture before shots of every screen"). I propose closing it in Phase 1 by extending the screenshot script (a test-tooling change, so I'm asking first, see Needs from me).

## Checks run (baseline, on `main` at the start of this phase)

| Check                                                   | Result                                                                                                                                |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                                     | ran and passed (0 errors)                                                                                                             |
| `npm run lint`                                          | ran and passed (0 errors, 0 warnings)                                                                                                 |
| `npm test` (Vitest)                                     | ran and passed: 42 / 42, 3 files                                                                                                      |
| `go test ./...`                                         | ran and passed (all packages `ok`; 4 packages have no tests)                                                                          |
| `npm run build -w apps/web`                             | ran and passed, no warnings                                                                                                           |
| `npm run build:e2e` + `npm run e2e`                     | ran and passed: 5 passed, 1 skipped (the opt-in screenshot spec)                                                                      |
| Screenshot spec (`SCREENSHOTS=1`)                       | ran and passed (used for the before shots)                                                                                            |
| Contrast                                                | covered: `tokens.test.ts` (24 pairs) and axe in both themes. Text over textures is **not** covered yet, because there are no textures |
| Keyboard, reduced motion                                | covered by the e2e `a11y` keyboard test                                                                                               |
| Startup time, first paint                               | **not run.** No benchmark exists. Proposed for Phase 1                                                                                |
| Wails desktop webviews (WebView2, WKWebView, WebKitGTK) | **not run.** All automated checks use Chromium. CI builds the desktop app on all three OSes but doesn't screenshot it                 |

Bundle baseline (production build, `apps/web/dist`):

| Asset                                                                              | Size             | Gzip             |
| ---------------------------------------------------------------------------------- | ---------------- | ---------------- |
| `index` JS                                                                         | 143.2 kB         | 40.4 kB          |
| `vendor` JS                                                                        | 179.7 kB         | 53.1 kB          |
| `react` JS                                                                         | 218.8 kB         | 68.3 kB          |
| CSS (app + fonts)                                                                  | 82.1 kB + 3.0 kB | 14.6 kB + 0.7 kB |
| Fonts: 10 `.woff2` (Inter + Bricolage Grotesque variable, Latin and other scripts) | 300 kB           | n/a              |
| Whole `dist/` including source maps                                                | 3.3 MB           | n/a              |

## Audit

### Stack and styling approach

- React 19 + TypeScript, Vite 8, no router (a Zustand `route` field picks the screen), TanStack Query and Virtual, Go + Wails v2 desktop shell. Minimum window 1000×680, but the UI is responsive down to 375 px because the same build is served to a browser.
- Plain global CSS in five files (`tokens`, `base`, `components`, `shell`, `screens`), all driven by CSS variables. One `--brand` colour derives the palette. Strings live in the components (no i18n layer). Icons are `lucide-react`. A component kit in `components/ui/` already exists.
- This is the ideal starting point: re-skinning mostly means rewriting `tokens.css`, `base.css`, `components.css` and the screen CSS, plus structure in `Shell.tsx`, `Dashboard.tsx` and `Drawer.tsx`.

### Screens and states

18 screens/views, 13 flows and a feature list were documented in `docs/ui-overhaul/phase-1-audit.md`; the Parity Map restates the contract. States to restyle: loading skeletons, empty (library, tags, no matches, welcome), error (boundary, query error, offline), toasts, dialogs, drawer, palette, wizard steps, popovers, save bar.

### The 10 biggest gaps between today's UI and an arcane library

1. **It looks like a modern SaaS dashboard**: cool dark slate, orange gradient button, glass top bar. Nothing says "place".
2. **No material language.** Everything is one flat dark-panel material; there is no wood, leather, paper or brass role.
3. **Typography has no voice.** Bricolage Grotesque headings and Inter body are contemporary sans. Needs a display serif and a reading serif.
4. **The home screen is a stats board.** The Atrium should lead with what's on the desk, pinned volumes and the catalog. Favourites exist in the data but aren't surfaced on the dashboard.
5. **The Library is a data table first.** Covers are 28 px thumbnails; there is no shelf/spine presentation, and card view is a plain grid.
6. **The detail drawer is a form in a side panel.** It should read as an open volume with marginalia; wide windows have room for a two-page spread.
7. **Navigation is a standard icon-label list.** No library "map", no breadcrumb, no clear "return to the Atrium".
8. **Charts use neon status colours** (donut, bars, heatmap); they need the ink-and-brass treatment with direct labels.
9. **Empty and error states are generic** (icon + sentence). They have no scene or voice.
10. **No Plain reading fallback and no ornament system yet.** Effects will need off switches and webview fallbacks from day one; today's `backdrop-filter` glass already assumes a capable webview.

Accessibility red flags for this style: texture contrast (new), light-theme brass text (needs the darker `#8A6414`), and the decorative sprite needing `aria-hidden`. The existing axe and token tests will catch regressions.

## Metaphor Map

See [METAPHOR-MAP.md](METAPHOR-MAP.md). Row-by-row it maps to Parity rows, so no feature is orphaned.

## Which signature elements fit

| Element                                | Fit               | Notes                                                                                                                                                                                                                                                                                |
| -------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Atrium                                 | Yes               | Arched threshold, lamp, welcome line, doors to Library / Categories / Tags / Import / AniList / Settings, **On the desk** (the Continue shelf), **Pinned volumes** (favourites, an existing filter), **Recently shelved** (Recently updated), catalog search. All from existing data |
| Shelf view                             | Yes, strongly     | Card view becomes shelves of spines/covers, grouped by category (a presentation grouping of the same list), virtualised. Generated covers already exist (`Cover`) and become spine-and-cover art                                                                                     |
| Catalog (⌘K)                           | Yes               | The palette already searches titles and commands; restyle as a card catalog. Same shortcut                                                                                                                                                                                           |
| Reading Desk                           | Yes               | Drawer becomes the open volume; two-page spread over a width threshold; ribbon tabs; marginalia column                                                                                                                                                                               |
| Navigation map                         | Yes               | Rail of "spines", breadcrumb, Atrium home                                                                                                                                                                                                                                            |
| Ledger                                 | **Partly**        | Per-volume ledger entries only (the activity timeline). A global Ledger screen is new, so Approval List                                                                                                                                                                              |
| Workshop                               | Yes               | Settings, grouped as today                                                                                                                                                                                                                                                           |
| Ex Libris                              | **No, not today** | No About screen exists. Approval List                                                                                                                                                                                                                                                |
| Quiet scenes for empty, loading, error | Yes               |                                                                                                                                                                                                                                                                                      |

## How I'd fill the blank Brief lines

| Brief line     | My choice                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------- |
| App            | Lorekeeper: local-first tracker for manga, manhwa, manhua, anime and TV                               |
| Stack          | Go + Wails v2 + React/TS/Vite (plain CSS)                                                             |
| Main "things"  | Titles (volumes), categories (shelves), libraries Reading/Watching (wings), tags (index)              |
| Intensity      | **B, full Arcane Library**                                                                            |
| Light and dark | Dark "Candlelit Night" default, light "Daylit Reading Room", follow the OS (as today)                 |
| Must keep      | The accessible-name contract, the shortcuts, the accent setting (see Question 1). Nothing else visual |
| Must NOT do    | No heavy blur, no new big dependencies, no sound, no custom title bar                                 |
| Platforms      | Windows, macOS, Linux (Wails). I'd keep phone-width responsiveness, see Question 2                    |

## Approval List (nothing below gets built without a yes)

| #   | Item                                                                                                                 | Why it needs approval                                                                            |
| --- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| A1  | **Plain reading** switch in Settings, persisted                                                                      | New setting in `lorekeeper-ui` (new behaviour). Required by the spec, so I recommend yes         |
| A2  | **Ambient effects** toggle (candle flicker, motes), default off                                                      | New setting                                                                                      |
| A3  | **Ex Libris** (About) screen with version and licences                                                               | New screen. Also needs a version value exposed to the UI                                         |
| A4  | **Global Ledger** screen                                                                                             | New screen over existing activity data                                                           |
| A5  | **Customisable Atrium** that saves my layout                                                                         | New persisted behaviour                                                                          |
| A6  | Optional page-turn sound                                                                                             | New behaviour; "must not do" says no, so I'll skip it unless you ask                             |
| A7  | New npm packages for fonts (`@fontsource-variable/*` serif families)                                                 | New dependency (replaces the two current font packages). I'll show sizes and licences in Phase 2 |
| A8  | Dev-only component gallery route                                                                                     | Dev tooling; I'd exclude it from production builds                                               |
| A9  | Repo housekeeping: add `scratch/` and `reference/` to `.gitignore` (the prompt assumes they're ignored; they aren't) | Touches a repo config file                                                                       |
| A10 | Extending `e2e/screenshots.spec.ts` to cover every screen and both themes                                            | Test tooling change                                                                              |

## Decisions I made (and why)

- Created branch `arcane-library` so the redesign is isolated and revertable, as with the last overhaul.
- Kept the plain labels as the primary text everywhere and moved flavour to subtitles, because the e2e specs and the spec's own principle 9 both require it.
- Mapped "libraries → wings, categories → shelves", which gives the metaphor real structure instead of just decoration.

## Problems and risks

- **Webviews:** every automated check runs in Chromium. Textures, `mask`/`color-mix` and shadows can render differently in WKWebView and WebKitGTK. I can't test those here; Phase 9 will state what was and wasn't verified, and every effect will have a fallback.
- **Accent setting conflicts with a fixed brass palette.** See Question 1.
- **Reduced-motion e2e check** requires `.btn` transition under 1 ms; the new motion system must keep that.
- **Strict CSP** (`script-src 'self'; img-src 'self' data: blob:`; `style-src 'self' 'unsafe-inline'`): textures must be same-origin files or `data:` URIs. Fine, but no CDN anything.
- **Font weight budget:** current fonts are 300 kB. Two or three Latin-only subsets should be smaller, but the sizes are unmeasured until Phase 2.
- No bugs found in this phase.

## Needs from me (ranked, 3 questions)

1. **The accent colour setting.** Today Settings has 10 accent swatches plus a custom colour that recolours the whole app. The Arcane palette is brass on walnut. Removing the setting would break parity. My recommendation: keep it, but swatches recolour the **brass/primary** only (re-derived, with contrast clamped automatically), and rename the default swatches to metals and inks (brass, copper, verdigris, wax, …). Is that OK, or should the accent be fixed?
2. **Keep the layout responsive down to 375 px?** The brief says desktop only, but the app is served to browsers too and works on phones today. I recommend keeping it (no regression), with the spread and shelves collapsing to single column. OK?
3. **Approve A3 (Ex Libris) now?** I need a licence screen and `THIRD-PARTY-LICENSES.md` anyway for the new fonts. The other approvals (A1, A2, A4, A5) can wait until their phases.

## Next phase

Phase 1, the safety net. Because coverage is already good, I'd only (a) add a startup/first-paint measurement, (b) extend the screenshot script so I can capture every screen in both themes, and (c) add the two `.gitignore` lines. That needs your OK on A9 and A10.

**Waiting for "go".**
