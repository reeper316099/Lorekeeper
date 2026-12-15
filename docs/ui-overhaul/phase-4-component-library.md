# Phase 4: Component Library

**Status:** Complete
**Date:** 2026-12-15
**Branch:** ui-redesign

## Goal

Give every screen one shared set of polished building blocks, built only on the Phase 3 tokens. Screens should stop hand-styling buttons, inputs, badges, overlays and charts.

## What I Did

1. Installed the approved dependency `lucide-react@^1.92.0` (ISC) in `apps/web`. I checked that all 60+ icons the library needs exist in that version.
2. Split the old single-file `components/ui.tsx` (310 lines, 22 hand-drawn icons) into a library folder, `components/ui/`, with one file per family and an `index.ts`. Existing `import … from './ui'` lines keep working without edits.
3. Built the icon layer (`Icon.tsx`):
   - A typed map of semantic names to Lucide glyphs. Unknown names are now a TypeScript error instead of silently drawing a book.
   - Fixed the two call sites typed as `string` (`Palette.tsx`, `Shell.tsx`).
4. Built the components below and their styles in a new `styles/components.css`, which uses tokens only.
5. Removed the old copies of those styles from `styles/app.css`: buttons, segmented control, chips, inputs, popover/modal/toasts, empty, stat, badge-n, cover, bar, maptable and cat-dot. Otherwise the old rules, which load later, would have overridden the new ones.
6. Renamed the Library card-grid item from `.card` to `.tile` (`Library.tsx`, `app.css`), so `.card` now means the shared Card component.
7. Rewrote `components/charts.tsx` on chart and status tokens:
   - The Donut has a legend list, rounded gaps between slices, a hover emphasis and percentages for screen readers.
   - VBars use jade and grow in with a stagger.
   - HBars use the shared progress style.
   - The Heatmap uses a jade ramp, shows a total summary ("N updates in 26 weeks") and a Less/More scale, instead of "Hover a day".
8. `Dashboard.tsx`: the status donut now uses `statusColor()` (the `--status-*` tokens) instead of a local colour table that painted "in progress" in the brand colour.
9. Fixed the audit's React key bug in `HelpModal` (`Shell.tsx`): it now uses keyed `Fragment`s.
10. Ran typecheck, lint, unit tests (42) and Prettier. Built the e2e bundle. Checked the Library, Dashboard and Add-title modal in the browser.

## Files Created

- `apps/web/src/components/ui/index.ts`: the public entry for the library; re-exports everything.
- `apps/web/src/components/ui/Icon.tsx`: `Icon` and the `ICONS` semantic-name → Lucide map; `IconName` type.
- `apps/web/src/components/ui/Button.tsx`: `Button`, `IconButton`, `buttonClass()`.
- `apps/web/src/components/ui/Form.tsx`: `Field`, `Input`, `Textarea`, `Select`, `SearchInput`, `Toggle`, `Checkbox`, `Slider`.
- `apps/web/src/components/ui/Display.tsx`:
  - Badges: `Badge`, `StatusBadge`, `Chip`, `Kbd`.
  - Media: `ProgressBar`, `Cover`, `Avatar`.
  - Layout: `Card`, `StatCard`, `PageHeader`, `Tabs`, `Segmented`.
  - Status helpers: `STATUS_ORDER`, `GENERIC_STATUS`, `statusColor()`, `initials()`.
- `apps/web/src/components/ui/Overlay.tsx`: `Modal`, `Sheet`, `Popover`, `Menu`, `Tooltip`, `MultiSelect`, `Toasts`.
- `apps/web/src/components/ui/States.tsx`: `Empty`, `ErrorState`, `Skeleton`, `Loading`, `SkeletonRows`.
- `apps/web/src/styles/components.css`: styles for every component above, plus table, list and chart styles.
- `docs/ui-overhaul/phase-4-component-library.md`: this file.

## Files Modified

