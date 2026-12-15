# Phase 1: Audit the Current App

**Status:** Complete
**Date:** 2026-12-15
**Branch:** main (no app files changed; the `ui-redesign` branch is created in Phase 2 and these docs are committed there)

## Goal

Before changing any code, find out how the Lorekeeper UI is built and list every screen, flow and feature. Then rank its design problems so the redesign fixes real issues and doesn't break anything.

## What I Did

1. Read the web UI's build setup: `apps/web/package.json`, `apps/web/index.html`, `apps/web/vite.config.ts`, `apps/web/src/main.tsx` and `apps/web/src/App.tsx`.
2. Read the styling layer: `apps/web/src/styles/tokens.css` (104 lines) and `apps/web/src/styles/app.css` (1,358 lines).
3. Read every component in `apps/web/src/components/`, plus the UI store (`lib/store.ts`) and the native bridge (`lib/bridge.ts`, `lib/upload.ts`).
4. Counted inline `style={{…}}` objects per file, hard-coded hex colours, media queries and ARIA attributes.
5. Read the end-to-end specs (`e2e/smoke.spec.ts`, `e2e/a11y.spec.ts`, `e2e/helpers.ts`). They drive the UI by accessible name, so those names are a contract the redesign must keep.
6. Started the Go API (`go run -C go ./cmd/server`, with a throwaway data folder in the session scratchpad) and the Vite dev server (`npm run dev:web`). Then imported the invented workbooks `fixtures/synthetic/Reading_Tracker.xlsx` and `Watching_Tracker.xlsx` through the app's own import wizard. That gave 114 made-up titles in 16 categories.
7. Clicked through every screen at 1440×900 in dark mode: Dashboard, Library table, Library cards, detail drawer, command palette, Add title, Categories, Tags, AniList, Import wizard (all 5 steps) and Settings.
8. Repeated the key screens in light mode, then at 375×812 (phone).
9. Measured WCAG contrast for the main token pairs with a small Node script.
10. Read the console output and noted the bugs found along the way.

## Files Created

- `docs/ui-overhaul/README.md`: the index of every phase doc.
- `docs/ui-overhaul/phase-1-audit.md`: this file.

## Files Modified

- None in the repository.
- `.claude/launch.json` (local preview config, ignored by git): replaced the stale `api-perf` entry, which pointed at the deleted Node server (`packages/server/src/dev.ts`), with an `api` entry that runs the Go server. It only affects local previews.

---

## UI AUDIT

### Stack

| Layer       | What it is                                                                                                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework   | React 19 + TypeScript. Single page, no router: the `route` field in a Zustand store picks the screen.                                                                                       |
| Data        | TanStack Query v5 talks to the local Go API at `/api/v1`. Updates arrive from the server's event stream through `useServerEvents`.                                                          |
| Lists       | TanStack Virtual, used for the library table and card grid.                                                                                                                                 |
| State       | Zustand with `persist` (localStorage key `lorekeeper-ui`), which saves theme, accent, density, sidebar, route, view, columns and filters.                                                   |
| Styling     | Plain global CSS: `styles/tokens.css` (CSS variables, both themes) and `styles/app.css` (BEM-ish class names). No CSS modules, Tailwind or CSS-in-JS.                                       |
| Fonts       | `@fontsource-variable/inter` (body) and `@fontsource-variable/bricolage-grotesque` (headings), bundled locally.                                                                             |
| Icons       | 22 hand-written filled SVG paths in `components/ui.tsx` (`PATHS`).                                                                                                                          |
| Build       | Vite 8 (`apps/web`). A strict CSP meta tag is added at build time.                                                                                                                          |
| Shell       | Go + Wails v2 desktop app (`go/cmd/lorekeeper`). The same build can also be served to a browser by `go/cmd/server`. Minimum window size is 1000×680 (`go/internal/desktop/windowstate.go`). |
| Shared code | `packages/shared` (Zod schemas, `APP_NAME`, `readableTextColor`).                                                                                                                           |

