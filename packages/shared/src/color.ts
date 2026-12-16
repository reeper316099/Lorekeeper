/** Readable text color (#000/#fff) for a given #RRGGBB background (WCAG luminance). */
export function readableTextColor(hex: string): '#000000' | '#ffffff' {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#ffffff';
  const n = parseInt(m[1]!, 16);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.4 ? '#000000' : '#ffffff';
}

function toRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  const n = m ? parseInt(m[1]!, 16) : 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex(rgb: number[]): string {
  return '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}
function luminance(hex: string): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = toRgb(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
/** WCAG contrast ratio between two #RRGGBB colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
/**
 * Text colour for the user's accent when it is used as ink on a page surface (links, active
 * labels, focus rings). Starts from the accent pulled `start` of the way toward `toward`
 * (white on dark surfaces, black on light) and keeps pulling until it reaches `min` contrast
 * against `surface`. Whatever the accent, the result is readable.
 */
export function accentInk(
  brand: string,
  toward: '#ffffff' | '#000000',
  surface: string,
  start: number,
  min = 4.5,
): string {
  const a = toRgb(brand);
  const b = toRgb(toward);
  for (let t = start; t <= 1.0001; t += 0.04) {
    const mixed = toHex(a.map((v, i) => v + (b[i]! - v) * Math.min(t, 1)));
    if (contrastRatio(mixed, surface) >= min) return mixed;
  }
  return toward;
}
