# Phase 2: Three mockups

Branch `arcane-library`. No app file changed. The mockups are standalone HTML in `scratch/arcane/` (gitignored, regenerate with `node scratch/arcane/build.mjs`). Hero art is drawn in SVG, as you approved. Decisions carried over from the earlier gates: keep the accent setting (it will recolour the brass), keep phone-width layouts, Ex Libris is approved.

## Summary

- Built **three directions**, each with the Atrium, a shelf view and a Reading Desk, in dark and light (6 themes, 18 desktop screenshots plus 3 narrow-window ones):
  - **Candlelit Reading Room**: richest atmosphere (walnut frame, stitched leather rail, lamp glow).
  - **Scriptorium**: light parchment first, minimal ornament, italic display type.
  - **Observatory Stacks**: cool ink-dark with verdigris and violet, astrolabe and star-chart accents.
- **All text colours pass WCAG AA.** A build script checks 22 pairs per theme (132 in total) and refuses to build on a fail. Text over paper grain is tested in the worst case (see below). Lowest text ratio is 4.5.
- Original art only: an SVG sprite of 26 symbols (8 ornaments: astrolabe ring, star, sigil, divider, corner flourish, wax seal, ribbon, constellation; plus 18 icons) plus the arched threshold scene. No fonts or art from anywhere else.
- Zero console errors when loading any mockup.
- My recommendation is a mix (see below).

## What changed

New, all under `scratch/arcane/` (gitignored): `src/tokens.mjs` (tokens and the contrast checker), `src/style.css`, `src/body.html`, `src/sprite.svg`, `src/page.js`, `build.mjs`, `shoot.mjs`, three built `*.html`, `fonts/`, `shots/`.

In the repo: this report, the index, and 12 small JPEGs in `phase-2/`.

## Evidence

Open `scratch/arcane/candlelit.html`, `scriptorium.html` or `observatory.html` in a browser. The bar at the bottom switches view and theme (add `?clean` to hide it). Screenshots (demo data only; all titles invented):

| Direction          | Atrium                                                                 | Shelf                                        | Reading Desk                               |
| ------------------ | ---------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------ |
| Candlelit, dark    | [phase-2/candlelit-dark-atrium.jpg](phase-2/candlelit-dark-atrium.jpg) | [shelf](phase-2/candlelit-dark-shelf.jpg)    | [desk](phase-2/candlelit-dark-desk.jpg)    |
| Candlelit, light   | [atrium](phase-2/candlelit-light-atrium.jpg)                           | [shelf](phase-2/candlelit-light-shelf.jpg)   | [desk](phase-2/candlelit-light-desk.jpg)   |
| Scriptorium, light | [atrium](phase-2/scriptorium-light-atrium.jpg)                         | [shelf](phase-2/scriptorium-light-shelf.jpg) | [desk](phase-2/scriptorium-light-desk.jpg) |
| Observatory, dark  | [atrium](phase-2/observatory-dark-atrium.jpg)                          | [shelf](phase-2/observatory-dark-shelf.jpg)  | [desk](phase-2/observatory-dark-desk.jpg)  |

All 21 full-size PNGs are in `scratch/arcane/shots/` (both themes of every direction).

## The three directions

### 1. Candlelit Reading Room (default dark)

- **Rationale:** the most literal "old arcane library at night". A walnut-and-brass frame around the content, stitched leather navigation rail, a warm lamp pool behind the hero and the open book.
- **Palette (dark):** room `#120D0A`, leather `#241812`, vellum `#2A2018`, text `#EFE3CC`, brass `#D2A24C`, verdigris `#4FB3A3`, wax `#B3342E`. Light ("Daylit Reading Room"): vellum `#F5EBD3`, ink `#2B1D12`, brass `#7E5A0E`, tan leather `#7A4F30`.
- **Type:** Cinzel (display, 25.9 kB) + EB Garamond (body, 44.3 kB). 70.2 kB total, or 118 kB with the EB Garamond italic.
- **Weight:** richest. Wood, leather and paper grain all in play; double-rule frame on the hero; corner flourishes on the open book.
- **Decorative vs functional:** frame, flourishes, lamp, grain and the arch are decorative (`aria-hidden`). Spines, gauges, ribbons, wax "+" button and the seal are functional.

### 2. Scriptorium (default light)

- **Rationale:** most readable. Parchment everywhere, ink-dark text, almost no ornament (only dividers and the wax button). Italic Cormorant headings give the "manuscript" feel without heavy decoration.
- **Palette (light):** vellum `#F8F0DC`, ink `#241810`, brass `#7A560C`, leather `#6E4A30`. Dark: sepia night, vellum `#2B231A`, text `#F0E6D2`.
- **Type:** Cormorant Garamond (display, 37.6 kB, plus 39.3 kB italic) + Source Serif 4 (body, 50.9 kB). 88.5 kB, or 127.8 kB with italic.
- **Weight:** lightest. No wood frame, no flourishes, no astrolabe watermark, flatter panels.
- **Decorative vs functional:** nearly everything on screen is functional; the arch and dividers are the only ornaments.

### 3. Observatory Stacks (default dark)

- **Rationale:** the "arcane" turned toward astronomy. Ink-blue dark rooms, an astrolabe ring watermark on the hero, star dots on panels, violet and verdigris accents. Selected states are verdigris, not brass, so brass stays for trim.
- **Palette (dark):** room `#0D0E14`, vellum `#222030`, text `#EDE5D2`, brass `#D8B05C`, verdigris `#5CC6B4`, violet `#A590F0`. Light: vellum `#F4F0E6`, ink `#211D2B`, slate-violet rail `#47435F`.
- **Type:** Cinzel (25.9 kB) + Spectral 400 (21.7 kB), 600 (22.9 kB) and 400 italic (22.7 kB). 93.2 kB.
- **Weight:** medium. Star dots are a 1 px radial gradient, the astrolabe is one SVG at 11 to 20% opacity.
- **Decorative vs functional:** astrolabe, star dots, constellation are decorative; verdigris gauges and violet chips carry meaning (progress, active filters).

