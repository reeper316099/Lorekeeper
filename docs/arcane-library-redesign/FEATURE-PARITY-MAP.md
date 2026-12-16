# Feature Parity Map

Every row must be ticked at the end of Phase 9. "Where" is the current component. Behaviour, data and APIs stay frozen; only presentation may change. Labels marked **(e2e)** are looked up by accessible name in `e2e/*.spec.ts` and must keep that exact name (or the spec changes in step, with my OK).

Status key: ☐ open · ☑ P9 ran in the running app in Phase 9 and behaved as before · ◐ P9 partly run: the parts that were run are listed in `phase-9-verification.md`, the rest is unchanged code · ▢ P9 not run (needs the native shell or the network); the diff against main shows copy and presentation changes only.

## Shell and navigation

| #   | Feature                                                                                                                                             | Where                      | Status |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------ |
| S1  | 7 routes: Dashboard, Library, Categories, Tags, Import / Export, AniList, Settings; `route` persisted. Names "Library", "Import / Export" **(e2e)** | `Shell.tsx`, `store.ts`    | ☑ P9   |
| S2  | Category lists under Reading and Watching with colour dots and counts; click filters the Library                                                    | `Shell.tsx`                | ☑ P9   |
| S3  | "Show N empty categories" toggle                                                                                                                    | `Shell.tsx`                | ☑ P9   |
| S4  | Sidebar collapse to a rail; slide-over menu under 900px with focus trap, Escape, scrim                                                              | `Shell.tsx`                | ☑ P9   |
| S5  | Theme toggle (Dark / Light / System), theme sent to the native title bar (`bridge.setTheme`)                                                        | `Shell.tsx`, `bridge.ts`   | ◐ P9   |
| S6  | Skip link "Skip to main content" **(e2e)**                                                                                                          | `Shell.tsx`                | ☑ P9   |
| S7  | Global search "Search titles" **(e2e)**: debounced 120 ms, jumps to Library, shows the title count                                                  | `Shell.tsx`                | ☑ P9   |
| S8  | "Open command palette" button **(e2e)**, "Keyboard shortcuts" button, "Add title" button **(e2e)** (must stay unique on the Library page)           | `Shell.tsx`                | ☑ P9   |
| S9  | Native menu actions: new, palette, help, import, settings, dashboard, library                                                                       | `App.tsx`, `menu.go`       | ▢ P9   |
| S10 | Keys: ⌘/Ctrl+K, ⌘/Ctrl+N and N (focus "Title" **(e2e)**), `/`, `?`, Esc                                                                             | `Shell.tsx`, `Palette.tsx` | ☑ P9   |
| S11 | Help modal (grouped shortcuts)                                                                                                                      | `Shell.tsx`                | ☑ P9   |
| S12 | Toasts with action (Undo, Open): 4 s, or 7 s with an action                                                                                         | `ui/Overlay.tsx`           | ☑ P9   |
| S13 | Error boundary ("Try again" / "Reload app"), `QueryError` (Retry), offline state                                                                    | `ErrorBoundary.tsx`        | ▢ P9   |

## Dashboard

| #   | Feature                                                                                                                                                    | Where                         | Status |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------ |
| D1  | Library switch All / Reading / Watching                                                                                                                    | `Dashboard.tsx`               | ☑ P9   |
| D2  | Stat cards: Total (sparkline), Completed (bar), Average score, Behind the recap (opens Library filtered by behind)                                         | `Dashboard.tsx`               | ☑ P9   |
| D3  | Continue shelf: cover, category, behind badge, − / + progress ("Decrease progress for X", "Add one to X"), progress bar, left-off note; click opens drawer | `Dashboard.tsx`               | ☑ P9   |
| D4  | Charts: Status donut, Score distribution, Activity heatmap, Titles per category, Top tags, "Goes with…" (links open filtered Library)                      | `Dashboard.tsx`, `charts.tsx` | ◐ P9   |
| D5  | Lists: Recently updated, Highest rated, Backlog, Needs a decision (each opens drawer)                                                                      | `Dashboard.tsx`               | ◐ P9   |
| D6  | Welcome state: Import spreadsheet, Start blank; loading skeleton                                                                                           | `Dashboard.tsx`               | ☑ P9   |

## Library

| #   | Feature                                                                                                                                                                                                                                 | Where                          | Status |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ |
| L1  | Virtualised table: select box, cover, title button first in row **(e2e)** `.trow .cell-title button`, category, inline status select, score select, progress with "Increase progress" **(e2e)** and "N behind", tags, left off, updated | `Library.tsx`, `cells.tsx`     | ☑ P9   |
| L2  | Virtualised card grid: cover, select, behind badge, title, status, score, progress, left-off                                                                                                                                            | `Library.tsx`                  | ☑ P9   |
| L3  | "Table view" / "Card view" switch **(e2e)**                                                                                                                                                                                             | `Library.tsx`                  | ☑ P9   |
| L4  | Sortable headers; sort select "Sort by" with order button                                                                                                                                                                               | `Library.tsx`, `FilterBar.tsx` | ☑ P9   |
| L5  | Column chooser; automatic column dropping by width                                                                                                                                                                                      | `Library.tsx`                  | ◐ P9   |
| L6  | Filters: Library, Status, Category, Tags (all/any), Exclude, More (score range, source, media type, behind, notes, favourite) in a role=search "Library filters" with buttons /^Tags/ and /^Clear/ **(e2e)**                            | `FilterBar.tsx`                | ◐ P9   |
| L7  | Active-filter chips with "Remove filter X"                                                                                                                                                                                              | `FilterBar.tsx`                | ☑ P9   |
| L8  | Saved views (save, recall, delete)                                                                                                                                                                                                      | `FilterBar.tsx`                | ☑ P9   |
| L9  | Live count text "48 titles" exactly once **(e2e)**; empty "Your library is empty" exactly once **(e2e)**; "No matches" with Clear filters                                                                                               | `Library.tsx`                  | ☑ P9   |
| L10 | Keyboard cursor and keys: J/K, E, +/−, X, F (paused while a dialog is open)                                                                                                                                                             | `Library.tsx`                  | ◐ P9   |
| L11 | Bulk bar: set status, add tag, move category, delete (confirm modal), clear selection                                                                                                                                                   | `Library.tsx`                  | ◐ P9   |
| L12 | Covers via `coverUrl` / `remoteImageUrl`, generated cover fallback, desktop image proxy                                                                                                                                                 | `ui/Display.tsx`               | ◐ P9   |

