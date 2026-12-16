import { describe, expect, it } from 'vitest';
import { contrastRatio } from '@lorekeeper/shared';
import { INK_SURFACE, accentInks } from './accent';

const SAMPLES = [
  '#d2a24c', '#e0b84a', '#c8793c', '#aeb7c0', '#d0566a', '#3fa592', '#5b7fd0', '#8a6ad0',
  '#9a6b3f', '#7f9a56', // the preset metals and inks
  '#000000', '#ffffff', '#ffff00', '#00ffff', '#808080', '#0a0a40', '#fff0f0', '#123456',
]; // prettier-ignore

describe('accent ink clamp', () => {
  it.each(SAMPLES)('accent %s gives readable ink in both themes', (c) => {
    const ink = accentInks(c);
    expect(contrastRatio(ink.dark, INK_SURFACE.dark)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(ink.light, INK_SURFACE.light)).toBeGreaterThanOrEqual(4.5);
  });

  it('leaves a good accent mostly alone and only pulls a bad one far', () => {
    expect(accentInks('#d2a24c').dark).not.toBe('#ffffff');
    expect(accentInks('#ffffff').light).not.toBe('#ffffff');
  });
});