Current app fonts for comparison: 10 files, **300 kB**. Any of the three pairings, subset to Latin, is smaller (70 to 128 kB).

## Contrast (computed, not eyeballed)

`scratch/arcane/src/tokens.mjs` implements the WCAG 2.1 formula. Texture is handled by the worst case: the background is mixed 6% toward the text colour (more than the 3.5 to 7% grain actually drawn). 22 pairs per theme; build fails on any miss.

| Direction / theme | Body text on paper | Muted on paper | Brass link on paper | Lowest text pair (min 4.5) |
| ----------------- | ------------------ | -------------- | ------------------- | -------------------------- |
| Candlelit dark    | 10.7               | 5.7            | 6.2                 | 4.5+                       |
| Candlelit light   | 12.3               | 6.4            | 4.9                 | rail muted text 4.5+       |
| Scriptorium dark  | 10.6               | 6.0            | 6.4                 | 4.5+                       |
| Scriptorium light | 13.5               | 6.8            | 5.4                 | rail accent 4.8            |
| Observatory dark  | 10.9               | 6.4            | 7.0                 | 4.5+                       |
| Observatory light | 12.9               | 6.5            | 5.2                 | 4.5+                       |

Also verified: wax-button text, brass-button text, danger, success, warning, verdigris and violet text on paper, input borders and focus rings at 3:1 or better, and all 8 book-spine colours against their title colour (5.6 to 10.6). Full results: `scratch/arcane/contrast.json`.

Two gaps the checker found and I fixed during the build: light-theme rail icons and "Reading/Watching" headings were brass-on-leather and unreadable, so I added a lighter `leatherAccent` token (a separate colour for things that sit on the leather rail).

## Textures and effects

| Item                          | Cost                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| Paper, leather and wood grain | 3 tiled SVG noise patterns of 321 to 325 bytes each (feTurbulence), rendered once as a background |
| Vignette                      | One fixed static radial gradient                                                                  |
| Lamp glow                     | Static radial gradients (opacity only)                                                            |
| Shadows                       | 3-level ladder                                                                                    |
| Animations in the mockups     | Hover lift and press on a few controls (transform only). No blur, filter or layout animation      |

**Webview caveat:** feTurbulence tiles and `mix-blend-mode` look fine in Chromium, but I haven't seen them in WKWebView or WebKitGTK. In the real build every effect needs an `@supports` fallback and an off switch (Plain reading), and I'd consider small PNG tiles (target under 50 kB each) if any webview is slow.

## Originality check

- Sigil, astrolabe, star, flourish, seal, ribbon, divider, constellation, arch scene and book spines were all drawn for this project. No glyph spells words.
- The astrolabe is a historical instrument, used generically, not any game's emblem. No faction crests, spell names or runic alphabets.
- Fonts are open-licence (SIL OFL 1.1): Cinzel, Cormorant Garamond, EB Garamond, Source Serif 4, Spectral. They were fetched into a temp folder only and copied into the gitignored `scratch/`; nothing was added to the app or `package.json`.

## Honest limits

- The narrow-window rail in the mockups is rough (the real app already has a slide-over menu).
- The mockups show 11 of 32 volumes per shelf; the real shelf would be virtualised.
- Candlelit light has the tightest brass-on-paper ratio (4.9). Fine, but little headroom for the user's custom accent, so accent swatches must be contrast-clamped.
- Nothing here was seen in a real Wails window.

## Recommendation: a mix

Take **Candlelit's structure and mood** (dark default, leather rail, lamp, arch Atrium, open-book Desk), **Scriptorium's restraint for the light theme and reading surfaces** (flatter panels, less ornament on dense screens, calmer type), and **Observatory's verdigris as the "active / selected" colour** with the astrolabe used once, as the Atrium watermark. Type: **Cinzel for headings only, EB Garamond for body** (118 kB with italic, about 60% smaller than today's fonts). Reason: it's the most clearly "arcane library" at first glance while keeping long reading text calm.

## Parity Map

No rows ticked (design only). 57 open.

## Decisions

- Three directions differ in tokens plus a small CSS block each, so the comparison isolates look and feel, not layout.
- Plain labels first, flavour as subtitles (Dashboard / "The Atrium"), matching the e2e name contract.
- The "+" on the Reading Desk is the wax seal, since adding one chapter is the most common real action; the app has no Save, so I did not invent one.

## Problems and risks

- The Playwright browser cache was cleared again by the system; I reinstalled the same Chromium build (already approved) to take the screenshots.
- The narrow-window layout and most states (hover, pressed, disabled, empty, error, loading) are not yet designed; that is Phase 4.

## Approval List

Unchanged: A1 Plain reading, A2 ambient toggle, A4 Ledger, A5 customisable Atrium, A7 font packages, A8 dev gallery still open. A6 sound dropped. A3 approved.

## Needs from me

1. **Pick a direction** (or approve my mix). A mix is fine.
2. **Fonts (A7):** OK to add `@fontsource-variable/cinzel` and `@fontsource-variable/eb-garamond` (OFL) in Phase 3 and remove the Inter and Bricolage packages? Net effect: smaller, same offline bundling.
3. Anything in the screenshots that feels too ornate, too dark or too plain?

## Next phase

Phase 3: foundations: tokens in both themes, base styles, bundled fonts, textures with fallbacks and off switches, the SVG sprite, a contrast check and a hard-coded-colour check, all with layouts unchanged. **Waiting for your pick and "go".**