## Drawer, add, palette

| #   | Feature                                                                                                                                                               | Where          | Status |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ------ |
| T1  | Drawer dialog "Title details" **(e2e)**: Escape closes and restores focus                                                                                             | `Drawer.tsx`   | ☑ P9   |
| T2  | Editable title, favourite, close, status, score, category, progress stepper, watched-up-to, total, method, left off, notes, extra notes (autosave)                    | `Drawer.tsx`   | ◐ P9   |
| T3  | Tag editor with autocomplete                                                                                                                                          | `Drawer.tsx`   | ◐ P9   |
| T4  | Links editor: combobox "Link type", label "Add a link", "Add" (exact), "Edit link" (exact), "Save", /^Edit link https/, /^Remove link https/ **(e2e)**                | `Drawer.tsx`   | ☑ P9   |
| T5  | AniList panel in the drawer: find matches, search, paste URL or ID, unlink                                                                                            | `AniList.tsx`  | ▢ P9   |
| T6  | Activity timeline                                                                                                                                                     | `Drawer.tsx`   | ◐ P9   |
| T7  | Delete with Undo toast                                                                                                                                                | `Drawer.tsx`   | ☑ P9   |
| T8  | Quick add: Title (inline validation), library switch, category, status; toast "Open"                                                                                  | `QuickAdd.tsx` | ☑ P9   |
| T9  | Palette dialog "Command palette", combobox /Search titles and commands/ **(e2e)**: titles, Add, Go to …, theme, behind recap, Back up now, shortcuts, `[role=option]` | `Palette.tsx`  | ◐ P9   |

## Managers, import, AniList, settings

| #   | Feature                                                                                                                                        | Where              | Status |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------ |
| M1  | Categories: add (duplicate error), rename, recolour, reorder, delete with move-to modal, count link                                            | `Managers.tsx`     | ◐ P9   |
| M2  | Tags: cleanup suggestions (Merge, Swap), filter, merge, rename, hide, open in Library                                                          | `Managers.tsx`     | ◐ P9   |
| I1  | Import wizard, 5 steps: "Next: warnings", "Next: import", /^Import \d+ titles$/, "Import complete", "Import another", "Open library" **(e2e)** | `ImportWizard.tsx` | ☑ P9   |
| I2  | Mapping per sheet, merge policy, unknown-status mapping, warnings list, Undo import                                                            | `ImportWizard.tsx` | ◐ P9   |
| I3  | Export xlsx / csv per library, full backup .zip, templates                                                                                     | `ImportWizard.tsx` | ◐ P9   |
| I4  | Backups: list, Back up now, Restore (confirm modal)                                                                                            | `ImportWizard.tsx` | ◐ P9   |
| A1  | AniList: tabs Match review / Import from account                                                                                               | `AniList.tsx`      | ☑ P9   |
| A2  | Match job with progress and cancel; review queue filters; Confirm / Retry / Never                                                              | `AniList.tsx`      | ▢ P9   |
| A3  | Account import: username, targets, preview, import, undo                                                                                       | `AniList.tsx`      | ▢ P9   |
| G1  | Settings: theme "Dark" / "Light" (exact) **(e2e)**, System, accent swatches plus custom colour, density, default library                       | `Settings.tsx`     | ◐ P9   |
| G2  | Field labels, Reading and Watching status names, score labels (save bar, Discard)                                                              | `Settings.tsx`     | ◐ P9   |
| G3  | Backups settings, data folder (open, change: Copy / Start empty), clear AniList cache (modals)                                                 | `Settings.tsx`     | ◐ P9   |
| G4  | Persisted UI state (`lorekeeper-ui`): theme, accent, density, sidebar, view, columns, filters                                                  | `store.ts`         | ◐ P9   |

## Cross-cutting

| #   | Feature                                                                               | Status |
| --- | ------------------------------------------------------------------------------------- | ------ |
| X1  | axe reports 0 WCAG 2.1 AA violations on every screen, both themes (e2e `a11y`)        | ☑ P9   |
| X2  | Reduced motion: `.btn` transitionDuration < 1 ms **(e2e)**                            | ☑ P9   |
| X3  | No page-level horizontal scroll at 375, 768, 1024, 2560 px                            | ☑ P9   |
| X4  | Strict production CSP still valid (no CDN fonts or textures, same-origin assets only) | ☑ P9   |
