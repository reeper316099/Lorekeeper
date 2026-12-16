# Phase 4: Component kit

Branch `arcane-library`. Only `components.css` and two tokens changed. No component code, names, roles or labels changed, so keyboard behaviour and the e2e name contract are untouched. The sidebar, top bar and screen layouts are still the Phase 3 look; they are Phases 5 and 6.

## Summary

- Primary buttons are now **wax seals** (fixed red, raised). Selected and "on" states are **verdigris**: segmented controls, tab indicator, pressed buttons, toggles, checkboxes.
- Cards, stats, dialogs and the detail drawer are **vellum** with faint paper grain and a hairline inner rule.
- Fields are ruled like ledger lines (heavier bottom edge, 17px text, 40px tall). Badges and tag chips are small labels (4px corners), not pills.
- Popovers, menus and dialogs are opaque. The scrim and popovers no longer blur.
- Everything I ran passes. No new dependencies.

## What changed

- `apps/web/src/styles/components.css`:
  - Buttons: wax primary (hover darkens, so the cream text keeps its contrast), stronger border, selected state verdigris.
  - Segmented control and tabs: verdigris underline; tab indicator 3px.
  - Badge and chip: 24px, 4px corners, thin tinted border. Count badge stays round.
  - Progress: 8px (6px small) on a recessed track with a hairline.
  - Card, stat, modal, side sheet: paper grain plus vellum, inner highlight rule.
  - Inputs, selects, search: ruled-line look, brass focus border, 2px ring.
  - Toggle and checkbox: verdigris when on.
  - Scrim, popover, side-sheet footer: blur and translucency removed.
- `apps/web/src/styles/tokens.css`: new `--on-secondary` (dark ink on dark verdigris, cream on light verdigris).
- `apps/web/src/styles/tokens.test.ts`: new pairs `--on-secondary` on `--secondary`, and cream on the wax **hover** colour (≥4.5 in both themes).

## Evidence

Captures (invented data only) in `scratch/captures/after-p4/`, 42 images, gitignored. Looked at: dark dashboard (wax "Add title", stat cards with grain, verdigris "All" tab) and light "Add a title" dialog (ruled fields, verdigris segmented control, wax button). Both read clearly.

| Measure   | Phase 3 | Phase 4 |
| --------- | ------- | ------- |
| Main CSS  | 88.0 kB | 87.4 kB |
| JS, fonts | same    | same    |

## Checks run

- Prettier: ran and passed.
- Typecheck: ran and passed (0 errors).
- Lint and design check: ran and passed.
- Unit tests: ran and passed, 69 of 69 (includes the new contrast pairs).
- Production build: ran and passed, no warnings.
- End-to-end: ran and passed. axe WCAG 2.1 AA in dark and light, 0 violations; keyboard, focus trap and reduced motion pass. 5 passed, 3 opt-in specs skipped.
- Capture spec: ran and passed (42 images).
- Perf spec: **not run** this phase (no script or bundle changes).
- Wails webviews: **not run**.
- Component dev gallery: **not built** (A8 is not approved), so states like disabled, loading, error and every size were checked only where the captures show them, not exhaustively.

## Parity Map

No rows ticked yet (ticked at Phase 9). Behaviour code is unchanged this phase; the smoke flow, links flow and keyboard e2e still pass.

## Decisions

- Primary = wax. The accent setting still recolours brass (links, focus, avatar, progress fill, focus ring), but no longer the primary button. This is a visible change from before; say so if you want primary buttons to follow the accent instead.
- Only buttons were stripped to a transform-only transition. Colour fades remain on some other controls (nav, cards, tabs now none). Phase 7 (motion) will remove or justify every remaining non-transform, non-opacity animation. Known deviation until then.
- `.badge.status` dots and tag chips keep their meaning colours; only the shape changed.
- Blur removed everywhere in the shared kit. A few blurs remain in `screens.css` and `shell.css` (cover badges, top bar, one popover); they belong to Phases 5 and 6.

## Problems and risks

- A custom accent that is very light will make `--primary-text` links hard to read; the clamp comes in Phase 6, as agreed.
- Scrim opacity (66% dark) now does all the work without blur; text behind a dialog is dimmed but still legible. This looked fine in captures.
- Components not shown in any capture (slider, swatches, tooltip, skeleton) were restyled only through shared tokens and not looked at.

## Approval List updates

None. A1, A2, A4, A5 and A8 remain open.

## Needs from me

- "Go" for Phase 5 (shell and Atrium).
- Whether primary buttons should stay wax or follow the accent colour.
- Whether to build the dev component gallery (A8) so Phase 4's states can be reviewed in one place.

## Next phase

Phase 5: the shell and the Atrium: leather rail with brass active marker, wooden top bar, round wax "+" button, Atrium home with the arch, lamp and astrolabe watermark, ribbon-style navigation.