- `apps/web/package.json`, `package-lock.json`: added `lucide-react`.
- `apps/web/src/main.tsx`: imports `components.css` after `base.css` and before `app.css`.
- `apps/web/src/styles/app.css`: removed everything that moved into `components.css`, and renamed `.card` to `.tile`. It now holds only screen layout, which Phase 5 replaces.
- `apps/web/src/components/charts.tsx`: rewritten on tokens and classes (see step 7).
- `apps/web/src/components/Dashboard.tsx`: `statusColor()` replaces `STATUS_COLORS`.
- `apps/web/src/components/Library.tsx`: the grid item class is now `tile`.
- `apps/web/src/components/Shell.tsx`: keyed fragments in `HelpModal`; `IconName` typing.
- `apps/web/src/components/Palette.tsx`: `IconName` typing.
- **Deleted** `apps/web/src/components/ui.tsx`, replaced by the `ui/` folder.

## Component Reference

All components are imported from `apps/web/src/components/ui` (for example `import { Button } from './ui'`). The class names in the CSS column are the styling API; legacy markup that uses them gets the new look too.

### Icon (`ui/Icon.tsx`)

- **What:** Lucide icons by semantic name (`search`, `plus`, `library`, `dash`, `import`, `behind`-style names and so on; 64 names in total).
- **Props:** `size` (default 18), `strokeWidth` (default 2), `filled` (for an active star or heart).
- **Accessibility:** always `aria-hidden`. The parent control carries the label.

```tsx
<Icon name="library" size={16} />
<Icon name="star" filled />
```

### Button / IconButton (`ui/Button.tsx`, CSS `.btn`)

| Variant               | Class                                     | Look                                                 |
| --------------------- | ----------------------------------------- | ---------------------------------------------------- |
| `secondary` (default) | `.btn`                                    | Elevated surface, strong border on hover             |
| `primary`             | `.btn.primary`                            | Ember gradient, `--glow-primary`, lifts 1px on hover |
| `ghost`               | `.btn.ghost`                              | Transparent; tinted on hover                         |
| `subtle`              | `.btn.subtle`                             | Brand-tinted fill with `--primary-text`              |
| `danger`              | `.btn.danger` (`.solid` for a filled red) | Red text; red tint on hover                          |

- **Sizes:** `sm` (30px), `md` (36px), `lg` (44px).
- **States:**
  - Hover.
  - Pressed: `scale(.98)`, moves 1px down.
  - Focus: `--focus-ring`.
  - Disabled: 50% opacity.
  - `loading`: spinner, `aria-busy`, disabled.
  - `aria-pressed` / `.is-active`: tinted toggle state.
- **Extras:** `icon` / `iconRight`, and `kbd="⌘K"` to show a shortcut hint.
- **IconButton:** square. `label` is required and becomes `aria-label` and `title`.

```tsx
<Button variant="primary" icon="plus" kbd="N">Add title</Button>
<Button loading>Saving…</Button>
<IconButton icon="close" label="Close dialog" size="sm" onClick={close} />
```

### Form controls (`ui/Form.tsx`, CSS `.field`, `.input`, `.select`, `.textarea`, `.search-input`, `.toggle`, `.checkbox`, `.slider`)

- **`Field`:** label, control, hint and error, with generated `id` / `aria-describedby` / `aria-invalid`. The error line has `role="alert"` and an icon.
- **`Input`, `Textarea`:** 36px minimum height, `--border-strong` outline (≥ 3:1), brand focus halo, red border when invalid.
- **`Select`:** native select with a Lucide caret. `.select.inline` is the compact pill used in table rows; it is tinted by status with `tone-<status>`.
- **`SearchInput`:** pill-shaped, with a leading icon, an optional `kbd` hint and a clear button when it has a value.
- **`Toggle`:** a `role="switch"` button with a spring-animated thumb (`--ease-spring`), label and description.
- **`Checkbox`:** a restyled native checkbox (an animated check drawn in CSS), with an optional inline label. Every plain `input[type=checkbox]` in the app gets the same look.
- **`Slider`:** a native range input with a filled track (`--pct`) and a visible `<output>` value.
- **Swatches:** `.swatches` / `.swatch[aria-pressed]` for colour pickers.

```tsx
<Field label="Title" hint="As it appears on the cover" error={err}>
  {(a) => <Input {...a} value={title} onChange={(e) => setTitle(e.target.value)} />}
</Field>
<Toggle label="Compact rows" checked={compact} onChange={setCompact} />
<Slider label="Minimum score" min={1} max={10} value={min} onChange={setMin} />
```

