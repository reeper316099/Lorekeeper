# Phase 3: Foundations

Branch `arcane-library`. Tokens, fonts and the base layer are rebuilt. Components, layouts and copy are untouched, so the app still looks like the old layout wearing the new colours and type. That is expected: Phases 4 to 6 restyle the parts.

## Summary

- The whole app now uses the Candlelit palette (dark default, "Daylit Reading Room" light), Cinzel for headings and EB Garamond for text, bundled locally.
- Every token name is unchanged, so no component needed edits. New tokens were added for the materials (wood, leather, brass, wax, lamp), textures, vignette and ornaments.
- Default accent is now **brass `#d2a24c`**. Saved settings that still hold the old orange default are upgraded; a colour you picked yourself is kept.
- A new design check fails the lint step on a hard-coded colour or an off-scale spacing/radius value. The first run found 13 colour literals and 33 off-scale values; all are fixed.
- Fonts went from 300 kB (10 files) to **133 kB (4 files)**.
- Everything I ran passes (see Checks run).

## What changed

- `apps/web/src/styles/tokens.css`: rewritten (palette, type scale, spacing, radii, shadows, textures, vignette, plain-reading hooks).
- `apps/web/src/styles/fonts.css` (new): `@font-face` for the Latin subsets only.
- `apps/web/src/styles/base.css`: Inter-only font features removed, lining numerals, heading tracking, themed scrollbars (standard plus `::-webkit` fallback), texture helpers, vignette, `.ornament`, Plain reading and forced-colours rules.
- `apps/web/src/components/ui/Ornaments.tsx` (new): the 8 original ornaments as one SVG sprite plus an `<Ornament name size />` component, mounted once in `App.tsx`. Not used on any screen yet.
- Colour literals moved to tokens in `components.css`, `screens.css`, `ui/Display.tsx`, `App.tsx`. The destructive solid button is now wax.
- `lib/store.ts`: `DEFAULT_ACCENT`, persist `version: 2` and a `migrate`. `Settings.tsx`: first swatch is brass; settings synced from the server treat the old ember default as unset.
- Packages: `+@fontsource-variable/cinzel`, `+@fontsource-variable/eb-garamond`, `-@fontsource-variable/inter`, `-@fontsource-variable/bricolage-grotesque` (approved as A7).
- `THIRD-PARTY-LICENSES.md` (new): both fonts (OFL 1.1, full text), lucide (ISC), a note that ornaments are original.
- `scripts/check-design.mjs` (new), wired into `npm run lint` and `npm run check:design`. `eslint.config.js` now ignores `scratch/` and `reference/`.
- Tests: `tokens.test.ts` gained wax, brass, leather, wood and grain tests (69 tests total). `store.test.ts` gained the accent default test.

## Evidence

After captures (invented data only) are in `scratch/captures/after-p3/` (42 images, gitignored), same names as `scratch/captures/before/`. Checked by eye: dark dashboard, light library table, dark drawer, dark phone library at 375px. No overflow, and text is readable in all four.

| Measure                     | Before (0.2.0)           | After                                |
| --------------------------- | ------------------------ | ------------------------------------ |
| Font files / size           | 10 / 300 kB              | 4 / 133 kB (Cinzel 2, EB Garamond 2) |
| CSS (main)                  | 82.1 kB                  | 88.0 kB                              |
| JS (index / vendor / react) | 143.2 / 179.7 / 218.8 kB | 147.1 / 179.7 / 218.8 kB             |
| Dashboard ready (median)    | 76 to 91 ms              | 75.6 ms                              |
| Dashboard to library rows   | 76 to 80 ms              | 77.7 ms                              |
| JS heap after library       | 16 to 17 MB              | 18.4 MB                              |

Textures are three tiled SVG data URIs of about 320 bytes each, static, drawn once and never animated.

## Checks run

