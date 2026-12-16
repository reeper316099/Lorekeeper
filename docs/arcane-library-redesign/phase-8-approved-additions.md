# Phase 8: Approved additions

Branch `arcane-library`. Built exactly the two items you approved: **A1 Plain reading** and **A2 Ambient light**. A4 (global Ledger), A5 (customisable Atrium) and A8 (component gallery) were not approved and were not built.

## Summary

- **Settings > Appearance** has two new switches: **Plain reading** and **Ambient light**.
- **Plain reading** removes textures, the vignette, the lamp glow, ornaments and all motion. Colours and layout stay the same. It works for every screen and both themes.
- **Ambient light** is a very slow candle flicker: a warm pool in the top-left corner whose opacity drifts between 82% and 100% over 7 seconds. It is on by default, off under Plain reading, under the OS "reduce motion" setting, under "more contrast" and under forced colours.
- Both choices are saved with the other appearance settings on this computer and applied before first paint, so there is no flash.
- Everything I ran passes, including a new e2e test for the switches and an axe audit with Plain reading on.

## What changed

- `lib/store.ts`: `plain` (default off) and `ambient` (default on), both persisted. No version bump needed (additive).
- `App.tsx`: sets `data-plain` and `data-ambient` on `<html>` (`data-ambient` only when ambient is on and plain is off).
- `public/theme-init.js`: reads both from the saved state before first paint.
- `components/Settings.tsx`: two `Toggle` switches (accessible names "Plain reading" and "Ambient light"). The ambient switch is disabled while Plain is on.
- `styles/base.css`: `lk-flicker` keyframes (opacity only) and the `body::after` lamp pool, hidden by reduced-motion, more-contrast and forced-colours media queries.
- `styles/screens.css`: toggle rows fill their setting row.
- Tests: `e2e/appearance.spec.ts` (new), a Plain-reading axe test in `e2e/a11y.spec.ts`, a store default test. The axe helper now waits only for animations that finish (the flicker never does).
- No new packages. The settings are not sent to the Go server or `settings.json`; they are local to this computer, like sidebar and view choices.

## Evidence

- `appearance.spec.ts` checks, in the running app: ambient is on by default and exactly one `lk-flicker` animation runs; switching ambient off stops it; switching Plain on removes `data-ambient`, disables the ambient switch, stops the animation, sets `--tex-paper` to `none` and `--vignette` to `0`, hides `.ornament`, drops button transitions under 1 ms; and Plain stays on after a reload.
- axe WCAG 2.1 AA with Plain on: 0 violations on Settings, Dashboard and Library in both themes.
- I looked at the Settings capture (both switches, ambient on) and a Plain-reading dashboard in light theme: flat panels, no astrolabe, no divider ornament, all text readable.

| Measure                   | Phase 7  | Phase 8  |
| ------------------------- | -------- | -------- |
| Main CSS                  | 87.3 kB  | 87.8 kB  |
| Main JS                   | 149.6 kB | 150.3 kB |
| First contentful paint    | 60 ms    | 48 ms    |
| Dashboard ready           | 88 ms    | 77 ms    |
| Dashboard to library rows | 79 ms    | 80 ms    |
| JS heap after library     | 18.4 MB  | 16.3 MB  |

(Timings vary a few ms per run; I read no meaning into the improvement.)

## Checks run

- Prettier (whole repo), typecheck, lint plus design check (including the motion rule): ran and passed.
- Unit tests: ran and passed, 91 of 91.
- Production build: ran and passed, no warnings.
- End-to-end: ran and passed, 7 passed (the two new ones included), 3 opt-in specs skipped. Includes axe in both themes with and without Plain, keyboard, focus trap, reduced motion, smoke and links flows.
- Perf spec: ran and passed (single run).
- Ambient light off under the OS reduce-motion setting: **not run** in a browser. The CSS media query is there, and the older reduced-motion e2e still passes, but no test sets the OS preference and then looks for the flicker.
- CPU cost of the flicker: **not measured**. It animates opacity on one fixed layer, which should be cheap, but I did not profile it. Heap and timings above were measured with it on.
- Wails webviews (WKWebView, WebView2, WebKitGTK): **not run**.

## Parity Map

No rows ticked yet (Phase 9). Settings rows (appearance) gained two items; existing ones (theme, accent, density, default library) were not changed and still work in the e2e flows.

## Decisions

- Ambient light is **on by default**. It is a gentle effect with an obvious off switch, and it disables itself for people who ask for reduced motion. If you prefer it off by default, it is a one-word change.
- Plain reading overrides Ambient: with Plain on, the ambient switch shows off and is disabled, and your ambient choice is remembered for when Plain is turned off.
- Local storage only, not `settings.json`, to avoid touching the Go schema and tests in a look-only redesign. The cost: these two choices do not follow you if you move to another computer or edit the settings file by hand.
- No sound (A6 was dropped earlier).

## Problems and risks

- If the Wails webview on some platform renders the fixed full-window layer badly, Ambient light off or Plain reading is the escape hatch, but I could not test that.
- The flicker is subtle by design (about 18% swing on a faint glow). On a bright light theme it may be hard to see; that is deliberate.

## Approval List updates

A1 done, A2 done. A4 (Ledger), A5 (customisable Atrium) and A8 (gallery) were not approved and are closed as "not built" unless you say otherwise.

## Needs from me

- "Go" for Phase 9 (final verification and parity sign-off).
- Whether ambient light should be on or off by default.

## Next phase

Phase 9: full verification. Every Parity Map row exercised and ticked, all checks re-run on a clean tree, final captures at 375, 768 and 1440 px in both themes, a contrast report, and a list of anything not verified.
