# Phase 5: Shell and Atrium

Branch `arcane-library`. The frame of the app and the home screen. Navigation, routes, labels, shortcuts and data are unchanged.

## Summary

- The sidebar is now a **leather rail**: stitched inner edge, brass edge line, gold active marker, cream text. The top bar is **wood** with a brass rule.
- The Atrium (the Dashboard) is a **framed vellum plate** with an inner rule, a faint **astrolabe watermark** (verdigris) and a divider ornament below it. Stat cards are vellum.
- The room itself has a static **lamp glow** at the top and a **vignette**. Both are one fixed background layer behind all content.
- On a phone, "Add title" becomes a **round wax seal** with the `+`. The brand mark is the sigil (book under a crescent) in a brass medallion.
- Everything I ran passes.

## What changed

- `styles/shell.css`: leather rail (text colours from the leather tokens, hover and active states, brass marker, rail focus ring), wooden top bar (opaque, no blur), round primary button at phone width. The sidebar-collapse width animation and the skip link slide were removed (instant now).
- `styles/base.css`: the vignette layer also carries the lamp glow; rail focus ring.
- `styles/screens.css`: Atrium hero frame, inner rule, astrolabe and divider styles; stat cards in the hero lose their blur.
- `styles/tokens.css`: light leather grain softened (alpha .35 to .2) after the first capture looked blotchy.
- `components/Shell.tsx`: brand mark draws the sigil from the sprite. `components/Dashboard.tsx`: adds the astrolabe and divider ornaments (both `aria-hidden`).
- No new packages.

## Evidence

Captures (invented data only) in `scratch/captures/after-p5/`, 42 images, gitignored. Looked at: dark and light dashboard at 1360px, dark phone dashboard and light phone menu at 375px.

| Measure                   | Phase 4  | Phase 5  |
| ------------------------- | -------- | -------- |
| Main CSS                  | 87.4 kB  | 87.9 kB  |
| Main JS                   | 147.1 kB | 147.6 kB |
| First contentful paint    | n/a      | 60 ms    |
| Dashboard ready (median)  | n/a      | 91 ms    |
| Dashboard to library rows | n/a      | 75 ms    |
| JS heap after library     | n/a      | 19.6 MB  |

Baseline was FCP 56 to 60 ms, dashboard ready 76 to 91 ms, heap 16 to 17 MB. Dashboard ready sits at the top of that range and heap is about 2.5 MB higher (one run of 9 reloads, so treat it as roughly equal).

## Checks run

- Prettier, typecheck, lint plus design check: ran and passed.
- Unit tests: ran and passed, 69 of 69.
- Production build: ran and passed, no warnings.
- End-to-end: ran and passed. axe WCAG 2.1 AA, 0 violations in both themes; keyboard, focus trap and reduced motion pass. 5 passed, 3 opt-in specs skipped.
- Capture spec: ran and passed (42 images, two rounds).
- Perf spec: ran and passed (numbers above, a single run).
- Wails webviews: **not run**.
- Collapsed-rail mode (desktop): **not looked at** in a capture this phase. Its CSS is unchanged apart from the colours.
- Rail text over the leather grain in light theme: covered by the token test (6% worst case) and by axe, **not** by a pixel-level check of the real texture.

## Parity Map

No rows ticked yet (Phase 9). Shell rows S1 to S13 (navigation, search, theme toggle, collapse, mobile menu, skip link, shortcuts) still work: the smoke, links and keyboard e2e specs pass. The rail's category links and counts were seen in the captures.

## Decisions

- Labels stay plain ("Dashboard", "Library"). The Atrium, wings and shelves flavour goes in subtitles in Phase 7, as the Metaphor Map says.
- The vignette and lamp are one fixed layer behind the app (never over content), so no text sits under a tint and nothing needs a contrast exception.
- The astrolabe is a real inline SVG (not a CSS mask), so there is nothing to fall back from, and Plain reading hides it.
- I did not draw the arched-window threshold scene from the mockup. It would add height above the stats on a 375px phone for no function. Say if you want it on desktop only.

## Problems and risks

- The light-theme leather grain is still visibly mottled at 1x. It is legible and passes the checks, but if it looks like "dirty cardboard" to you the fix is a lower alpha or a solid rail. Your call.
- The collapsed rail shows only icons on leather; their colour is `--leather-muted` (4.5:1 or better against the leather).
- Remaining animations that are not opacity or transform: colour fades on a few shell controls were removed this phase, but cards, chips and the library rows still have some. Phase 7.
- A few `backdrop-filter` blurs remain in `screens.css` (cover badge, one popover). They are now blur 0 where they use `--glass-blur`, but three use fixed pixel values. Phase 6.

## Approval List updates

None. A1, A2, A4, A5 and A8 are still open.

## Needs from me

- "Go" for Phase 6 (the wings, one at a time). I will start with the Library and ask for a go after each screen group unless you say to do them all in one pass.
- Is the light leather texture acceptable, or should the light rail be solid?

## Next phase

Phase 6: the wings. Library as shelves (table and card views, spine-style rows), the Reading Desk drawer, Categories and Tags, Import / Export (the Bindery), AniList, Settings (including the accent swatches renamed to metals and inks with a contrast clamp), and the Ex Libris screen.
