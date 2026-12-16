import { expect, test } from '@playwright/test';
import { endSession, importWorkbook, launch, newSession, type Session } from './helpers';

// The two decorative-layer switches in Settings > Appearance: Plain reading and Ambient light.
let s: Session;
test.beforeEach(() => {
  s = newSession();
});
test.afterEach(() => endSession(s));

const flickers = (page: import('@playwright/test').Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'lk-flicker')
        .length,
  );

test('Plain reading and Ambient light switch the decorative layer on and off', async () => {
  const { page } = await launch(s);
  await importWorkbook(page, 'Watching_Tracker.xlsx'); // the Atrium shows its ornaments once there is data
  const root = page.locator('html');

  // defaults: ambient on, plain off
  await expect(root).toHaveAttribute('data-ambient', '');
  await expect(root).not.toHaveAttribute('data-plain', '');
  expect(await flickers(page)).toBe(1);

  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  const ambient = page.getByRole('switch', { name: /Ambient light/ });
  const plain = page.getByRole('switch', { name: /Plain reading/ });
  await expect(ambient).toHaveAttribute('aria-checked', 'true');

  // ambient off: the flicker stops, nothing else changes
  await ambient.click();
  await expect(root).not.toHaveAttribute('data-ambient', '');
  expect(await flickers(page)).toBe(0);
  await ambient.click();
  await expect(root).toHaveAttribute('data-ambient', '');

  // plain on: textures, vignette, ornaments and motion are gone; ambient is forced off and disabled
  await plain.click();
  await expect(root).toHaveAttribute('data-plain', '');
  await expect(root).not.toHaveAttribute('data-ambient', '');
  await expect(ambient).toBeDisabled();
  expect(await flickers(page)).toBe(0);
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--tex-paper').trim(),
    ),
  ).toBe('none');
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--vignette').trim(),
    ),
  ).toBe('0');
  await page.getByRole('button', { name: 'Dashboard', exact: true }).first().click();
  expect(
    await page
      .locator('.ornament')
      .first()
      .evaluate((el) => getComputedStyle(el).display),
  ).toBe('none');
  const ms = await page
    .locator('.btn')
    .first()
    .evaluate((el) => {
      const d = getComputedStyle(el).transitionDuration.split(',')[0]!.trim();
      return d.endsWith('ms') ? parseFloat(d) : parseFloat(d) * 1000;
    });
  expect(ms).toBeLessThan(1); // motion is off

  // the choices survive a reload (they are saved with the other appearance settings)
  await page.reload();
  await expect(root).toHaveAttribute('data-plain', '');
  await expect(root).not.toHaveAttribute('data-ambient', '');
});

test('the OS reduce-motion preference hides the ambient flicker even while the switch is on', async () => {
  const { page } = await launch(s);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-ambient', '');
  // the animation is declared but its layer is not displayed, so nothing runs
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body, '::after').display))
    .toBe('none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body, '::after').display))
    .not.toBe('none');
});
