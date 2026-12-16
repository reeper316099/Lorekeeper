import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INK_SURFACE } from '../lib/accent';
import { describe, expect, it } from 'vitest';

/**
 * WCAG 2.1 AA contrast for the design tokens in both themes. The tokens are read straight from
 * tokens.css, including `var()` references and `color-mix(in oklab, …)` (mixed the way browsers do),
 * so changing a colour there re-runs these checks.
 */
const css = readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), 'tokens.css'),
  'utf8',
);

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  if (start < 0) throw new Error(`missing block ${selector}`);
  const open = css.indexOf('{', start);
  const close = css.indexOf('\n}', open);
  const out: Record<string, string> = {};
  for (const m of css.slice(open + 1, close).matchAll(/(--[\w-]+):\s*([^;]+);/g))
    out[m[1]!] = m[2]!.replace(/\s+/g, ' ').trim();
  return out;
}

const shared = block(':root {');
const themes = {
  dark: { ...shared, ...block(":root[data-theme='dark'] {") },
  light: { ...shared, ...block(":root[data-theme='light'] {") },
};

type RGB = [number, number, number];
const hexToRgb = (h: string): RGB =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
const toLin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLin = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

function toOklab([r, g, b]: RGB): RGB {
  const [lr, lg, lb] = [r, g, b].map(toLin) as RGB;
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function fromOklab([L, a, b]: RGB): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, fromLin(v)))) as RGB;
}

function resolve(vars: Record<string, string>, value: string, depth = 0): RGB {
  if (depth > 10) throw new Error(`cycle resolving ${value}`);
  const v = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return hexToRgb(v);
  // var(--runtime-token, fallback): the runtime token is set by JS, so test the CSS fallback
  const fb = /^var\((--[\w-]+), (.+)\)$/.exec(v);
  if (fb) return resolve(vars, vars[fb[1]!] ?? fb[2]!, depth + 1);
  const ref = /^var\((--[\w-]+)\)$/.exec(v);
  if (ref) {
    const target = vars[ref[1]!];
    if (!target) throw new Error(`undefined token ${ref[1]}`);
    return resolve(vars, target, depth + 1);
  }
  const mix = /^color-mix\(in oklab, (.+?) (\d+)%, (.+)\)$/.exec(v);
  if (mix) {
    const p = Number(mix[2]) / 100;
    const a = toOklab(resolve(vars, mix[1]!, depth + 1));
    const b = toOklab(resolve(vars, mix[3]!, depth + 1));
    return fromOklab([0, 1, 2].map((i) => a[i]! * p + b[i]! * (1 - p)) as RGB);
  }
  throw new Error(`can't resolve colour "${v}"`);
}

const luminance = (c: RGB) => {
  const [r, g, b] = c.map(toLin) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: RGB, b: RGB) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** A status tint as used by chips: the status colour mixed into the surface. */
const tint = (vars: Record<string, string>, token: string) =>
  `color-mix(in oklab, var(${token}) ${vars['--tint']}, var(--surface))`;

const TEXT = 4.5; // normal text
const UI = 3; // large text, icons, input borders, chart marks