### Badges, chips, keys (`ui/Display.tsx`, CSS `.badge`, `.chip`, `kbd`)

- **`Badge`:** tones `neutral`, `primary`, `success`, `warning`, `danger`, `info`, `violet`. Each is a tinted fill with AA "ink" text. Optional icon.
- **`StatusBadge`:** a coloured dot plus the library's own status name, with colours from `--status-<status>`. The legacy `.chip.tone-<status>` gets the same colours.
- **`Chip`:** an outlined tag with an optional colour dot and an optional remove button (`removeLabel` for screen readers).
- **`Kbd`:** a keyboard key cap.

```tsx
<StatusBadge status="in_progress" label="Reading" />
<Badge tone="warning" icon="clock">2 behind</Badge>
<Chip onRemove={() => drop(t)} removeLabel={`Remove tag ${t}`}>{t}</Chip>
```

### ProgressBar (`ui/Display.tsx`, CSS `.progress`)

- **Tones:** `primary` (gradient), `success`, `info`, `warning`.
- **Sizes:** `md` (6px), `sm` (4px).
- **Behaviour:** `role="progressbar"` with min/max/now. The width animates over `--dur-slow`.

```tsx
<ProgressBar value={141} max={200} label="Chapter progress" />
```

### Cover / Avatar (`ui/Display.tsx`, CSS `.cover`, `.avatar`)

- **`Cover`:** the real cover art when linked. Otherwise a generated cover: the category colour blended toward a hue picked from the title's hash, a highlight bloom and the initials. Neighbours in the same category now look distinct (audit #7).
  - Sizes: a number (width, 1.4:1 ratio) or `'fill'`.
  - A broken image falls back to the generated cover through React state.
- **`Avatar`:** a round image or initials on the brand gradient.

```tsx
<Cover entry={entry} color={category.color} size={40} />
```

### Card / StatCard (`ui/Display.tsx`, CSS `.card`, `.card-grid`, `.stat`)

- **`Card`:** a content card with an optional title, icon chip, description and action slot. Pass `span` (1–3) inside `.card-grid` (an auto-fill grid with a 320px minimum).
  - Variant: `.card.interactive` (hover lift and brand border).
- **`StatCard`:** a caption label, a large tabular number (count-up animation), a hint and an optional tone icon.
  - Clickable when `onClick` is set (it then renders a real `<button>`).
  - The warning tone uses `--warning-ink`, which fixes audit #6 (1.8:1 → AA).

```tsx
<StatCard label="Behind the recap" value={18} icon="clock" tone="warning" onClick={openBehind} hint="View them" />
<Card title="Status" icon="activity" action={<Button size="sm" variant="ghost">See all</Button>}>…</Card>
```

### PageHeader (`ui/Display.tsx`, CSS `.page-header`)

- **What:** the same header on every screen: optional eyebrow, an `h1`, a description, a right-aligned action area, and an optional row below (tabs or filters). This fixes audit #9.

```tsx
<PageHeader
  title="Library"
  description="114 titles"
  actions={
    <Button variant="primary" icon="plus">
      Add title
    </Button>
  }
/>
```

### Tabs / Segmented (`ui/Display.tsx`, CSS `.tabs`, `.seg`)

- **`Tabs`:** `role="tablist"` / `tab` with `aria-selected` and a roving tabindex. ← / → move between tabs. The gradient indicator slides with `--ease-in-out`, and optional counts show as pills.
- **`Segmented`:** a `role="group"` of `aria-pressed` buttons, with an optional icon per option. Sizes `sm` and `md`.

```tsx
<Tabs label="AniList sections" value={tab} onChange={setTab}
  tabs={[{ value: 'review', label: 'Match review', count: 12 }, { value: 'import', label: 'Import' }]} />
<Segmented label="View" value={view} onChange={setView}
  options={[{ value: 'table', label: '', icon: 'rows', ariaLabel: 'Table view' }, { value: 'grid', label: '', icon: 'grid', ariaLabel: 'Card view' }]} />
```

### Modal (`ui/Overlay.tsx`, CSS `.modal`)

