# Phase 3: Design System

**Status:** Complete
**Date:** 2026-12-15
**Branch:** ui-redesign

## Goal

Put every colour, type size, space, radius, shadow and timing in one token file, for both themes, at WCAG AA contrast. That way the component and screen work in Phases 4–5 has one consistent source to build from. The theme now follows the system on first load and remembers the user's choice.

## What I Did

1. Drafted the "lantern-lit archive" palette and checked every text/background pair with a contrast script before writing any CSS. Fixed the four pairs that failed the first draft:
   - Dark `--border-strong`: `#5b6480` → `#646d8a`.
   - Light text on the primary button: switched to dark ink `#1a0b05`.
   - Light gradient end: `#f0902e`.
   - Light `--warning`: `#d08a12` → `#b87309`.
2. Rewrote `apps/web/src/styles/tokens.css` with:
   - The full colour set the brief asks for (`--primary`, `--secondary`, `--accent`, `--bg`, `--surface`, `--surface-elevated`, `--border`, `--text`, `--text-secondary`, `--text-muted`, `--success`, `--warning`, `--danger`, `--info`), plus supporting tokens.
   - The type scale, the 4px spacing scale, radii, three shadow levels, glows, glass, motion, z-index and layout sizes.
3. Made the user's accent setting drive one token, `--brand`. Everything brand-coloured (`--primary`, `--primary-text`, `--primary-end`, `--gradient-primary`, `--glow-primary`, `--focus-ring`) is now derived from it with `color-mix(in oklab, …)`, separately for each theme.
4. Gave status colours their own tokens (`--status-<status>` and `--status-<status>-ink`). "In progress" no longer uses the brand colour; it now uses `--info`. This fixes audit problem #3.
5. Kept the old token names (`--surface-2`, `--surface-3`, `--accent-ink`, `--accent-text`, `--glow-accent`, `--shadow-sm/md/lg`, `--text-xs…2xl`, `--dur`, `--ease`) as aliases, so screens that haven't been redesigned yet keep working.
6. Renamed brand usages across the UI:
   - `var(--accent)` → `var(--primary)` (40 places in `app.css` and the components).
   - `var(--accent-ink)` → `var(--on-primary)`.
   - `var(--accent-text)` → `var(--primary-text)`.

   `--accent` now means the amber highlight colour.

7. Created `apps/web/src/styles/base.css` and moved the element defaults out of `app.css` into it. It adds:
   - The type scale as `h1`–`h4` plus utility classes (`.t-display`, `.t-h1`…`.t-h4`, `.t-body`, `.t-small`, `.t-caption`, `.t-mono`, `.t-num`).
   - A token-based focus ring.
   - Shared keyframes (`lk-fade`, `lk-rise`, `lk-pop`, `lk-slide-left`, `lk-slide-right`, `lk-shimmer`, `lk-spin`).
   - A staggered `.enter` helper and the `.skeleton` loader.
   - Reduced-motion and forced-colours handling.
8. Theme behaviour:
   - The default changed from `'dark'` to `'system'`, in three places so server and UI agree: the UI store (`lib/store.ts`), the Zod schema (`packages/shared/src/schemas.ts`) and the Go defaults (`go/internal/shared/schemas.go`).
   - Added `resolveTheme()` to `lib/store.ts`. The sidebar and palette toggles now flip the theme actually on screen, so "System" no longer gets stuck.
   - Added `apps/web/public/theme-init.js`, loaded from `index.html` before the app bundle, so the saved or system theme and the accent apply on the very first paint (no flash).
9. Changed the default accent to the new ember `#FF6B3D`, in the same three places plus the first Settings swatch. Users who already picked an accent keep it.
10. Updated the Go golden test data (`go/internal/shared/testdata/schemas.json`, `go/internal/api/api_test.go`) for the new defaults.
11. Added `apps/web/src/styles/tokens.test.ts`. It reads `tokens.css`, resolves `var()` and oklab `color-mix()` the way browsers do, and checks 24 contrast pairs per run (both themes).
12. Checked in the browser that a fresh profile follows the OS:
    - With dark emulated, it loads dark.
    - With light emulated, it loads light.
    - The accent token is `#FF6B3D` in both.

## Files Created

- `apps/web/src/styles/base.css`: element defaults, type-scale classes, focus ring, motion keyframes, entrance and skeleton helpers, reduced-motion rules.
- `apps/web/src/styles/tokens.test.ts`: WCAG AA contrast tests for the tokens in both themes.
- `apps/web/public/theme-init.js`: sets the theme and accent before first paint (an external file, so the strict CSP allows it).
- `docs/ui-overhaul/phase-3-design-system.md`: this file.