describe.each(Object.entries(themes))('%s theme tokens meet WCAG AA', (name, vars) => {
  it('the accent-ink clamp targets the real darkest/lightest surface', () => {
    const surface = INK_SURFACE[name as 'dark' | 'light'];
    expect(resolve(vars, 'var(--surface-hover)')).toEqual(hexToRgb(surface));
  });

  const c = (fg: string, bg: string) => contrast(resolve(vars, fg), resolve(vars, bg));

  it.each(['--bg', '--surface', '--surface-elevated', '--surface-hover'])(
    'text tokens on %s',
    (bg) => {
      expect(c('var(--text)', `var(${bg})`)).toBeGreaterThanOrEqual(TEXT);
      expect(c('var(--text-secondary)', `var(${bg})`)).toBeGreaterThanOrEqual(TEXT);
      expect(c('var(--text-muted)', `var(${bg})`)).toBeGreaterThanOrEqual(TEXT);
      expect(c('var(--primary-text)', `var(${bg})`)).toBeGreaterThanOrEqual(TEXT);
    },
  );

  it('input borders are visible (non-text contrast)', () => {
    for (const bg of ['--bg', '--surface', '--surface-elevated'])
      expect(c('var(--border-strong)', `var(${bg})`)).toBeGreaterThanOrEqual(UI);
  });

  it('primary button text reads on both ends of the gradient', () => {
    expect(c('var(--on-primary)', 'var(--primary)')).toBeGreaterThanOrEqual(TEXT);
    expect(c('var(--on-primary)', 'var(--primary-end)')).toBeGreaterThanOrEqual(TEXT);
  });

  it.each(['success', 'warning', 'danger', 'info', 'violet'])('%s ink on its tinted chip', (k) => {
    expect(c(`var(--${k}-ink)`, tint(vars, `--${k}`))).toBeGreaterThanOrEqual(TEXT);
    expect(c(`var(--${k})`, 'var(--surface)')).toBeGreaterThanOrEqual(UI);
  });

  it('wax seals and the brass accent are readable (the Arcane Library materials)', () => {
    expect(c('var(--on-wax)', 'var(--wax)')).toBeGreaterThanOrEqual(TEXT);
    expect(c('var(--on-secondary)', 'var(--secondary)')).toBeGreaterThanOrEqual(TEXT);
    expect(
      c('var(--on-wax)', 'color-mix(in oklab, var(--wax) 88%, var(--shade))'),
    ).toBeGreaterThanOrEqual(TEXT);
    expect(c('var(--brass)', 'var(--bg)')).toBeGreaterThanOrEqual(UI);
    expect(c('var(--brass)', 'var(--surface)')).toBeGreaterThanOrEqual(UI);
    expect(c('var(--danger)', 'var(--surface)')).toBeGreaterThanOrEqual(UI);
  });

  it('text on the leather rail and wood bar holds up', () => {
    expect(c('var(--leather-text)', 'var(--leather)')).toBeGreaterThanOrEqual(TEXT);
    expect(c('var(--leather-muted)', 'var(--leather)')).toBeGreaterThanOrEqual(TEXT);
    expect(c('var(--leather-accent)', 'var(--leather)')).toBeGreaterThanOrEqual(TEXT);
    expect(c('var(--text)', 'var(--wood)')).toBeGreaterThanOrEqual(TEXT);
    expect(c('var(--text-muted)', 'var(--wood)')).toBeGreaterThanOrEqual(TEXT);
  });

  // Paper grain is a few percent of alpha. Mix each surface 6% toward the text colour (a bit more
  // than the grain actually draws) and require the same ratios: this is the "text over texture" gate.
  it.each([
    ['--text', '--surface'],
    ['--text', '--surface-elevated'],
    ['--text', '--surface-hover'],
    ['--text-secondary', '--surface'],
    ['--text-muted', '--surface'],
    ['--text-muted', '--surface-elevated'],
    ['--primary-text', '--surface'],
    ['--leather-text', '--leather'],
    ['--leather-muted', '--leather'],
    ['--leather-accent', '--leather'],
    ['--text', '--wood'],
  ])('%s on %s still passes under grain (6%% worst case)', (fg, bg) => {
    const f = resolve(vars, `var(${fg})`);
    const b = resolve(vars, `var(${bg})`);
    const worst = [0, 1, 2].map((i) => b[i]! + (f[i]! - b[i]!) * 0.06) as RGB;
    expect(contrast(f, worst)).toBeGreaterThanOrEqual(TEXT);
  });

  it('secondary and accent hold up as text and as marks', () => {
    expect(c('var(--secondary-ink)', tint(vars, '--secondary'))).toBeGreaterThanOrEqual(TEXT);
    expect(c('var(--secondary)', 'var(--surface)')).toBeGreaterThanOrEqual(UI);
    expect(c('var(--accent)', 'var(--surface)')).toBeGreaterThanOrEqual(UI);
  });
});