- **What:** a dialog with `aria-modal` and `aria-labelledby`, a focus trap (`lib/focus.ts`) that restores focus on close, Escape to close, and a scrim click to close.
- **Layout:** header with title, description and a close button; scrollable body; optional footer.
- **Sizes:** `sm`, `md`, `lg`.
- **Motion:** pops in with `lk-pop` over `--dur-slow`.

```tsx
<Modal
  title="Delete “Isekai”"
  description="This can't be undone."
  onClose={close}
  footer={
    <>
      <Button onClick={close}>Cancel</Button>
      <Button variant="danger" className="solid">
        Delete
      </Button>
    </>
  }
>
  …
</Modal>
```

### Sheet (`ui/Overlay.tsx`, CSS `.side-sheet`)

- **What:** a side drawer (right or left) with a scrim. Header (hero gradient), scrolling body and a glass footer. Focus is trapped and Escape closes it. It slides in over `--dur-slow`.
- **Note:** the class is `side-sheet` because `.sheet` is already used by the import wizard's workbook-sheet panels.

```tsx
<Sheet
  label="Title details"
  onClose={close}
  header={<h2>{title}</h2>}
  footer={<Button variant="danger">Delete</Button>}
>
  …
</Sheet>
```

### Popover / Menu / MultiSelect / Tooltip (`ui/Overlay.tsx`, CSS `.pop`, `.menu-item`, `.tip`)

- **`Popover`:** a glass panel (`--glass-bg`, blur and saturate) that closes on an outside click or Escape. Align left or right.
- **`Menu`:** `role="menu"` with ↑/↓ navigation. The first item gets focus on open. Items can have an icon, be `danger` or be disabled.
- **`MultiSelect`:** a filter button with an active count badge (`.filter-btn.is-active`), an optional search box, styled checkboxes and a "Clear …" action.
- **`Tooltip`:** a hover or focus label linked to its trigger with `aria-describedby`. It appears after 300ms. Top or bottom.

```tsx
<Menu label="Title actions" items={[{ label: 'Delete', icon: 'trash', danger: true, onSelect: del }]}
  trigger={({ toggle }) => <IconButton icon="more" label="More actions" onClick={toggle} />} />
<Tooltip label="Command palette (⌘K)"><IconButton icon="command" label="Command palette" /></Tooltip>
```

### Toasts (`ui/Overlay.tsx`, CSS `.toast`)

- **What:** a glass toast with a tone icon (success, error, info), the message, an optional action (Undo, Open), a dismiss button, and a 2px timer bar that runs for the toast's lifetime (4s, or 7s with an action).
- **Accessibility:** a `role="status"` live region. The enter animation uses `--ease-spring`.
- **API:** unchanged (`useUI().toast({...})`).

### Empty / ErrorState / Skeleton / Loading / SkeletonRows (`ui/States.tsx`, CSS `.empty`, `.skeleton`)

- **`Empty`:** an illustrated badge (a tilted gradient tile inside a dashed glow ring), a title, help text and an action row. `compact` for in-card use.
- **`ErrorState`:** a red badge, `role="alert"` and a retry action slot.
- **`Skeleton`:** a shimmer block (flat under reduced motion).
- **`Loading`:** wraps skeletons with `aria-busy` and one screen-reader label.
- **`SkeletonRows`:** placeholder list rows (cover, two lines, pill) that fade out down the list.

```tsx
<Empty icon="search-empty" title="No matches" actions={<Button onClick={reset}>Clear filters</Button>}>Try fewer filters.</Empty>
<ErrorState title="Couldn't reach Lorekeeper" actions={<Button icon="refresh" onClick={retry}>Retry</Button>} />
<Loading label="Loading library"><SkeletonRows rows={10} /></Loading>
```

### Tables and lists (CSS `.table`, `.maptable`, `.th-sort`, `.list`)

- **`.table` / `.maptable`:** a sticky caption-style header, divider rows, a hover highlight, and `.zebra` for striped rows.
- **`.th-sort`:** a header button for sortable columns.
- **`.list`:** a divided vertical list for dashboard cards.
- **Library table:** it stays virtualised (TanStack Virtual) and is restyled in Phase 5 with these tokens.

### Charts (`components/charts.tsx`, CSS `.donut`, `.vbars`, `.hbars`, `.heatmap`)