- Prettier: ran and passed.
- Typecheck: ran and passed (0 errors).
- Lint (ESLint plus design check): ran and passed.
- Unit tests (Vitest): ran and passed, 69 of 69 (includes WCAG pairs in both themes and grain worst case: each text colour on its surface mixed 6% toward the text colour).
- Go tests: ran and passed (cached results from before; Go code is unchanged).
- Production build: ran and passed, no warnings.
- End-to-end (Playwright): ran and passed, 5 passed, 3 opt-in specs skipped. Includes axe WCAG 2.1 AA on every screen in both themes (0 violations), keyboard and focus-trap, and the reduced-motion check.
- Perf spec: ran and passed (numbers above, one run of 9 reloads; not repeated 3 times this time).
- Capture spec: ran and passed (42 images).
- Real Wails webviews (WKWebView, WebView2, WebKitGTK): **not run**. Never run in this project.
- Customised accent contrast: **not run**. See Problems.
- Plain reading toggle: only the CSS hook exists; **not run** because it has no UI (A1 not approved).

## Parity Map

No row is ticked yet; rows are ticked at Phase 9. This phase touched only look: the e2e smoke flow (import, search, filter, edit, export, restart) and links flow still pass. Rows S1 to S13 (shell and settings) were visually re-checked through the captures. Behavioural code was changed in exactly one place: the accent default and its saved-settings upgrade (S-appearance row).

## Decisions

- Kept every token name; changed values. This avoided touching 150 or so component rules.
- `--glass-blur` is 0 and panels are opaque. The brief says no glassmorphism.
- Light-theme `--text-muted` is `#523f2b` rather than the mockup's `#5f4b35`: on the wood bar the mockup value gave 4.23:1 (the new test caught it).
- Spacing scale for the design check: 0, 1, 2, 4, 8, 12, 16, 24, 32, 48, 64 px, plus `--space-1h` (6px). Odd values (3, 5, 7, 26, 40, 44) were mapped to the nearest step. Margins of 1 and 2 px are allowed for hairlines.
- Text colours the app computes for a user-chosen accent, the default accent hex and the swatch list are data, not styling, so they carry a `design-ok` marker.
- Only Latin subsets of the fonts ship. Characters outside them (for example Greek or Cyrillic titles) fall back to Georgia per character. Latin Extended (romanised titles with macrons) is covered for Cinzel only; **EB Garamond Latin Extended was left out to save 114 kB**, so a macron falls back to Georgia for that character. Say if you want it added back.

## Problems and risks

- **EB Garamond Latin Extended is not bundled** (above). The cost of adding it is 114 kB regular and 89 kB italic.
- **A customised accent is not contrast-checked.** `--primary-text` is derived from the chosen colour; a very dark or very light accent may fall under 4.5:1 for link-like text. Phase 6 renames the swatches and adds a clamp plus a test, as agreed.
- The shared schema default (`packages/shared/src/schemas.ts`) and the Go test data still say `#FF6B3D`. The UI treats that value as "never chosen" so the brass default shows. A user who deliberately picked exactly that orange will also be moved to brass. I judged that rare enough not to touch Go and shared code in a look-only redesign.
- Headings are Cinzel, which is capital-only in feel and wider than Bricolage. I checked the Library table and the 375px layout; long titles still truncate with an ellipsis. Wider layouts will be re-checked in each later phase.
- Heap is up about 1.5 MB and CSS about 6 kB. Both are small.

## Approval List updates

No change. A1 (Plain reading setting), A2 (ambient toggle), A4 (Ledger), A5 (custom Atrium) and A8 (gallery) are still open. Nothing for them was built; only the CSS hook for A1.

## Needs from me

- Your "go" for Phase 4 (component kit).
- A decision on EB Garamond Latin Extended (add 114 kB, or keep the per-character Georgia fallback).

## Next phase

Phase 4: the component kit. Wax-seal primary buttons, ribbon tabs, vellum cards and panels, spine-style rows, book-style form fields, in dark and light, with the same names and keyboard behaviour.