**Commands**

- `npm ci`: install.
- `npm run dev`: Go API plus Vite.
- `npm run dev:web` / `npm run dev:server`: run either one alone.
- `npm run build:desktop`: build the app bundle.
- `npm run lint`, `npm run typecheck`, `npm test`: static checks and unit tests.
- `npm run build:e2e && npm run e2e`: Playwright tests against the Go server.

### Screens and views

| #   | Screen / view                                  | Component (file)                                                                   | What it shows                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ---------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | App shell: sidebar                             | `Sidebar` (`components/Shell.tsx`)                                                 | Brand, 7 nav items, Reading and Watching category lists with colour dots and counts, theme toggle, collapse toggle                                                                                                                                                                                                                                                                                                                                                   |
| 2   | App shell: top bar                             | `TopBar` (`Shell.tsx`)                                                             | Global search (debounced 120 ms, jumps to Library), ⌘K button, ? button, primary "Add title"                                                                                                                                                                                                                                                                                                                                                                         |
| 3   | Dashboard                                      | `Dashboard` (`components/Dashboard.tsx`)                                           | Library switch (All / Reading / Watching) and 5 stat cards: Total, Reading vs Watching, Completed, Average score, Behind the recap (clickable). Below them: the Continue shelf with ± progress, and cards for Status (donut), Score distribution (vertical bars), Titles per category, Top tags, "Goes with…" (tag co-occurrence), Activity heatmap, Recently updated, Backlog, Highest rated and Needs a decision. A Welcome empty state appears for a new library. |
| 4   | Library: table                                 | `Library` / `TableView` (`components/Library.tsx`), cells in `cells.tsx`           | Virtualised rows: select box, cover, title, category, inline status select, score select, progress with −/+ and "N behind", tags, left off, updated. Sortable headers and a keyboard cursor.                                                                                                                                                                                                                                                                         |
| 5   | Library: cards                                 | `GridView` (`Library.tsx`)                                                         | Virtualised card grid: cover art, select box, "behind" badge, title, status, score, progress, left-off line                                                                                                                                                                                                                                                                                                                                                          |
| 6   | Library: filter bar                            | `FilterBar`, `SavedViews` (`components/FilterBar.tsx`)                             | Library switch, Status / Category / Tags multi-selects (tag mode all/any), Exclude tags, More (min/max score, source, media type, behind, has notes, favourite), Views (saved views), sort select, order toggle, result count                                                                                                                                                                                                                                        |
| 7   | Library: column chooser, view toggle, bulk bar | `ColumnChooser`, `BulkBar` (`Library.tsx`)                                         | Show/hide columns, table/cards switch. With a selection: a floating toolbar to set status, add a tag, move category or clear the selection.                                                                                                                                                                                                                                                                                                                          |
| 8   | Detail drawer                                  | `Drawer` (`components/Drawer.tsx`)                                                 | Editable title, favourite, close, status, score, category, current position ±, watched-up-to, total, method, tag editor, left off, notes, extra notes, links editor, the AniList panel (find matches, search, paste URL or ID), activity timeline, delete                                                                                                                                                                                                            |
| 9   | Add title modal                                | `QuickAdd` (`components/QuickAdd.tsx`)                                             | Title, Reading/Watching switch, category, status, Cancel / Add. A toast offers "Open".                                                                                                                                                                                                                                                                                                                                                                               |
| 10  | Command palette                                | `Palette` (`components/Palette.tsx`)                                               | Search titles and commands: Add, Go to…, theme switch, "Show titles behind the recap", Back up now, Keyboard shortcuts                                                                                                                                                                                                                                                                                                                                               |
| 11  | Keyboard shortcuts modal                       | `HelpModal` (`Shell.tsx`)                                                          | A two-column key list                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 12  | Categories                                     | `CategoriesPage` (`components/Managers.tsx`)                                       | New category (with library switch); per library, rows with a colour swatch, editable name, count, move up/down and delete. Delete asks for confirmation in a modal and offers to move the titles elsewhere.                                                                                                                                                                                                                                                          |
| 13  | Tags                                           | `TagsPage` (`Managers.tsx`)                                                        | Cleanup suggestions (typo, case and variant: Merge or Swap), tag filter, merge selected into a target, per-tag rows (rename, hide, open in library)                                                                                                                                                                                                                                                                                                                  |
| 14  | Import & export                                | `ImportPage` (`components/ImportWizard.tsx`)                                       | A 5-step wizard: Choose file, Review mapping (per sheet: library, category, column-to-field mapping), Warnings & duplicates (what will happen, merge policy, unknown statuses, warnings list), Import, Report (counts, Undo import, Import another, Open library). Below it: Export panel (xlsx/csv per library, full backup .zip) and Backups (list, restore, back up now).                                                                                         |
| 15  | AniList                                        | `AniListPage` (`components/AniList.tsx`)                                           | Tabs: Match review and Import from account. The review tab has a "Match my library" job bar with progress and cancel, then a queue with filters (To review, Matched, No match, Never, Not on AniList) and candidate cards with Confirm, Retry or Never. The import tab takes a public username, anime/manga target categories, a preview, the import and an undo.                                                                                                    |
| 16  | Settings                                       | `SettingsPage` (`components/Settings.tsx`)                                         | Appearance: theme (Dark/Light/System), accent (10 swatches plus a custom colour), density, default library. Field labels (rename note fields). Reading and Watching labels (status names, 1–10 score labels). Backups. Data folder (open, move). AniList data (clear cache).                                                                                                                                                                                         |
| 17  | Error and empty states                         | `ErrorBoundary`, `QueryError` (`components/ErrorBoundary.tsx`), `Empty` (`ui.tsx`) | "This screen hit a problem" (Try again / Reload), "Couldn't load X" (Retry), empty library, no tags                                                                                                                                                                                                                                                                                                                                                                  |
| 18  | Toasts                                         | `Toasts` (`ui.tsx`)                                                                | Bottom-centre stack with an optional action (Undo, Open). 4 s timeout, or 7 s when there is an action.                                                                                                                                                                                                                                                                                                                                                               |

