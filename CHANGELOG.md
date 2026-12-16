# Changelog

## 0.3.0 (2026-12-15)

### Changed

- The whole interface is restyled as an old arcane library: a leather side rail, a wooden top bar, vellum surfaces, brass trim and wax-seal primary buttons, with original SVG sigils and ornaments. See [docs/DESIGN.md](docs/DESIGN.md).
- Headings use Cinzel and body text uses EB Garamond, both bundled with the app. Inter and Bricolage Grotesque are removed, and total font size drops from about 300 kB to 133 kB.
- The default accent colour is brass. If you had never chosen an accent, you get the new default; a colour you chose is kept. The accent swatches have new names and values.
- Some page subtitles have a little library flavour (Bindery, Vault, Far archive, Subject index). Titles, buttons and keyboard shortcuts are unchanged.

### Added

- Settings > Appearance: **Plain reading** (no textures, ornaments or motion) and **Ambient light** (a slow candle flicker, on by default, off under reduced motion and high contrast).
- `npm run check:design`, run by `npm run lint`: fails on colour literals outside the tokens, off-scale spacing, and motion other than opacity and transform.
- An e2e spec that walks the redesign's feature checklist, plus appearance and axe tests for the new switches.

### Not changed

- Data, the file format, the API, shortcuts and every feature behave as before.

### Known gaps

- The desktop webviews (macOS, Windows, Linux) have not been run with the new look.
- Changing theme and then accent within a moment can flip the theme back, because Settings re-syncs from the saved copy while a save is in flight.
