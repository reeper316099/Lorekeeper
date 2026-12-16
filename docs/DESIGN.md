# Design

Lorekeeper's interface is styled as an old arcane library: candlelit wood, leather, parchment, brass and wax seals. The look is presentation only. Behaviour, data and the API are not affected by it. How it was built, phase by phase, is in [arcane-library-redesign](arcane-library-redesign/README.md).

## Materials

| Material  | Used for                                  | Tokens                                               |
| --------- | ----------------------------------------- | ---------------------------------------------------- |
| Leather   | the side rail                             | `--leather`, `--leather-text/-muted/-accent`         |
| Wood      | the top bar                               | `--wood`                                             |
| Vellum    | reading surfaces: cards, tables, dialogs  | `--surface`, `--surface-elevated`, `--surface-hover` |
| Brass     | the accent: trim, links, focus, selection | `--brass`, `--brass-deep`, `--brand`                 |
| Wax       | primary buttons (a fixed red)             | `--wax`, `--on-wax`                                  |
| Verdigris | selected and active states                | `--secondary`, `--secondary-ink`                     |
| Lamp      | the ambient glow                          | `--lamp`, `--lamp-a`                                 |

Panels are opaque (no `backdrop-filter`). Textures are inline SVG `data:` URIs (no image files) behind `--tex-paper`, `--tex-leather` and `--tex-wood`, with `--vignette` over the page.

## Tokens

All colour, spacing, radius and type values live in `apps/web/src/styles/tokens.css`. Dark and light themes are `:root[data-theme='dark']` and `:root[data-theme='light']`; `public/theme-init.js` sets the attribute before first paint.

- Every token name that existed before the redesign still resolves, so older CSS keeps working.
- The user's accent colour is stored as `--brand`. The readable ink for it (`--primary-text`) is computed by `lib/accent.ts`, which clamps it to at least 4.5:1 against the darkest and lightest surface. The default accent is brass (`#d2a24c`); an old saved default of `#ff6b3d` is treated as "never chosen" and upgraded.
- Spacing scale: 0, 1, 2, 4, 8, 12, 16, 24, 32, 48, 64 px, plus `--space-1h` (6 px).
- Fonts: Cinzel for headings, EB Garamond for body text. Both are bundled (Latin subsets only, about 133 kB) and recorded in `THIRD-PARTY-LICENSES.md`. No font is loaded from a CDN.
- Ornaments are original inline SVG (`components/ui/Ornaments.tsx`, mounted once as a sprite). They are decorative and hidden from assistive technology.

## Switches and fallbacks

Every effect has a fallback and an off switch.

- **Plain reading** (Settings > Appearance, `html[data-plain]`): removes textures, vignette, lamp and ornaments and stops all motion. Colours and layout stay.
- **Ambient light** (`html[data-ambient]`, on by default): a slow opacity flicker on `body::after`. It is hidden under the OS reduce-motion setting, high-contrast (`prefers-contrast: more`) and forced-colors, and it is disabled while Plain reading is on.
- Both choices are stored locally in the UI store, not in `settings.json`.
- Only `opacity` and `transform` are animated or transitioned.

## Rules enforced by tests

- `npm run check:design` (also part of `npm run lint`) fails on: colour literals outside `tokens.css` (in TypeScript, mark an exception with `// design-ok` or `// design-ok-file`), spacing or radii off the scale, a transition of anything but transform, opacity or visibility, and keyframes that animate anything else.
- `apps/web/src/styles/tokens.test.ts` and `apps/web/src/lib/accent.test.ts` check contrast in both themes: text on every surface, borders and button text, status inks, the leather rail and wood bar, and text under a worst-case 6% grain. Text needs 4.5:1; large text and UI marks need 3:1.
- `e2e/a11y.spec.ts` runs axe (WCAG 2.1 AA) on every screen in both themes, and with Plain reading on.
- `e2e/parity.spec.ts` walks the [Feature Parity Map](arcane-library-redesign/FEATURE-PARITY-MAP.md), and checks for no page-level horizontal scroll at 375, 768, 1024 and 2560 px and for the strict CSP.
- The production CSP allows only same-origin assets or `data:`, so textures and fonts must be bundled files or inline data.

## Adding to the look

- Use tokens, not literals. Reach for a surface token before a colour.
- Use a wax button only for the one primary action on a screen; use brass for everything interactive and verdigris for "this is selected".
- Keep accessible names that tests look up (see the Feature Parity Map). Flavour copy goes in subtitles, never in labels.
- Anything decorative needs `aria-hidden`, a Plain-reading fallback and, if it moves, to stay within opacity and transform.

## Not verified

The Wails desktop webviews (WKWebView, WebView2, WebKitGTK) have not been run with this UI; everything above was checked in Chromium.