### Core user flows

1. **First run:** Welcome empty state, then either Import a spreadsheet or Start blank (creates default categories).
2. **Import:** Import / Export, drop an .xlsx/.csv, check the column mapping, check warnings and duplicates and choose a merge policy, import N titles, then the report. Undo is possible.
3. **Daily tracking:** Dashboard, then the Continue shelf: press + to bump progress, or click a title to open the drawer and edit the left-off note.
4. **Find a title:** press `/` or type in the top search to filter the Library, or ⌘K and jump to a title.
5. **Filter and save:** set filters in the filter bar, then Views and "Save current view". Recall the view later.
6. **Edit in place:** change status or score from the table selects, or progress with ±. Keyboard: J/K move, E edit, +/− progress, X select, F favourite.
7. **Bulk edit:** select rows, then use the bulk bar to set status, add a tag or move category.
8. **Add a title:** N or ⌘N or the "Add title" button, fill the modal, then the toast's Open action goes to the drawer.
9. **Organise:** Categories (create, rename, recolour, reorder, delete-and-move). Tags (accept cleanup suggestions, merge, rename, hide).
10. **AniList:** Match my library, review the candidates, Confirm or Never. Or import a public account into chosen categories.
11. **Export or back up:** export xlsx/csv/zip, back up now, restore a backup.
12. **Personalise:** theme, accent, density, default library, field and status labels, data folder.
13. **Native menu:** File ▸ New Title, View ▸ Library and the other menu items arrive as `onMenu` actions handled in `App.tsx`.

### Biggest UI problems (ranked)

