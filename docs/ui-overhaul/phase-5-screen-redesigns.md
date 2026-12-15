# Phase 5: Screen Redesigns

**Status:** Complete
**Date:** 2026-12-15
**Branch:** ui-redesign

## Goal

Rebuild every screen on the Phase 3 tokens and the Phase 4 components. Each screen should have a clear visual hierarchy and work at 375px (phone), 768px (tablet), laptop and ultrawide widths. All existing functionality has to keep working exactly as before.

## What I Did

1. Rebuilt the app shell: a responsive sidebar that becomes a slide-over menu on small screens, a glass top bar, and a shared page container. The 960px minimum width is gone (audit #1).
2. Redesigned all seven routes and the four overlays (detail drawer, quick add, command palette, shortcuts help) on the shared components. Every screen uses the same `PageHeader` (audit #9).
3. Replaced the old `styles/app.css` (845 lines of per-screen rules, many with hard-coded pixel values) with two token-only files:
   - `styles/shell.css`: layout, sidebar, top bar.
   - `styles/screens.css`: one section per screen.
     `app.css` is deleted.
4. Replaced presentational inline styles. 37 remain, down from about 200; each one sets a runtime value (a category colour, a virtualised row offset, a chart bar width) that CSS can't know ahead of time (audit #2).
5. Replaced the three native `confirm()` dialogs (bulk delete, backup restore, change data folder) and the AniList cache prompt with `Modal`s that explain the consequence.
6. Fixed the remaining audit items:
   - The palette was missing an AniList entry (#15).
   - The "Electron" comments in `bridge.ts` / `api.ts` and the missing `imageBase` type (#15).
   - Empty categories cluttered the sidebar (#8).
   - API failures now show an "offline" error state instead of an endless skeleton (#12).
   - A leftover `.sheet` selector from Phase 4 that clashed with the import wizard; it is now `.side-sheet`.
7. Verified every screen in the browser at 1440, 768 and 375px in both themes. Ran typecheck, lint, the unit tests and the full Playwright suite, including the axe WCAG 2.1 AA audit of every screen in both themes.

## Screen by screen

### App shell (sidebar, top bar, layout)

- **Before:**
  - A fixed 256px sidebar plus `min-width: 960px` on the app, so the window could not get narrower.
  - Every category was listed in the sidebar, including about 15 empty ones.
  - The top bar was a plain strip with a search box.
  - The theme toggle was a bare icon.
- **After:**
  - **≥ 900px:** a persistent sidebar that collapses to a 68px icon rail. Labels stay in the accessibility tree.
    - The active page gets a tinted pill and a 3px ember bar.
    - Categories show counts. Empty ones are hidden behind "Show 15 empty categories".
  - **< 900px:** the sidebar becomes a slide-over menu.
    - It opens from the hamburger in the top bar.
    - It has a scrim and a focus trap, and closes on Escape or on navigation.
    - It resets automatically if the window grows past the breakpoint.
  - **Top bar:** frosted glass (`--glass-bg`, blur 16px) and sticky.
    - The search field is pill-shaped, with a clear button and a `/` hint.
    - Next to it: a ⌘K chip, a shortcuts button and the primary "Add title".
    - On phones the ⌘K and shortcuts buttons hide, and "Add title" becomes a + icon (it keeps its accessible name).
  - **Theme toggle:** shows the current theme in words ("Dark theme · system").
  - **Content:** pages share one container: 24px padding, 1280px max width, scroll inside the page.
  - **Route changes** fade and rise over 300ms (none under reduced motion).
- **Files:**
  - `components/Shell.tsx`
  - `styles/shell.css`
  - `lib/store.ts`: the new non-persisted `navOpen` flag.
  - `App.tsx`: unchanged.

### Dashboard

- **Before:**
  - A row of five equal stat boxes.
  - A "Continue" card.
  - Two rigid grids of six equal cards.
  - The "behind" number was 1.8:1 in light mode.
  - The welcome state was a plain empty box.
- **After:**
  - **Hero panel:**
    - A time-of-day greeting.
    - A display-size "Dashboard" heading.
    - A one-line summary: "71 in progress · 18 behind the recap · 12 updates this month".
    - A Reading/Watching filter.
  - **Four stat cards** on the hero, each with an icon chip:
    - Total titles, with a 30-day sparkline.
    - Completed, with a progress bar.
    - Average score.
    - Behind the recap: a real button with a warning tone that opens the filtered library.
  - **Continue shelf:** responsive cards with:
    - Cover art, the category and a behind badge.
    - ± steppers, with a filled hover on +.
    - A progress bar and the "left off" note.
    - A staggered entrance.
  - **Charts:** an auto-fill card grid (one to three columns depending on width) of Status, Score distribution, Activity, Titles per category, Top tags and "Goes with…".
  - **List cards:** Recently updated, Highest rated, Backlog (with a count badge) and Needs a decision, each with mini covers.
  - **Welcome state:** a full hero with an illustrated badge and large Import / Start blank buttons. Start blank shows a spinner while it creates the categories.
  - **Responsive:**
    - Stats are 4 columns on laptop, 2 under 1100px, and 2 compact ones on phones (sparkline hidden).
    - The hero padding shrinks and the title drops to h1 size.
- **Files:**
  - `components/Dashboard.tsx`
  - `styles/screens.css` (Dashboard section)
  - `components/ui/Display.tsx`: the generated-cover blend range was widened so neighbouring covers differ more.

### Library

- **Before:**
  - A cramped single toolbar row (library switch, five filter buttons, sort, count and view toggle) with no page title.
  - The table needed about 1,250px. On narrow windows the title column got squeezed or cut off, and the score select spilled out of its cell (audit #4, #5).
  - Card view used flat colour blocks.
- **After:**
  - **Header:** a page header that names what you're looking at ("Library", "Reading", or the category name with its library as the eyebrow). It shows a live count ("114 titles matching “ashen”"), plus Columns and the Table/Card switch.
  - **Toolbar row:**
    - Library segmented control, then Status / Category / Tags / Exclude / More / Views filter buttons.
    - Each button shows a count badge when active.
    - Sort sits on the right, with an icon-only direction button.
  - **Active-filter chips (new):** every active filter appears as a removable chip under the toolbar, so nothing hides inside a closed menu.
  - **Table:**
    - A frosted sticky header; sortable columns show an arrow on hover and keep an accent arrow when sorted.
    - The title cell has the cover, the title and a muted subtitle (category · media type). Favourites show a filled amber star.
    - The category column is a dot and a name instead of a heavy tinted chip.
    - "N behind" shows as a compact clock badge.
  - **Responsive columns (new):** when the table is narrower than the chosen columns need, low-priority columns step aside in this order: left off, updated, tags, category, score, status.
    - The title column stays readable.
    - On phones a hidden status column is shown inline in the title subtitle as a coloured dot and name.
    - Progress always stays.
    - If even that doesn't fit, the table scrolls sideways instead of overlapping.
  - **Card view:**
    - Tiles use the generated cover art at 2:3 book ratio, sized to the column width.
    - Favourite, behind and score show as frosted badges on the art.
    - The select checkbox appears on hover or focus (always visible on touch devices).
  - **Bulk bar:**
    - A floating glass toolbar with a spring entrance.
    - Delete now opens a confirmation modal listing the first five titles, instead of `confirm()`.
    - On phones it docks full-width at the bottom.
  - **States:**
    - Loading uses `SkeletonRows`.
    - Errors use `ErrorState` with "Try again".
    - "No matches" and "Your library is empty" use the illustrated `Empty` with real buttons.
  - **Unchanged:** keyboard J/K/E/X/F/± behaviour. These keys now pause while a dialog is open.
- **Files:**
  - `components/Library.tsx`
  - `components/FilterBar.tsx`
  - `components/cells.tsx`
  - `styles/screens.css` (Library section)

### Title detail drawer

- **Before:**
  - A 520px panel with no backdrop (audit #11).
  - One long column of 15 fields with equal weight.
  - Links used text "Edit" buttons; the activity log was plain lines.
- **After:**
  - **Shell:** built on `Sheet`, with a soft blurred scrim, a slide-in, a focus trap and Escape.
  - **Hero header:**
    - Cover, an inline-editable title (it shows a border on hover and a focus ring) and a meta line (category · type · season).
    - Favourite and close icon buttons.
  - **Quick panel:** status and score selects, plus a large progress stepper (the − / number / + order is kept; the stepper is filled in the brand colour) with "of 120 chapters", a progress bar and the behind badge.
  - **Sections with icon headings:** Details (a two-column field grid), Tags, Notes, Links, AniList, Activity.
  - **Links:** rows with a type icon, the URL and channel/date meta, and icon-only edit/remove buttons that brighten on hover.
  - **Activity:** a vertical timeline with dots.
  - **Footer:** a glass bar with "Updated 2h ago" and Delete (which still gives an Undo toast).
  - **Phones:** full width, a single-column grid, and the cover hidden in the header.
- **Files:**
  - `components/Drawer.tsx`
  - `components/ui/Overlay.tsx`: `useEscape` now ignores Escape inside an open popover.
  - `styles/screens.css` (Drawer section)
  - `styles/components.css`: `.side-sheet` selector fix.

### Categories

- **Before:** an h1, a form styled as a dashboard card, and bordered boxes per row with ↑/↓ text arrows and a raw colour input.
- **After:**
  - Page header with a description.
  - A "New category" card with a library segmented control, a labelled name field and **inline validation**: a duplicate name in the same library shows an error and disables "Add".
  - One card per library, with a count badge.
  - Each row has:
    - A round colour swatch that opens the native picker.
    - An inline name field (borderless until hover; Enter saves).
    - An "N titles ›" link to the filtered library.
    - Icon buttons: move up, move down, delete.
  - Deleting a category that has titles opens a modal with a "Move titles to" field.
- **Files:**
  - `components/Managers.tsx`
  - `styles/screens.css` (Content screens)

### Tags

- **Before:** an h1, a plain filter input, and rows with a checkbox, colour input, rename field and a "Hide" checkbox.
- **After:**
  - Page header (with the tag count).
  - A "Cleanup suggestions" card with a count badge: each pair is shown as `from › to` chips with Merge / Swap buttons.
  - The tag list card has:
    - A search field with a clear button.
    - A merge form that appears once two or more tags are picked, plus a hint after picking one.
    - A "no tags match" empty state.
  - Hide is now a switch whose accessible name includes the tag.
  - Picked rows get a brand tint; hidden tags are muted.
- **Files:** `components/Managers.tsx`

### Import & export

- **Before:**
  - A pill stepper.
  - A dashed text box as the dropzone.
  - Small chips for counts, and a row of five export buttons.
  - Backups restored through `confirm()`.
- **After:**
  - **Header:** a page header with the stepper as its sub-row. Completed steps show ✓ and "(done)" for screen readers. On phones only the current step keeps its label.
  - **Dropzone:**
    - Large, with a glowing ember icon tile.
    - Reacts while a file is dragged over it.
    - While the file uploads it shows "Reading your file…" with a spinner.
  - **Mapping step:**
    - Each sheet is a collapsible panel with a chevron, an include checkbox, rows and header-row meta, and a New/Existing category badge.
    - Library and category fields sit above a scrollable column-mapping table.
  - **Warnings step:**
    - Four large number tiles (new, updated, unchanged, skipped), coloured where it helps.
    - A strategy field with a hint explaining "Fill".
    - A status-mapping card, and a warnings list with tone badges.
  - **Import step:** a focused card with a large primary button.
  - **Report:** a success check that pops in, count tiles, a tag-cleanup callout, and the Undo / Import another / Open library actions.
  - **Export:** Reading and Watching tiles (xlsx and csv each), a "Full backup (.zip)" tile and template links.
  - **Backups:** a list with file icon, name, age and size. Restore opens a confirmation modal.
  - On step 0, Export and Backups sit side by side above 760px.
- **Files:** `components/ImportWizard.tsx`

### AniList

AniList sync itself (M8) is still on hold. This phase is a visual pass only.

- **Before:** an h1 with a segmented "tablist", a summary card, a second segmented control for the queue, and candidate cards with a thin bar.
- **After:**
  - **Header:** a page header with real `Tabs` (arrow-key navigation, animated indicator).
  - **Hero card:** "0 of 114 titles linked" in display type, plus a linked-share progress bar, an "AniList unreachable" badge when offline, and "Match my library".
  - **Job progress:** a card with a spinning icon, a progress bar and `done / total · %`.
  - **Queue tabs:** show counts as pills.
  - **Queue rows:** cards with the cover, title, meta and reason, plus action buttons.
  - **Candidates:**
    - Each one is a card with cover art.
    - Its match bar is coloured by confidence: green ≥ 85%, amber ≥ 60%.
    - "Match · 92%" is a primary button.
  - **Account import:** labelled fields, checkbox + category pickers, number tiles for the preview, and a result card with Undo.
  - **In the drawer:** the AniList panel is a section with a "Matched" badge, meta badges, a clamped description with Read more, and alternative titles.
- **Files:** `components/AniList.tsx`

### Settings

- **Before:** a single 760px column of cards with labels above controls, and two `confirm()` prompts.
- **After:**
  - **Layout:** a page header, then a two-column layout on wide screens. A sticky section nav on the left (Appearance, Field labels, Status & score labels, Backups, AniList data, Data folder) scrolls smoothly to each card. Below 1000px the nav becomes a row of pills.
  - **Rows:** each setting is a row with a label and description on the left and the control on the right:
    - Theme: Dark / Light / System with icons.
    - Accent: 10 swatches plus a custom colour swatch.
    - Density.
    - Default library.
  - **Label sets:** status names get their status colour dots and score labels are numbered.
  - **Save bar:**
    - Tells you when there are "Unsaved label changes" (it sticks to the bottom only while there are changes).
    - Has Discard and a loading Save. Save is disabled when nothing changed.
  - **Confirmations:**
    - Clearing the AniList cache confirms in a modal that shows how much will be removed.
    - "Change folder…" opens a modal with clear **Copy my data** and **Start empty** choices, replacing an OK/Cancel `confirm()` whose meaning was easy to get backwards.
- **Files:** `components/Settings.tsx`

### Command palette, quick add, shortcuts, errors

- **Palette:**
  - A glass panel with a large search line (a spinner shows while searching).
  - Icon tiles that fill with the brand gradient on the active row.
  - Category dots for title results; key hints as `<kbd>`.
  - A footer legend (↑↓ move, ↵ open, esc close).
  - An illustrated "No results for …".
  - New: the "Go to AniList" command. The backup and help commands get proper icons.
- **Quick add:**
  - The modal now has a description and a footer with Cancel / Add title (with a spinner).
  - The library switch uses `Segmented` with icons.
  - **Inline validation:** submitting with an empty title shows "Give the title a name." under the field instead of silently doing nothing.
- **Shortcuts help:** grouped `<dl>` grids with key caps.
- **Errors:**
  - `QueryError` uses `ErrorState`. A network failure reads "Lorekeeper’s service isn’t responding" with an offline icon.
  - The render error boundary shows the message in a monospace block, with Try again / Reload app.
- **Files:**
  - `components/Palette.tsx`
  - `components/QuickAdd.tsx`
  - `components/ErrorBoundary.tsx`
  - `components/Shell.tsx` (help)

## Files Created

- `apps/web/src/styles/shell.css`: shell layout, sidebar and slide-over menu, top bar, page container, skip link, route transition, help modal, breakpoints.
- `apps/web/src/styles/screens.css`: shared screen helpers, then one section each for Dashboard, Library, Drawer, content screens (Categories/Tags), Import, Settings, AniList, palette and quick add.
- `docs/ui-overhaul/phase-5-screen-redesigns.md`: this file.

## Files Modified

- **Components:** `Shell.tsx`, `Dashboard.tsx`, `Library.tsx`, `FilterBar.tsx`, `cells.tsx`, `Drawer.tsx`, `Managers.tsx`, `ImportWizard.tsx`, `AniList.tsx`, `Settings.tsx`, `Palette.tsx`, `QuickAdd.tsx`, `ErrorBoundary.tsx`.
- **Library:** `ui/Display.tsx` (cover blend range) and `ui/Overlay.tsx` (Escape inside popovers).
- **Lib:** `lib/store.ts` (`navOpen`), `lib/bridge.ts` and `lib/api.ts` (comments, `imageBase` type).
- **Styles:**
  - `styles/components.css`: `.side-sheet` selector fix, plus `.input.sm` / `.select.sm` toolbar sizes.
  - `styles/base.css`: the reduced-motion override uses 0.01ms so the keyboard e2e test's "< 1ms" check holds.
  - `main.tsx`: imports `shell.css` and `screens.css`, and drops `app.css`.
- **Deleted:** `apps/web/src/styles/app.css`.

## Key Decisions and Reasoning

- **Hide columns, don't shrink the title:** the title is the one column you scan, so it gets a 240px floor (150px on phones). The other columns drop in order of how rarely they're needed. A dropped column's data is still one tap away in the drawer, and a dropped status column moves into the title's subtitle.
- **Slide-over menu below 900px rather than a bottom tab bar:** the app has seven routes plus a category list. A bottom bar would fit only four and lose the categories. The slide-over keeps the same structure and keyboard behaviour on every size.
- **Modals instead of `confirm()`:** native dialogs can't explain consequences, can't be styled, and in Wails look like system alerts. Every destructive or ambiguous action now names what happens and keeps Cancel as the default.
- **A count in the page header, not the toolbar:** the old toolbar ran out of room. Moving the count into the header also lets it say what the count means ("matching “ashen”").
- **Glass only on floating layers** (top bar, bulk bar, palette, popovers, drawer footer, save bar). Cards stay solid so tables and text keep full contrast.
- **Kept every accessible name the e2e suite uses** ("Import / Export", "Next: warnings", "Import N titles", "Add title", "Card view", "Title details", "Increase progress", "Search titles", …). The specs passed without edits.
- **Alternative considered:** a CSS-container-query table instead of measuring with `ResizeObserver`. Container queries can't change which React cells render, and the virtualiser needs exact column templates, so JavaScript measurement is the simpler correct option.

## Problems Hit and How They Were Solved

| Problem                                                                                                                      | Fix                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| At 1,184px of content width the default columns needed about 1,480px, so the table scrolled sideways on a laptop             | Added priority-ordered column dropping, and tightened the default column widths                                                                                                                                                      |
| The progress value wrapped ("64 / ?" on two lines) on phones                                                                 | Made the value `nowrap`. On phones the "/ total" and the word "behind" are hidden (the clock badge keeps the number)                                                                                                                 |
| The drawer rendered as a static block at the left                                                                            | Phase 4 had renamed the component's classes to `side-sheet` but left the CSS as `.sheet`. Renamed the selectors                                                                                                                      |
| Toolbar selects clipped their text (36px of padding and line height inside a 30px box)                                       | Added `.select.sm` / `.input.sm` with no vertical padding                                                                                                                                                                            |
| axe `label-content-name-mismatch`: the theme toggle's `aria-label="Toggle theme"` didn't contain its visible text            | Removed the `aria-label`. The name is now the visible text plus a screen-reader-only ", switch to light". Collapsed-rail labels are visually hidden instead of `display: none`, and the collapse button says "Expand" when collapsed |
| The keyboard e2e test expects transitions under 1ms with reduced motion                                                      | The reduced-motion override now sets 0.01ms                                                                                                                                                                                          |
| The Playwright browser cache (`~/Library/Caches/ms-playwright`) disappeared between runs, probably from system cache cleanup | Reinstalled the same build (`npx playwright install chromium`, already approved)                                                                                                                                                     |

## How to Verify This Phase

```bash
npm run typecheck && npm run lint && npm test
```

```bash
npm run build:e2e && npm run e2e
```

```bash
npm run dev
```

Then in the app:

1. Resize the window from wide to about 375px. The sidebar becomes a ☰ menu, Library columns step aside, and nothing overflows except the table, which scrolls sideways only if it must.
2. Library: add a Status filter, check its chip under the toolbar and remove it with ×. Select two rows and try Delete: a confirmation modal lists them.
3. Open a title: the drawer slides in over a dimmed backdrop, the stepper updates progress, and Esc closes it and puts focus back on the row.
4. Categories: type an existing name and check the inline error. Settings: edit a status label and check that the save bar appears, then Discard.
5. Press ⌘K and type "ani": "AniList" is offered.

## What Comes Next

Phase 6, the quality check:

- Build and confirm no console errors or warnings.
- Click through every flow.
- Check dark, light and mobile.
- Check contrast and keyboard access.
- Fix anything found.
- Record it all as a checklist table.
