# Phase 6: The wings

Branch `arcane-library`. Every screen group is restyled. Behaviour, data, routes, labels and shortcuts are unchanged. Two small functional additions were already approved: the accent colour clamp (Phase 0) and the Ex Libris card (A3).

## Summary

- **Library table** is a ledger: leather header band (sorted column in gold), vellum rows with ruled lines, verdigris for selected rows and a brass marker for the keyboard cursor. **Card view** tiles are volumes with a brass lower edge and a verdigris selection ring.
- **Reading Desk (detail drawer)**: vellum page with a brass spine edge and a soft gutter shadow; quick-edit panel on paper.
- **Categories, Tags, Import / Export, AniList, Settings** pick up the vellum cards, ruled fields, wax and verdigris from the kit. Selected rows are verdigris.
- **Accent swatches are renamed** to metals and inks (Brass, Gold leaf, Copper, Silver, Madder, Verdigris, Indigo, Violet ink, Sepia, Moss). A new clamp guarantees link and label ink is at least 4.5:1 for any accent, including a custom one.
- **Ex Libris**: a card at the bottom of Settings with the bookplate, version, and the font and icon credits.
- Remaining blurs and glass backgrounds are gone. All checks I ran pass.

## What changed

- `styles/screens.css`: Library header band, table (leather header, vellum rows), tiles, art badge, bulk bar, drawer quick panel and title, selected-row colours, Ex Libris bookplate. All `backdrop-filter` and `--glass-bg` uses removed (none left anywhere in the app CSS). Large radii reduced to 12px.
- `styles/components.css`: drawer gets a brass edge and gutter shadow; toast is opaque.
- `components/Settings.tsx`: swatch list is now `{hex, name}` with accessible names ("Accent Brass"); help text updated; Ex Libris card added.
- `lib/accent.ts` (new) and `packages/shared/src/color.ts`: `contrastRatio` and `accentInk`. `App.tsx` sets `--ink-dark` and `--ink-light` from the accent; `tokens.css` uses them for `--primary-text`, with the previous derived colour as fallback.
- `public/theme-init.js`: ignores the old ember default so it cannot flash before the app upgrades it to brass.
- Tests: `accent.test.ts` (18 accents x 2 themes), a token test that the clamp's surfaces equal the real `--surface-hover`, and the token resolver now understands `var(--x, fallback)`.
- No new packages.

## Evidence

Captures (invented data only) in `scratch/captures/after-p6/`, 42 images, gitignored. Looked at: dark library table, light card view, dark settings (swatches, field labels). The table, cards and settings read clearly.

| Measure                   | Phase 5  | Phase 6  |
| ------------------------- | -------- | -------- |
| Main CSS                  | 87.9 kB  | 88.3 kB  |
| Main JS                   | 147.6 kB | 149.4 kB |
| First contentful paint    | 60 ms    | 60 ms    |
| Dashboard ready           | 91 ms    | 92 ms    |
| Dashboard to library rows | 75 ms    | 79 ms    |
| JS heap after library     | 19.6 MB  | 16.3 MB  |

## Checks run

- Prettier, typecheck, lint plus design check: ran and passed.
- Unit tests: ran and passed, 90 of 90 (was 69). New: accent clamp (36 cases plus a property check), surface-match test.
- Production build: ran and passed, no warnings.
- End-to-end: ran and passed. axe WCAG 2.1 AA 0 violations in both themes; keyboard and reduced motion pass; smoke flow (import, search, filter, edit, export, restart) and links flow pass. 5 passed, 3 opt-in specs skipped.
- Capture spec: ran and passed (42 images).
- Perf spec: ran and passed (single run of 9 reloads).
- Go tests: ran and passed (Go unchanged).
- Wails webviews: **not run**.
- A customised accent in the real UI: **not run**. The clamp is unit tested against the surface colours, but I did not pick an extreme colour in the running app and look at it.
- Looked at by eye: only the three captures named above. The drawer, Import, AniList, Categories, Tags and the phone layouts were **not individually reviewed** this phase (captured, but not opened); axe passed on all of them.
- The clamp checks ink on the lightest and darkest page surface. It does not check an accent used as a fill against a surface (for example a progress fill needs 3:1). Not tested.

## Parity Map

No rows ticked yet (Phase 9). The e2e smoke and links flows exercise import, search, filter, edit, export, restart persistence and drawer links, and still pass. The new Settings card only reads the version already shown there.

## Decisions

- The ledger header is leather, matching the rail, and the rows stay vellum. Rows keep their fixed heights, so the virtualised table is unchanged.
- No planks or per-row shelves behind the card grid. The grid is virtualised; adding a shelf element per row risked scroll bugs for little gain. The brass lower edge on each tile carries the idea.
- Ex Libris is a card in Settings, not a new route. That keeps the navigation and the e2e name contract unchanged. Say if you want a separate sidebar entry.
- Swatches changed meaning of the default order: Brass first. A saved accent that is not in the list is shown as the custom colour, as before.
- The accent still never recolours the wax button or the Atrium's verdigris.

## Problems and risks

- Because link ink is now set from JavaScript, the first frame uses the CSS fallback colour for a custom accent, then updates on mount. For the default brass the two are nearly identical; for a custom accent a link could change shade once at startup.
- A very light or very dark custom accent can still make fills (the progress bar, the avatar) low-contrast against the page. Fills are decoration, not text, but a 3:1 check is missing.
- Colour fades remain on some library rows, tiles and chips. Phase 7.
- The long `screens.css` still has other decorative gradients (`--gradient-primary` bars in a few places) I did not touch.

## Approval List updates

A3 (Ex Libris) is done, as a Settings card. A1, A2, A4, A5 and A8 are still open.

## Needs from me

- "Go" for Phase 7 (motion, microcopy, README).
- Is Ex Libris fine as a Settings card, or do you want a sidebar entry?
- Should I open the screens I did not review (drawer, Import, AniList, Categories, Tags, phone) before Phase 7, or leave them to the final verification in Phase 9?

## Next phase

Phase 7: motion (only opacity and transform, with reduced-motion and an off switch), flavour in subtitles and empty states, README update.

## Addendum: review of the screens I had not opened

Opened the captures for the drawer (light and phone), Import / Export (dark), AniList (light), Categories (dark), Tags (light) and the light phone library, and ran a live test of custom accents.

- **Fixed:** the Tags cleanup list showed ten wax "Merge" buttons in a column. The seal is meant for one main action per page, so a primary button inside a suggestion row is now a quiet brass button (CSS only, in `screens.css`).
- **Custom accents, run in the real app** (white, black, yellow, dark navy in both themes): link ink came out as `#ffffff/#5c5c5c`, `#999999/#000000`, `#ffff66/#666600` and `#9d9db3/#050521` (dark/light). All readable in the captures I looked at (light yellow was viewed; the others were checked by number only). The temporary test was deleted afterwards.
- **No other problems** seen in those screens. Not looked at: the dark phone menu, help dialog, command palette, quick add (captured, unopened).
- **Observed, not caused by this redesign and not fixed:** changing the theme and then the accent within a moment can flip the theme back, because Settings re-syncs from the server's saved copy while a save is in flight. I saw it only in a scripted test that clicked with no pause. The behaviour code is frozen in this redesign, so I left it; say if you want it fixed separately.
