/**
 * Original ornament set for the Arcane Library style: drawn for this project, nothing copied.
 * Every shape is decorative (aria-hidden) and uses currentColor, so a parent's colour sets it;
 * `.ornament` (base.css) fades the whole set out in Plain reading.
 *
 *   astrolabe      concentric rings, degree ticks, crossed arcs and a pointer (hero watermark)
 *   star           eight-point star (covers, spines, markers)
 *   sigil          the brand mark: an open book under a crescent
 *   divider        a rule with a central diamond (between major sections)
 *   flourish       a corner flourish for a few key panels
 *   seal           a scalloped wax seal (the round "+" button)
 *   ribbon         a bookmark ribbon with a swallow-tail (tabs)
 *   constellation  seven stars joined by hairlines (empty-state flavour)
 *
 * Mount <OrnamentSprite /> once near the root; use <Ornament name="…" /> anywhere.
 */
export type OrnamentName =
  'astrolabe' | 'star' | 'sigil' | 'divider' | 'flourish' | 'seal' | 'ribbon' | 'constellation';

/** Natural aspect ratio (width / height) of each symbol, so callers can size by width or height. */
export const ORNAMENT_RATIO: Record<OrnamentName, number> = {
  astrolabe: 1,
  star: 1,
  sigil: 1,
  divider: 16,
  flourish: 1,
  seal: 1,
  ribbon: 24 / 64,
  constellation: 2,
};

export function OrnamentSprite() {
  const line = { fill: 'none', stroke: 'currentColor' } as const;
  return (
    <svg
      width="0"
      height="0"
      style={{ position: 'absolute' }}
      aria-hidden="true"
      focusable="false"
      data-ornament-sprite=""
    >
      <defs>
        <symbol id="orn-astrolabe" viewBox="0 0 200 200" {...line} strokeWidth="1.2">
          <circle cx="100" cy="100" r="96" />
          <circle cx="100" cy="100" r="88" strokeDasharray="1.2 4.6" />
          <circle cx="100" cy="100" r="76" />
          <circle cx="100" cy="100" r="52" strokeDasharray="10 5" />
          <circle cx="100" cy="100" r="30" />
          <path d="M100 4V196M4 100H196" strokeWidth=".8" />
          <path d="M100 24C144 52 144 148 100 176C56 148 56 52 100 24Z" />
          <path d="M24 100C52 56 148 56 176 100C148 144 52 144 24 100Z" strokeWidth=".8" />
          <path d="M100 100L158 52" strokeWidth="2" />
          <circle cx="158" cy="52" r="5" fill="currentColor" stroke="none" />
          <path
            d="M100 10l3 7-3 7-3-7zM100 176l3 7-3 7-3-7zM10 100l7-3 7 3-7 3zM176 100l7-3 7 3-7 3z"
            fill="currentColor"
            stroke="none"
          />
        </symbol>
        <symbol id="orn-star" viewBox="0 0 40 40" {...line} strokeWidth="1.6">
          <path
            d="M20 3L24 16 37 20 24 24 20 37 16 24 3 20 16 16Z"
            fill="currentColor"
            fillOpacity=".18"
          />
          <circle cx="20" cy="20" r="3" />
        </symbol>
        <symbol
          id="orn-sigil"
          viewBox="0 0 48 48"
          {...line}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <circle cx="24" cy="24" r="21" strokeWidth="1.4" />
          <path d="M24 17v18M24 17C20 14 14 14 10 16v17c4-2 10-2 14 2 4-4 10-4 14-2V16c-4-2-10-2-14 1Z" />
          <path
            d="M31 8.5a6.5 6.5 0 1 0 5 8.5 5 5 0 0 1-5-8.5Z"
            fill="currentColor"
            stroke="none"
          />
        </symbol>
        <symbol id="orn-divider" viewBox="0 0 320 20" {...line} strokeWidth="1.2">
          <path d="M0 10H132M188 10H320" />
          <path d="M160 2l8 8-8 8-8-8z" fill="currentColor" fillOpacity=".25" />
          <circle cx="140" cy="10" r="2" fill="currentColor" stroke="none" />
          <circle cx="180" cy="10" r="2" fill="currentColor" stroke="none" />
        </symbol>
        <symbol
          id="orn-flourish"
          viewBox="0 0 80 80"
          {...line}
          strokeWidth="1.4"
          strokeLinecap="round"
        >
          <path d="M4 76V30C4 16 16 4 30 4h46" />
          <path d="M12 76V34C12 22 22 12 34 12h42" strokeWidth=".8" />
          <path d="M22 22c8 0 14 6 14 13s-6 11-11 9-4-9 1-9" />
          <path d="M40 22c0 5 4 9 9 9-1-6-4-9-9-9Z" fill="currentColor" fillOpacity=".3" />
        </symbol>
        <symbol id="orn-seal" viewBox="0 0 64 64">
          <path
            d="M32 2c5 0 7 5 12 5s8-2 11 2-1 8 1 12 7 5 6 10-6 6-7 11 2 9-3 11-8-1-12 1-7 7-12 7-8-5-12-7-9 1-12-3 1-8-1-12-7-5-6-10 6-6 7-11-2-9 3-11 8 1 12-1 7-5 12-5Z"
            fill="currentColor"
          />
          <circle
            cx="32"
            cy="32"
            r="19"
            fill="none"
            strokeWidth="2"
            style={{ stroke: 'var(--shade)', strokeOpacity: 0.3 }}
          />
          <path
            d="M32 21l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"
            style={{ fill: 'var(--shade)', fillOpacity: 0.3 }}
          />
        </symbol>
        <symbol id="orn-ribbon" viewBox="0 0 24 64" fill="currentColor">
          <path d="M0 0h24v64l-12-12L0 64Z" />
        </symbol>
        <symbol id="orn-constellation" viewBox="0 0 160 80" {...line} strokeWidth="1">
          <path d="M8 62L38 40 62 52 96 22 124 34 152 12" strokeDasharray="3 3" />
          <g fill="currentColor" stroke="none">
            <circle cx="8" cy="62" r="2.4" />
            <circle cx="38" cy="40" r="3" />
            <circle cx="62" cy="52" r="2.2" />
            <circle cx="96" cy="22" r="3.4" />
            <circle cx="124" cy="34" r="2.2" />
            <circle cx="152" cy="12" r="2.8" />
            <circle cx="80" cy="70" r="1.6" />
          </g>
        </symbol>
      </defs>
    </svg>
  );
}

export function Ornament({
  name,
  size = 24,
  className = '',
}: {
  name: OrnamentName;
  /** Height in px; width follows the symbol's natural ratio. */
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={`ornament ${className}`.trim()}
      width={Math.round(size * ORNAMENT_RATIO[name])}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <use href={`#orn-${name}`} />
    </svg>
  );
}