- **`Sparkline`:** a unique gradient id per instance (it used to share one id, `spark`).
- **`Donut`:** status colours, a legend list, hover emphasis.
- **`VBars`:** a jade gradient, staggered grow-in, and an accessible label that lists every value.
- **`HBars`:** clickable rows (when `onPick` is set) on the shared progress bar.
- **`Heatmap`:** a jade ramp, a total summary and a Less/More legend.

## Key Decisions and Reasoning

- **`lucide-react` over hand-copied SVGs:** it gives a consistent 2px-stroke family, is tree-shaken (only used icons ship), carries an ISC licence and is approved. Semantic names (`import`, `behind`, `backup`) keep call sites stable if a glyph changes later.
- **Class names are the styling API:** components render the same classes the old markup used (`.btn primary sm`, `.seg`, `.chip tone-*`, `.select inline`). Every screen picks up the new design immediately, even before Phase 5 converts its markup to components. Nothing breaks halfway.
- **Kept the e2e contract:** no accessible name used by the Playwright specs changed. New controls add names ("Close dialog", "Dismiss notification", "Clear search") rather than renaming existing ones.
- **Status colours via CSS custom properties (`--s` / `--s-ink`):** one rule set styles badges, legacy chips and inline status selects, and every pairing is covered by the Phase 3 contrast test.
- **Glass only on floating layers:** popovers, toasts and the sheet footer. Cards stay solid for legibility, as the brief says to use glass sparingly.
- **Generated covers seeded by the title hash:** deterministic (the same title always gets the same art) and cheap (pure CSS gradients, no canvas or images).
- **Alternatives considered:**
  - A headless library (Radix or React Aria): excellent accessibility, but it would mean several new dependencies and a much larger change. The existing focus trap and the ARIA patterns here cover the app's needs.
  - CSS Modules: they would need every component's markup changed at once. Global BEM-ish classes match the existing codebase.

## Problems Hit and How They Were Solved

| Problem                                                                                                                                               | Fix                                                                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.card` meant the Library grid item in `app.css`, which clashed with the new Card component                                                           | Renamed the grid item to `.tile` in `Library.tsx` and `app.css`                                                                                                                                                                                                                 |
| `.sheet` already styles the import wizard's workbook panels                                                                                           | Named the drawer component's classes `side-sheet*`                                                                                                                                                                                                                              |
| `app.css` loads after `components.css`, so leftover old rules (`.cover`, `.bar`, `.cat-dot`, `.maptable`) overrode the new ones                       | Found the overlaps with a selector diff and deleted them from `app.css`                                                                                                                                                                                                         |
| Strict `IconName` typing failed in `Palette.tsx` and `Shell.tsx`                                                                                      | Typed their icon fields as `IconName`                                                                                                                                                                                                                                           |
| `npm run e2e` could not start Chromium: the cached Playwright browser (`chromium_headless_shell-1248`) doesn't match the installed Playwright version | Not fixed yet. Installing the matching browser (`npx playwright install chromium`) downloads about 90 MB from Playwright's CDN, so it is held for the user's OK and planned for Phase 6. Typecheck, lint, unit tests, the production build and a manual browser check all pass. |

## How to Verify This Phase

```bash
npm ci
```

```bash
npm run typecheck && npm run lint && npm test
```

```bash
npm run dev
```

Then check:

- Library: status pills are blue for "Reading" (not brand red), icons are Lucide outlines, and the filter buttons show a count badge when active.
- Dashboard: the status donut is mostly blue (in progress), score bars are jade, and the heatmap shows a total and a Less/More scale.
- Press N: the modal has a title, a close button and a focus halo on the input. Press Esc to close it.
- Delete a title, then press Undo in the toast: the toast has an icon, the action and a timer bar.

## What Comes Next

Phase 5 redesigns every screen with this library:

- A responsive shell (a slide-over sidebar under 900px, and no more 960px minimum width).
- A hero dashboard.
- A Library page header and a single-row toolbar, with a table that keeps the title column readable.
- The drawer rebuilt on `Sheet`.
- Consistent `PageHeader`s on Categories, Tags, Import, AniList and Settings.
- Most of the remaining inline styles replaced.
- UX touches: the AniList entry in the palette, and a sidebar that hides empty categories.
