import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { endSession, importWorkbook, launch, newSession, root } from './helpers';

// Captures every screen, both themes, desktop and phone width, from the synthetic fixtures only.
// Used for before/after evidence of a redesign:  CAPTURE_DIR=scratch/captures/before npm run capture
// Never writes into docs/screenshots (those are the README images; see screenshots.spec.ts).
test.skip(!process.env.CAPTURE, 'set CAPTURE=1 (npm run capture) to capture every screen');

const dir = path.resolve(root, process.env.CAPTURE_DIR ?? 'scratch/captures/current');
mkdirSync(dir, { recursive: true });

const DESKTOP = { width: 1360, height: 860 };
const PHONE = { width: 375, height: 812 };

async function shot(page: Page, theme: string, name: string) {
  await page.waitForTimeout(450); // let route and overlay transitions settle
  await page.screenshot({ path: path.join(dir, `${theme}-${name}.png`) });
}

/** Navigate by sidebar name; on phone widths the sidebar is a slide-over menu. */
async function go(page: Page, name: string) {
  if ((page.viewportSize()?.width ?? 1000) < 900) {
    await page.getByRole('button', { name: 'Open menu' }).click();
  }
  await page.getByRole('button', { name, exact: true }).first().click();
}

/** Single-key shortcuts ignore events from form fields, so drop focus first. */
const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement)?.blur());

async function setTheme(page: Page, theme: 'Dark' | 'Light') {
  await page.setViewportSize(DESKTOP);
  await go(page, 'Settings');
  await page.getByRole('button', { name: theme, exact: true }).click();
}

test('capture every screen', async () => {
  test.setTimeout(300_000);
  const s = newSession();
  try {
    const { page } = await launch(s, DESKTOP);

    // First run: nothing imported yet, so the welcome and empty states show.
    for (const theme of ['Dark', 'Light'] as const) {
      await setTheme(page, theme);
      const t = theme.toLowerCase();
      await go(page, 'Dashboard');
      await shot(page, t, 'welcome');
      await go(page, 'Library');
      await shot(page, t, 'library-empty');
    }

    await importWorkbook(page, 'Watching_Tracker.xlsx');
    await importWorkbook(page, 'Reading_Tracker.xlsx');

    for (const theme of ['Dark', 'Light'] as const) {
      const t = theme.toLowerCase();
      await setTheme(page, theme);

      await go(page, 'Dashboard');
      await page.waitForTimeout(900);
      await shot(page, t, 'dashboard');

      await go(page, 'Library');
      await page.locator('.trow').first().waitFor();
      await shot(page, t, 'library-table');
      await page.getByRole('button', { name: 'Card view' }).click();
      await shot(page, t, 'library-cards');
      await page.getByRole('button', { name: 'Table view' }).click();

      await page
        .getByRole('button', { name: /^Status/ })
        .first()
        .click();
      await shot(page, t, 'library-filter-open');
      await page.keyboard.press('Escape');

      await page.locator('.trow .cell-title button').nth(2).click();
      await page.getByRole('dialog', { name: 'Title details' }).waitFor();
      await shot(page, t, 'drawer');
      await page.keyboard.press('Escape');

      await page.locator('.trow .cell-check input, .trow input[type=checkbox]').first().check();
      await shot(page, t, 'library-bulk');
      await page.locator('.trow .cell-check input, .trow input[type=checkbox]').first().uncheck();

      await blur(page);
      await page.keyboard.press('n');
      await page.getByLabel('Title', { exact: true }).waitFor();
      await shot(page, t, 'quick-add');
      await page.keyboard.press('Escape');

      await blur(page);
      await page.keyboard.press('Control+k');
      await page.getByRole('dialog', { name: 'Command palette' }).waitFor();
      await page.keyboard.type('ash');
      await shot(page, t, 'palette');
      await page.keyboard.press('Escape');

      await blur(page);
      await page.keyboard.press('?');
      await shot(page, t, 'help');
      await page.keyboard.press('Escape');

      await go(page, 'Categories');
      await shot(page, t, 'categories');
      await go(page, 'Tags');
      await shot(page, t, 'tags');
      await go(page, 'Import / Export');
      await shot(page, t, 'import-export');
      await go(page, 'AniList');
      await shot(page, t, 'anilist-review');
      await page.getByRole('tab', { name: 'Import from account' }).click();
      await shot(page, t, 'anilist-import');
      await go(page, 'Settings');
      await shot(page, t, 'settings');
    }

    // Phone width, both themes.
    for (const theme of ['Dark', 'Light'] as const) {
      const t = theme.toLowerCase();
      await setTheme(page, theme);
      await page.setViewportSize(PHONE);
      await go(page, 'Dashboard');
      await page.waitForTimeout(900);
      await shot(page, t, 'phone-dashboard');
      await go(page, 'Library');
      await page.locator('.trow').first().waitFor();
      await shot(page, t, 'phone-library');
      await page.locator('.trow .cell-title button').nth(2).click();
      await page.getByRole('dialog', { name: 'Title details' }).waitFor();
      await shot(page, t, 'phone-drawer');
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Open menu' }).click();
      await shot(page, t, 'phone-menu');
      await page.keyboard.press('Escape');
    }
  } finally {
    await endSession(s);
  }
});