## Files Modified

- `apps/web/src/styles/tokens.css`: full rewrite into the token system below.
- `apps/web/src/styles/app.css`:
  - Removed the global element rules (now in `base.css`) and the old `.skeleton`/`@keyframes shimmer`.
  - Renamed the brand tokens to `--primary`, `--on-primary` and `--primary-text`.
- `apps/web/src/main.tsx`: imports `base.css` between `tokens.css` and `app.css`.
- `apps/web/index.html`:
  - Loads `/theme-init.js` in `<head>`.
  - Adds `<meta name="color-scheme" content="dark light">`.
  - Adds `viewport-fit=cover` (for Phase 5's mobile layout).
- `apps/web/src/App.tsx`: the accent now sets `--brand` and `--on-primary`, instead of `--accent` and `--accent-ink`.
- `apps/web/src/lib/store.ts`: default theme `'system'`, default accent `#ff6b3d`, new `resolveTheme()`.
- `apps/web/src/components/Shell.tsx`, `apps/web/src/components/Palette.tsx`: the theme toggles use `resolveTheme()`.
- `apps/web/src/components/Settings.tsx`: the first accent swatch is `#ff6b3d`.
- Components with brand colours in inline styles (`Dashboard.tsx`, `AniList.tsx`, `Drawer.tsx`, `ImportWizard.tsx`, `charts.tsx`): `var(--accent…)` renamed to `var(--primary…)`.
- `packages/shared/src/schemas.ts`: `SettingsSchema` defaults: theme `'system'`, accent `'#FF6B3D'`.
- `go/internal/shared/schemas.go`: `DefaultSettings()` uses the same new defaults.
- `go/internal/shared/testdata/schemas.json`, `go/internal/api/api_test.go`: expected defaults updated to match.

## Token Reference

### Colour

The default brand is `#FF6B3D`. "Derived" means the value is computed from `--brand` with `color-mix(in oklab, …)`. The hex shown is the result for the default brand.

| Token                         | Dark                              | Light                             | Use                                                                   |
| ----------------------------- | --------------------------------- | --------------------------------- | --------------------------------------------------------------------- |
| `--brand`                     | `#FF6B3D`                         | `#FF6B3D`                         | The user's accent setting; source for all brand tokens                |
| `--primary`                   | `#FF6B3D` (= brand)               | `#DE5C34` (brand 90% + black)     | Primary buttons, active states, selection                             |
| `--primary-end`               | `#FF9943` (brand 40% + `#FFB547`) | `#F78036` (brand 45% + `#F0902E`) | End colour of `--gradient-primary`                                    |
| `--primary-text`              | `#FF9978` (brand 72% + white)     | `#983D20` (brand 68% + black)     | Brand-coloured text and links (AA on every surface)                   |
| `--on-primary`                | `#1A0B05`                         | `#1A0B05`                         | Text on primary; switches to `#FFFFFF` automatically for dark accents |
| `--secondary`                 | `#2FC9A8`                         | `#0F8A72`                         | Jade: secondary series, supporting highlights                         |
| `--secondary-ink`             | `#4FD8BA`                         | `#0A6655`                         | Jade text on a jade tint                                              |
| `--accent`                    | `#FFB547`                         | `#B26A00`                         | Amber: stars, "behind" counts, small highlights                       |
| `--bg`                        | `#0B0D14`                         | `#F6F3EE`                         | Page background                                                       |
| `--surface`                   | `#12151F`                         | `#FFFDF9`                         | Cards, sidebar, panels                                                |
| `--surface-elevated`          | `#1A1E2B`                         | `#FFFFFF`                         | Inputs, popovers, modals, raised cards                                |
| `--surface-hover`             | `#222738`                         | `#F1ECE3`                         | Hover, active nav item, chips                                         |
| `--border`                    | `#272C3B`                         | `#E4DED2`                         | Dividers and card edges (decorative)                                  |
| `--border-strong`             | `#646D8A`                         | `#8E8677`                         | Input and control outlines (≥ 3:1)                                    |
| `--text`                      | `#EEF0F6`                         | `#1B1A23`                         | Primary text                                                          |
| `--text-secondary`            | `#B9BED0`                         | `#46444F`                         | Body copy that should sit back slightly                               |
| `--text-muted`                | `#8D93A8`                         | `#67646F`                         | Labels, hints, metadata (still ≥ 4.5:1)                               |
| `--success` / `--success-ink` | `#3DDC97` / `#5FE6AB`             | `#1D9A5F` / `#11693F`             | Completed, success toasts                                             |
| `--warning` / `--warning-ink` | `#F5B544` / `#F8C56B`             | `#B87309` / `#7A4C00`             | On hold, behind                                                       |
| `--danger` / `--danger-ink`   | `#FF5D6C` / `#FF8F99`             | `#D4334A` / `#A4202F`             | Dropped, destructive actions, errors                                  |
| `--info` / `--info-ink`       | `#5BA8FF` / `#86BEFF`             | `#2B6FD6` / `#1C4FA0`             | In progress, informational                                            |
| `--violet` / `--violet-ink`   | `#B195FF` / `#C7B2FF`             | `#7A5AE0` / `#5A3CB8`             | Repeating, sixth chart series                                         |
| `--tint`                      | `18%`                             | `14%`                             | How much status colour goes into a chip background                    |
| `--scrim`                     | `rgba(4,5,10,.62)`                | `rgba(36,28,14,.32)`              | Behind modals and drawers                                             |
| `--glass-bg`                  | `rgba(18,21,31,.72)`              | `rgba(255,253,249,.78)`           | Glass top bar and overlays (with `--glass-blur: 16px`)                |
| `--glass-border`              | `rgba(255,255,255,.07)`           | `rgba(60,48,20,.08)`              | Glass edges                                                           |

**Status colours:**

| Status      | Fill / text tokens                                  | Based on                            |
| ----------- | --------------------------------------------------- | ----------------------------------- |
| In progress | `--status-in_progress` / `--status-in_progress-ink` | `--info` / `--info-ink`             |
| Completed   | `--status-completed` / `--status-completed-ink`     | `--success` / `--success-ink`       |
| Planned     | `--status-planned` / `--status-planned-ink`         | `--text-muted` / `--text-secondary` |
| On hold     | `--status-on_hold` / `--status-on_hold-ink`         | `--warning` / `--warning-ink`       |
| Dropped     | `--status-dropped` / `--status-dropped-ink`         | `--danger` / `--danger-ink`         |
| Repeating   | `--status-repeating` / `--status-repeating-ink`     | `--violet` / `--violet-ink`         |

**Chart series:** `--chart-1` primary, `--chart-2` secondary, `--chart-3` info, `--chart-4` accent, `--chart-5` violet, `--chart-6` success.

**Gradients:**

| Token                | Value                                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `--gradient-primary` | `linear-gradient(135deg, var(--primary), var(--primary-end))`, for primary buttons, the brand mark and progress fills |
| `--gradient-hero`    | Two soft radial glows (brand at the top left, jade at the top right) for hero areas such as the dashboard header      |
| `--gradient-surface` | A faint top-left sheen on cards                                                                                       |

### Typography

The display font is Bricolage Grotesque Variable and the body font is Inter Variable, both bundled through `@fontsource-variable`. Both fall back to `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`. Mono is `ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, Consolas, monospace`.

| Role    | Token / class                          | Size             | Line height | Weight  | Letter spacing     | Font    |
| ------- | -------------------------------------- | ---------------- | ----------- | ------- | ------------------ | ------- |
| Display | `--fs-display` / `.t-display`          | 2.75rem (44px)   | 1.05        | 700     | −0.03em            | Display |
| H1      | `--fs-h1` / `h1`, `.t-h1`              | 2rem (32px)      | 1.2         | 700     | −0.015em           | Display |
| H2      | `--fs-h2` / `h2`, `.t-h2`              | 1.5rem (24px)    | 1.2         | 700     | −0.015em           | Display |
| H3      | `--fs-h3` / `h3`, `.t-h3`              | 1.125rem (18px)  | 1.3         | 600     | −0.01em            | Display |
| H4      | `--fs-h4` / `h4`, `.t-h4`              | 1rem (16px)      | 1.3         | 600     | 0                  | Display |
| Body    | `--fs-body` / `.t-body`                | 0.9375rem (15px) | 1.55        | 400     | 0                  | Body    |
| Small   | `--fs-small` / `.t-small`              | 0.8125rem (13px) | 1.45        | 400     | 0                  | Body    |
| Caption | `--fs-caption` / `.t-caption`          | 0.75rem (12px)   | 1.35        | 600     | +0.06em, uppercase | Body    |
| Mono    | `--fs-mono` / `.t-mono`, `code`, `kbd` | 0.8125rem (13px) | inherit     | inherit | 0                  | Mono    |

Weights: `--fw-regular` 400, `--fw-medium` 500, `--fw-semibold` 600, `--fw-bold` 700. `.t-num` turns on tabular figures for counts and progress.

### Spacing (4px base)

| Token | `--space-1` | `--space-2` | `--space-3` | `--space-4` | `--space-5` | `--space-6` | `--space-7` | `--space-8` |
| ----- | ----------- | ----------- | ----------- | ----------- | ----------- | ----------- | ----------- | ----------- |
| Value | 4px         | 8px         | 12px        | 16px        | 24px        | 32px        | 48px        | 64px        |

Layout tokens:

| Token                   | Value  |
| ----------------------- | ------ |
| `--sidebar-w`           | 256px  |
| `--sidebar-w-collapsed` | 68px   |
| `--topbar-h`            | 60px   |
| `--content-max`         | 1280px |

### Radii

| Token | `--radius-sm`     | `--radius-md`   | `--radius-lg`   | `--radius-xl`         | `--radius-full` |
| ----- | ----------------- | --------------- | --------------- | --------------------- | --------------- |
| Value | 6px               | 10px            | 16px            | 24px                  | 999px           |
| Use   | chips, kbd, focus | buttons, inputs | cards, popovers | modals, drawers, hero | pills, avatars  |

### Shadows and glows

| Token               | Dark                                                           | Light                                                                  | Use                               |
| ------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------- |
| `--shadow-subtle`   | `0 1px 2px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.02)`   | `0 1px 2px rgba(60,48,20,.08), 0 0 0 1px rgba(60,48,20,.03)`           | Resting cards                     |
| `--shadow-raised`   | `0 8px 20px -6px rgba(0,0,0,.55), 0 2px 6px rgba(0,0,0,.35)`   | `0 8px 20px -6px rgba(60,48,20,.16), 0 2px 6px rgba(60,48,20,.08)`     | Hover lift, sticky bars           |
| `--shadow-floating` | `0 28px 60px -12px rgba(0,0,0,.7), 0 10px 24px rgba(0,0,0,.4)` | `0 28px 60px -12px rgba(60,48,20,.28), 0 10px 24px rgba(60,48,20,.12)` | Modals, drawers, popovers, toasts |
| `--glow-primary`    | 1px brand ring + `0 8px 24px -4px` brand at 40%                | same                                                                   | Primary button, focused search    |
| `--glow-soft`       | `0 0 32px -6px` brand at 45%                                   | same                                                                   | Hero accents, brand mark          |
| `--focus-ring`      | 2px `--bg` gap + 2px ring (brand 85% mixed with text)          | same                                                                   | All `:focus-visible`              |

The z-index layers are: `--z-sticky` 5, `--z-popover` 40, `--z-overlay` 50, `--z-modal` 60, `--z-toast` 80.

### Motion

| Token           | Value                               | Use                                                  |
| --------------- | ----------------------------------- | ---------------------------------------------------- |
| `--dur-fast`    | 150ms                               | Hover, press, colour changes                         |
| `--dur-base`    | 200ms                               | Popovers, toggles, theme switch                      |
| `--dur-slow`    | 300ms                               | Drawers, modals, page and list entrances             |
| `--ease-out`    | `cubic-bezier(0.16, 1, 0.3, 1)`     | Default: quick start, soft landing                   |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)`    | Things that move and come back (tab indicator)       |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Toggles and checkmarks (a small overshoot)           |
| `--stagger`     | 40ms                                | Delay per item for `.enter` lists (`style="--i: n"`) |

**Reduced motion:** under `prefers-reduced-motion: reduce`, all duration tokens become `0ms`. `base.css` also shortens any remaining animation or transition to 1ms with a single iteration. Skeletons stop shimmering and show a flat block instead.

## Why This Palette

- **It fits the content.** Lorekeeper is a personal archive of stories: manga, novels, anime. "Lantern-lit archive" pairs deep blue-black ink (night reading) with warm paper tones in light mode, and uses a single ember-to-amber lantern glow as the brand. It feels like a library, not a SaaS dashboard, and it avoids the generic default blue.
- **It keeps the identity.** The app already used an orange-red ember for its logo, buttons and default accent. Keeping that family (now `#FF6B3D`, slightly warmer and brighter) means existing users recognise it.
- **It separates meaning from brand.** The audit's #3 problem was "in progress" sharing the brand red-orange with "dropped" red. Statuses now each have their own hue (blue, green, slate, amber, rose, violet), so the brand colour only means "action / you are here" and red only means a real problem.
- **Jade gives a cool counterweight.** A warm brand needs a cool partner for charts and secondary highlights. The jade secondary is complementary to ember, so two-series charts read clearly.
- **It is accessible by construction.** Every text token is ≥ 4.5:1 on every surface in both themes, and controls are ≥ 3:1. The checks live in `tokens.test.ts`, so a future colour tweak that breaks contrast fails `npm test`.

