// design-ok-file: the surfaces below mirror two tokens (checked in tokens.test.ts); they are data
import { accentInk } from '@lorekeeper/shared';

/** The darkest/lightest page surface an accent-coloured label can sit on (--surface-hover). */
export const INK_SURFACE = { dark: '#3b2f23', light: '#efe2c3' } as const;

/** Link/label ink for a chosen accent in each theme, guaranteed ≥ 4.5:1 on its surface. */
export function accentInks(accent: string) {
  return {
    dark: accentInk(accent, '#ffffff', INK_SURFACE.dark, 0.4),
    light: accentInk(accent, '#000000', INK_SURFACE.light, 0.48),
  };
}
