#!/usr/bin/env node
/**
 * Design guard: the Arcane Library keeps every visual decision in tokens.css, so this fails when
 *   1. a colour literal (#hex, rgb(), hsl()) appears in a stylesheet other than tokens.css,
 *   2. spacing or a radius uses a raw px value that is not on the scale, or
 *   3. a transition or keyframe animates anything but opacity and transform (visibility is allowed:
 *      it only flips at the end), or
 *   4. a component hard-codes a colour (a literal in .ts/.tsx) without an explicit reason.
 *
 * Scale for padding, margin, gap and border-radius: 0, 1, 2, 4, 8, 12, 16, 24, 32, 48, 64 px
 * (the --space-* and --radius-* tokens). Anything else should be a var(--…) or a calc() of them.
 * Opt-outs are explicit and greppable:
 *   /* design-ok: reason *\/   on the same line in CSS (tokens.css is exempt as the source of truth)
 *   // design-ok: reason      on the same line in TS/TSX
 *   // design-ok-file: reason as the first line of a TS/TSX file that holds colour *data*
 *
 * Run:  npm run check:design      (also part of `npm run lint`'s CI step)
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'apps', 'web', 'src');
const SCALE = new Set([0, 1, 2, 4, 8, 12, 16, 24, 32, 48, 64]);
const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
const SPACING_PROP =
  /^(padding(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?|margin(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?|gap|row-gap|column-gap|border-radius|border-(?:top|bottom)-(?:left|right)-radius)$/;

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const rel = (p) => path.relative(root, p);
const problems = [];
let inKeyframes = 0;
const MOTION_OK = new Set(['transform', 'opacity', 'visibility']);

/** Rule 3: only compositor-friendly properties may animate. */
function motion(file, i, line, raw) {
  if (/@keyframes/.test(line)) inKeyframes = 1;
  const t = /(?:^|[\s{;])transition(?:-property)?\s*:\s*([^;}]+)/.exec(line);
  if (t) {
    const parts = t[1].split(/,(?![^(]*\))/).map((p) => p.trim().split(/\s+/)[0]);
    for (const p of parts)
      if (p && p !== 'none' && !MOTION_OK.has(p))
        problems.push(
          `${rel(file)}:${i + 1}: transition on '${p}' (only opacity and transform): ${raw.trim()}`,
        );
  }
  if (inKeyframes) {
    const d = /^\s*([a-z-]+)\s*:/.exec(line);
    if (
      d &&
      !MOTION_OK.has(d[1]) &&
      !/^(from|to|\d+%)$/.test(d[1]) &&
      d[1] !== 'animation-timing-function'
    )
      problems.push(
        `${rel(file)}:${i + 1}: keyframe animates '${d[1]}' (only opacity and transform): ${raw.trim()}`,
      );
    if (/^\s*}\s*$/.test(line) && /^}/.test(raw)) inKeyframes = 0;
  }
}

for (const file of walk(src)) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');
  if (file.endsWith('.css') && !file.endsWith('tokens.css')) {
    let inComment = false;
    lines.forEach((raw, i) => {
      // strip /* … */ comments but remember a design-ok marker
      const ok = /design-ok/.test(raw);
      let line = raw;
      if (inComment) {
        if (line.includes('*/')) {
          line = line.slice(line.indexOf('*/') + 2);
          inComment = false;
        } else return;
      }
      line = line.replace(/\/\*.*?\*\//g, '');
      if (line.includes('/*')) {
        line = line.slice(0, line.indexOf('/*'));
        inComment = true;
      }
      if (ok) return;
      motion(file, i, line, raw);
      if (COLOR.test(line.replace(/url\([^)]*\)/g, '')))
        problems.push(`${rel(file)}:${i + 1}: colour literal, use a token: ${raw.trim()}`);
      const decl = /^\s*([\w-]+)\s*:\s*([^;{}]+);?\s*$/.exec(line);
      if (decl && SPACING_PROP.test(decl[1])) {
        const stripped = decl[2].replace(/var\([^)]*\)/g, '');
        for (const m of stripped.matchAll(/(-?\d*\.?\d+)px/g)) {
          if (!SCALE.has(Math.abs(Number(m[1]))))
            problems.push(
              `${rel(file)}:${i + 1}: ${decl[1]} uses ${m[0]}, off the spacing scale: ${raw.trim()}`,
            );
        }
      }
    });
  } else if (/\.(ts|tsx)$/.test(file) && !/\.test\.tsx?$/.test(file)) {
    if (/^\/\/ design-ok-file:/.test(lines[0] ?? '')) continue;
    lines.forEach((raw, i) => {
      if (/design-ok/.test(raw)) return;
      const code = raw.replace(/\/\/.*$/, '');
      if (COLOR.test(code) && !/^\s*(\*|\/\*)/.test(raw))
        problems.push(`${rel(file)}:${i + 1}: colour literal in a component: ${raw.trim()}`);
    });
  }
}

if (problems.length) {
  console.error(`check-design: ${problems.length} problem(s)\n` + problems.join('\n'));
  process.exit(1);
}
console.log('check-design: ok (no colour literals outside tokens.css, spacing and radii on scale)');