Alternatives considered:

- **A full rebrand to violet or teal:** distinctive, but it throws away recognition, and violet reads as "repeating" here.
- **Keeping the old palette and only fixing contrast:** it leaves the brand/status clash in place.
- **Pure neutral greys:** they lose the warmth that makes it feel like a reading app.

## Key Decisions and Reasoning

- **One `--brand` input, theme-specific derivation.** The user's accent picker is a feature that has to keep working. Rather than asking users for a colour per theme, `tokens.css` derives a darker `--primary` and `--primary-text` for light mode and a lighter `--primary-text` for dark mode with oklab `color-mix`. Oklab keeps the hue stable while changing lightness.
  - Alternative: compute the shades in JavaScript. Rejected because CSS keeps it declarative, and it works before React loads.
- **`--accent` was redefined (brand → amber).** The brief asks for separate primary, secondary and accent tokens, so the brand usages were renamed to `--primary` in one pass. Legacy aliases cover the names only old rules still use.
- **The default theme is now `system`, in Go, Zod and the UI.** The UI syncs appearance from the server's `settings.json`, so changing only the UI default would have been overridden on load by the server's old `dark` default.
  - Existing installs that already saved a theme keep it, because only missing values get defaults.
- **`theme-init.js` is an external file, not inline.** The production CSP is `script-src 'self'`, which blocks inline scripts. A tiny same-origin file runs before the bundle and works in both the browser build and the Wails shell.
- **Legacy aliases instead of a big-bang rewrite.** Phases 4–5 replace `app.css` component by component. The aliases keep the current screens working, with contrast already improved, in between.
- **Base layer split out.** `base.css` holds element defaults and shared motion, so component CSS in Phase 4 only styles components.