1. **No responsive layout.**
   - `.app { min-width: 960px }`, and `app.css` has a single `@media (max-width: 1250px)` rule.
   - At 375 px the page renders 960 px wide. The sidebar takes most of the screen and the content is cut off.
   - The browser build (`cmd/server`) and narrow windows on small laptops both hit this.
2. **Styling bypasses the token system.**
   - There are about 200 inline `style={{…}}` objects. By file:

     | File         | Inline styles |
     | ------------ | ------------- |
     | AniList      | 35            |
     | Library      | 27            |
     | Drawer       | 25            |
     | ImportWizard | 22            |
     | Managers     | 21            |
     | charts       | 20            |
     | Dashboard    | 18            |
     | Settings     | 11            |
     | others       | 1–6           |

   - They carry one-off values such as `gap: 14`, `padding: '5px 10px'`, `marginTop: 12` and `fontSize: 'var(--text-2xl)'` overrides.
   - The result is spacing that drifts from screen to screen.
3. **Status colours clash with the brand colour.**
   - "In progress" uses `--accent` (#f2603c, orange-red). "Dropped" uses `--danger` (#ef5a5a, red).
   - In the Status donut, 71 in-progress titles read as one big red "problem" ring.
   - Every "Reading" chip in the table looks like an error badge.
   - Score bars, tag bars and category bars are also all accent-coloured, so colour stops carrying meaning.
4. **The Library toolbar has no clear hierarchy.**
   - The filter bar wraps into two ragged rows.
   - The sort select lands alone on row 2, with the "114 titles" count floating under it.
   - "Columns" and the table/cards toggle sit apart on the right.
   - There is no page title, so the most-used screen has the weakest header.
5. **The table loses its most important column.** At 1440 px the Title column truncates ("Ashen Tower Beyond th…") while Tags chips are clipped mid-word. The "Left off" column runs past the right edge.
6. **Contrast gaps** (measured):

   | Pair                                                           | Theme | Ratio  | Notes                       |
   | -------------------------------------------------------------- | ----- | ------ | --------------------------- |
   | "Behind the recap" stat value (`--warning` #f5b544 on #fffefb) | Light | 1.80:1 | Fails, even for large text  |
   | Accent as text or hover (#f2603c on #fffefb)                   | Light | 3.20:1 | Fails for normal text       |
   | Card borders (#2a2e3d on #14161d)                              | Dark  | 1.34:1 | Cards blend into each other |
   | Card borders (#ddd7ca on #fffefb)                              | Light | 1.42:1 | Cards blend into each other |

   Dark category colours (deep blue or purple dots) nearly vanish on the dark sidebar.

7. **The generated covers all look alike.**
   - Without real art, a cover is two initials on a gradient of the category colour, so every title in a category looks the same (the whole Continue shelf is one purple).
   - In card view the art fills about 70% of each card with two letters, while the useful text is squeezed into the bottom.
8. **The sidebar is cluttered.**
   - Every category is listed, including the 10 with a count of 0, so the theme and collapse controls are pushed off screen at 900 px tall.
   - The collapse button uses the "rows" icon. The theme button only toggles dark and light, while Settings also offers System.
9. **Page headers and widths are inconsistent.**
   - Dashboard uses an `h1` with an inline font-size and a segmented control. AniList uses an `h1` with tabs.
   - Categories, Tags, Import and Settings use a plain `h1`. Library has no header at all.
   - Settings and Import are a narrow column with large empty space on wide screens, while Categories stretches to full width.
10. **The icon set is mixed.**
    - The 22 hand-drawn filled glyphs differ in weight and style.
    - An unknown icon name silently falls back to the book glyph.
    - Several actions are text-only (Merge, Swap, Never, Retry) while similar actions elsewhere get icons.
11. **The drawer lacks focus and structure.**
    - There's no backdrop, so it's unclear whether the table behind it is still interactive.
    - It is one long column of uppercase micro-labels, with the AniList panel and the activity timeline buried at the bottom.
    - Delete is the only footer action and there is no explicit save, so it's unclear that edits save automatically.
12. **Missing and weak states.**
    - If the API isn't reachable yet (seen while the Go server was still starting), the Library stays on skeleton rows and "Loading…" with no "can't reach the local server" message.
    - The AniList review queue's empty state is one muted line.
    - The empty Activity heatmap only says "Hover a day".
13. **Motion is uneven.** Durations of 160, 180, 200, 220, 360 and 420 ms are mixed, with one shared `--ease`. Reduced motion is handled by a blanket `!important` override rather than per-animation.
14. **The top bar has weak affordances.** The palette (⌘K) and help (?) buttons are bare key labels with screen-reader-only text. The primary button's glow is stronger than anything else on screen.
15. **Small bugs found during the audit:**
    - `HelpModal` maps `<>` fragments without a `key`, which triggers a React key warning.
    - The command palette's "Go to" group has no AniList entry.
    - The `lib/bridge.ts` comment still says "Electron preload", and its `NativeBridge` type lacks the `imageBase` field the Go shell injects.

### What already works well (keep it)

- The design-token approach (CSS variables, both themes, a user-chosen accent that re-themes everything).
- A skip link, a focus trap in modals, `aria-current` in the nav, `aria-live` toasts.
- A working command palette and full keyboard shortcuts.
- Skeletons on Dashboard, Library, Drawer, Settings and AniList.
- Staggered dashboard entrance animations and a `forced-colors` fallback.
- The e2e accessibility test (`e2e/a11y.spec.ts`) runs axe WCAG 2.1 AA in both themes, plus keyboard checks.

### Features that MUST keep working

- **Navigation:** all 7 routes; `route` persisted; native menu actions (`new`, `palette`, `help`, `import`, `settings`, `dashboard`, `library`); theme sent to the native title bar with `bridge.setTheme`.
- **Global keys:**
  - ⌘/Ctrl+K: palette.
  - ⌘/Ctrl+N and N: Add title.
  - /: focus search.
  - ?: help.
  - Esc: close.
  - In the Library: J/K, E, +/−, X, F.
- **Search:** debounced global search that switches to the Library and counts the titles in its placeholder.
- **Dashboard:**
  - Library switch.
  - The 5 stats, with "Behind the recap" opening a filtered Library.
  - The Continue shelf with ± progress and "behind" badges.
  - All charts and lists, with the links that open the drawer or a filtered Library.
  - The Welcome screen: Import, or Start blank.
- **Library:**
  - Virtualised table and cards.
  - Sorting, column chooser, select all, bulk bar.
  - Every filter, including tag mode and exclude, plus saved views.
  - Inline status, score and progress editing.
  - Cover images via `coverUrl`/`remoteImageUrl`, including the same-origin image proxy in the desktop shell.
- **Drawer:** every editable field and its autosave, the tag editor (autocomplete), the links editor, the AniList panel (find, search, link by URL or ID, unlink), the activity timeline, favourite, and delete with an undo toast.
- **Quick add:** library switch, category and status defaults, and the "Open" toast action.
- **Categories:** create, rename, recolour, reorder, delete with move.
- **Tags:** cleanup suggestions (Merge, Swap), filter, merge, rename, hide, open in Library.
- **Import wizard:** all 5 steps, the merge policy, unknown-status mapping, Undo import, Import another.
- **Export, backups and data:** xlsx/csv/zip export; backup, restore and back up now.
- **AniList:** the match job (progress, cancel), the review queue and its filters, Confirm, Retry, Never; account import with preview and undo.
- **Settings:**
  - Theme, accent swatches plus a custom colour, density, default library.
  - Field labels, status names, score labels.
  - Data folder (open, move) and clearing the AniList cache.
- **Persisted UI state:** theme, accent, density, sidebar, view, columns, filters (`lorekeeper-ui`).
- **Accessibility contract:** the e2e specs find buttons by accessible name, so these labels must survive or the specs must change in step:
  - "Import / Export"
  - "Import another"
  - "Next: warnings"
  - "Next: import"
  - "Import N titles"
  - "Add title"
  - "Library"
- **Accessibility test:** axe must still report zero WCAG 2.1 AA violations in both themes.

### Proposed design direction

The proposed direction is **"Lantern-lit archive."**

- **Dark theme:** deep blue-black "ink" surfaces.
- **Light theme:** warm paper tones.
- **Colour:** a single ember-to-amber gradient for brand and primary actions. A cool jade secondary carries "in progress", so status colours no longer clash with the brand, and dropped/error red stays reserved for real problems.
- **Covers:** real cover art comes forward, with richer generated covers (pattern plus title, not just initials).
- **Layout:** the Library gets a proper toolbar header. Glass top bar and overlays.
- **Responsive:** the layout works from 375 px, with the sidebar turning into a slide-over drawer on small screens.

The user-selectable accent, both themes and every keyboard path stay.

---

## Key Decisions and Reasoning

- **Audited with real UI and invented data:** I imported `fixtures/synthetic/*.xlsx` through the wizard instead of reading code alone. That exposed problems the code doesn't show: table truncation, the donut's colour clash, clipped mobile layout and the infinite skeleton. The data is synthetic, so screenshots are safe for a public repo; nothing from `private-fixtures/` was used.
- **Ranked by user impact, not effort:** responsive layout and colour semantics come first because they affect every screen and every session. The icon set and motion timing come later because they're polish.
- **Accessible names treated as a contract:** the Playwright specs select controls by role and name. Listing them now prevents the redesign from silently breaking CI.
- **Design direction keeps the ember brand colour:** the current orange is already the app's identity (brand mark, buttons, default accent). The prompt asks for a distinctive, non-blue palette, so the plan is to keep ember and fix its clash with status colours rather than rebrand. The alternative, a full new hue, would throw away recognition for no gain.
- **Candidate new dependency flagged, not added:** a consistent icon set (Lucide via `lucide-react`) is the likely Phase 4 proposal. Per the rules, it will be announced before it's installed. The alternative is to copy the needed Lucide SVGs inline (ISC licence), which adds no dependency.
- **Fonts:** Inter and Bricolage Grotesque are already bundled locally (no network fetch, CSP-safe). Keeping them avoids a new dependency. Swapping to Geist or Plus Jakarta Sans is possible and will be decided in Phase 3.

## Problems Hit and How They Were Solved

- **`node_modules` was missing** (it was removed during the earlier cleanup). Ran `npm ci` (375 packages, about 4 s).
- **The stale preview config** `.claude/launch.json` pointed at the deleted Node server. Replaced it locally with a Go `api` entry.
- **The first page load showed endless skeletons** because the Go server was still downloading modules (the Go cache had been cleared). Waited for `/api/v1/health`, then reloaded. This is recorded as problem #12, since a real user can hit it too.

## How to Verify This Phase

1. Read this file and `docs/ui-overhaul/README.md`.
2. Reproduce the walkthrough:

   ```bash
   npm ci
   ```

   ```bash
   npm run dev
   ```

   Open http://localhost:5173. Then go to Import / Export, drop `fixtures/synthetic/Reading_Tracker.xlsx`, click Next: warnings, Next: import, Import 66 titles. Repeat with `Watching_Tracker.xlsx`.

3. Check the problems above. For example, resize the window below 960 px for #1, look at the Status donut for #3, and switch to light mode and look at the "Behind the recap" value for #6.
4. Confirm no app source changed:

   ```bash
   git status --short apps packages go
   ```

## What Comes Next

Phase 2 (safety setup) will:

- Create the `ui-redesign` branch from `main` before any app file changes.
- Commit these Phase 1 docs to it.
- Name any proposed dependency (likely `lucide-react`) for approval.
- Write `phase-2-safety-setup.md` with the exact revert command.