## Problems Hit and How They Were Solved

| Problem                                                                                                                                                      | Fix                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Four token pairs failed AA in the first draft (dark input border, light button ink, light gradient end, light warning)                                       | Adjusted before writing CSS (values in "What I Did" step 1); now enforced by `tokens.test.ts`       |
| The sed rename `var(--accent)` → `var(--primary)` also changed `--chart-4` inside `tokens.css`                                                               | Restored it to `var(--accent)`                                                                      |
| A fresh browser profile still came up dark with the old red accent, because the server's `settings.json` default (`dark`, `#E5484D`) overrode the UI default | Changed the Go and Zod defaults too, and updated the Go golden test data and `api_test.go` to match |
| ESLint flagged `theme-init.js` (`window`/`document` undefined, unused `e`)                                                                                   | Added a `/* global window, document */` header and an optional `catch {}` binding                   |

## How to Verify This Phase

```bash
npm ci
```

```bash
npm test
```

This includes `apps/web/src/styles/tokens.test.ts`, with 24 contrast checks across both themes.

```bash
npm run typecheck && npm run lint && npx prettier --check .
```

```bash
cd go && go test ./...
```

```bash
npm run dev
```

In a fresh browser profile (or after `localStorage.clear()`):

- Set the OS to light: the app opens light. Set it to dark: the app opens dark. There's no flash on reload.
- Change the accent in Settings: buttons, focus rings and gradients follow it in both themes.
- The sidebar theme button and the palette's "Switch to … theme" flip whatever theme is currently showing, even if the setting is "System".

## What Comes Next

Phase 4 builds the component library on these tokens:

- Install `lucide-react` (approved) and replace the hand-drawn `Icon` paths.
- Build or restyle buttons (all variants and the loading state), inputs, selects, toggles, checkboxes, sliders and the search bar.
- Build cards, navigation, modal, drawer, dropdown, tooltip and toast, plus table and list styles.
- Build tabs, badges, chips, progress bars and avatars, restyle the charts to the chart tokens, and add empty, error and loading states.
- Replace most inline styles with these components.
