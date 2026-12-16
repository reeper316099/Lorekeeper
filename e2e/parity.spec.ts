import { expect, test, type Page } from '@playwright/test';
import { FIXTURES, endSession, importWorkbook, launch, newSession, type Session } from './helpers';

// Feature Parity Map (docs/arcane-library-redesign/FEATURE-PARITY-MAP.md): one test per group of
// rows, driven through the real UI against the Go server. Row ids are in the test names.
let s: Session;
test.beforeEach(() => {
  s = newSession();
});
test.afterEach(() => endSession(s));
test.setTimeout(120_000);
test.use({ actionTimeout: 8_000 });

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const go = (page: Page, name: string) =>
  nav(page).getByRole('button', { name, exact: true }).click();
const h1 = (page: Page) => page.locator('h1').first();
const theme = (page: Page) => page.locator('html').evaluate((el) => el.dataset.theme);

test('Shell S1-S8, S10, S11', async () => {
  const { page } = await launch(s);
  await importWorkbook(page, 'Watching_Tracker.xlsx');
  await importWorkbook(page, 'Reading_Tracker.xlsx');

  // S1: seven routes, route persisted across a reload
  const routes: [string, string][] = [
    ['Dashboard', 'Dashboard'],
    ['Library', 'Library'],
    ['Categories', 'Categories'],
    ['Tags', 'Tags'],
    ['Import / Export', 'Import & export'],
    ['AniList', 'AniList'],
    ['Settings', 'Settings'],
  ];
  for (const [name, heading] of routes) {
    await go(page, name);
    await expect(h1(page)).toHaveText(heading);
  }
  await go(page, 'Tags');
  await page.reload();
  await expect(h1(page)).toHaveText('Tags');

  // S2, S3: category list with counts filters the Library; empty categories toggle
  await go(page, 'Dashboard');
  const anime = nav(page).getByRole('button', { name: /^Anime/ });
  await expect(anime).toContainText('43');
  await anime.click();
  await expect(h1(page)).toHaveText('Anime'); // the heading names the filtered category
  await expect(page.getByRole('list', { name: 'Active filters' })).toContainText('Anime');
  await expect(page.getByText('43 titles')).toBeVisible();
  const more = nav(page).getByRole('button', { name: /^Show \d+ empty categor/ });
  await more.click();
  await expect(nav(page).getByRole('button', { name: 'Hide empty categories' })).toBeVisible();
  await nav(page).getByRole('button', { name: 'Hide empty categories' }).click();

  // S4: collapse to a rail and back
  await nav(page)
    .getByRole('button', { name: /Collapse/ })
    .click();
  await expect(page.locator('.app.collapsed')).toBeVisible();
  await nav(page)
    .getByRole('button', { name: /Expand/ })
    .click();
  await expect(page.locator('.app.collapsed')).toHaveCount(0);

  // S5: Dark / Light / System
  await go(page, 'Settings');
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect.poll(() => theme(page)).toBe('light');
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect.poll(() => theme(page)).toBe('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.getByRole('button', { name: 'System', exact: true }).click();
  await expect.poll(() => theme(page)).toBe('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => theme(page)).toBe('dark');
  await page.getByRole('button', { name: 'Dark', exact: true }).click(); // an explicit choice, so the toggle's direction is certain
  await expect.poll(() => theme(page)).toBe('dark');
  await nav(page).getByRole('button', { name: /theme/ }).click(); // sidebar toggle flips it
  await expect.poll(() => theme(page)).toBe('light');

  // S6: skip link moves focus to the main region
  await go(page, 'Library');
  await page.reload(); // a fresh page: Tab starts from the top of the document
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();

  // S7: global search jumps to the Library and filters
  await go(page, 'Dashboard');
  await page.getByLabel('Search titles').fill('zzzz-no-such-title');
  await expect(h1(page)).toHaveText(/Library|Anime/);
  await expect(page.getByText('No matches')).toBeVisible();
  await page.getByLabel('Search titles').fill('');
  await expect(page.getByText(/\d+ titles/).first()).toBeVisible();

  // S8: top bar buttons ("Add title" is unique on the Library page)
  await expect(page.getByRole('button', { name: 'Add title' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Open command palette' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Keyboard shortcuts' })).toBeVisible();

  // S10, S11: keys and the help modal
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Control+n');
  await expect(page.getByLabel('Title', { exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  await page.keyboard.press('Escape');
  await go(page, 'Dashboard');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('/');
  await expect(h1(page)).toHaveText(/Library|Anime/);
  await expect(page.getByLabel('Search titles')).toBeFocused();
});

test('Mobile menu S4: focus trap, Escape, scrim', async () => {
  const { page } = await launch(s, { width: 700, height: 900 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.locator('.sidebar.open')).toBeVisible();
  for (let i = 0; i < 30; i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('nav.sidebar'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('.sidebar.open')).toHaveCount(0);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.locator('.nav-scrim').click({ position: { x: 650, y: 400 } });
  await expect(page.locator('.sidebar.open')).toHaveCount(0);
});

test('Dashboard D1-D6', async () => {
  const { page } = await launch(s);
  // D6: welcome state before any data
  await go(page, 'Dashboard');
  await expect(page.getByText('Welcome to your lorekeeper')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Import my spreadsheets' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start blank' })).toBeVisible();

  await importWorkbook(page, 'Watching_Tracker.xlsx');
  await importWorkbook(page, 'Reading_Tracker.xlsx');
  await go(page, 'Dashboard');
  const total = page.getByRole('group', { name: 'Library' });

  // D1: library switch
  const value = () => page.locator('.stat', { hasText: 'Total titles' }).locator('.stat-value');
  await expect(value()).toHaveText('114');
  await page.getByRole('button', { name: 'Watching', exact: true }).first().click();
  await expect(value()).toHaveText('48');
  await page.getByRole('button', { name: 'Reading', exact: true }).first().click();
  await expect(value()).toHaveText('66');
  await page.getByRole('button', { name: 'All', exact: true }).first().click();
  void total;

  // D2: stat cards; "Behind the recap" opens the Library filtered
  for (const t of ['Total titles', 'Completed', 'Average score', 'Behind the recap'])
    await expect(page.locator('.stat', { hasText: t }).first()).toBeVisible();
  await page.locator('.stat', { hasText: 'Behind the recap' }).first().click();
  await expect(h1(page)).toHaveText('Library');
  await expect(page.getByRole('list', { name: 'Active filters' })).toContainText(/behind/i);
  await go(page, 'Dashboard');

  // D3: Continue shelf: add one, take one away, open the drawer
  const first = page.locator('button[aria-label^="Add one to"]').first();
  const label = (await first.getAttribute('aria-label'))!.replace('Add one to ', '');
  const card = page.locator('.shelf-card', { has: first }).first();
  const num = card.locator('strong').first();
  const before = Number(await num.textContent());
  await first.click();
  await expect(num).toHaveText(String(before + 1));
  await card.getByRole('button', { name: `Decrease progress for ${label}` }).click();
  await expect(num).toHaveText(String(before));
  await card.getByRole('button', { name: label, exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Title details' })).toBeVisible();
  await page.keyboard.press('Escape');

  // D4, D5: charts and lists are present
  for (const t of [
    'Status',
    'Score distribution',
    'Activity',
    'Titles per category',
    'Top tags',
    'Recently updated',
    'Highest rated',
    'Backlog',
  ])
    await expect(page.locator('.card-title h3', { hasText: t }).first()).toBeVisible();
  await page.locator('.card', { hasText: 'Recently updated' }).locator('button').first().click();
  await expect(page.getByRole('dialog', { name: 'Title details' })).toBeVisible();
  await page.keyboard.press('Escape');
});

const blur = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

test('Library L1-L12', async () => {
  const { page } = await launch(s);
  await importWorkbook(page, 'Watching_Tracker.xlsx');
  await importWorkbook(page, 'Reading_Tracker.xlsx');
  await go(page, 'Library');
  await expect(page.getByText('114 titles')).toBeVisible();
  const rows = page.locator('.trow');
  await expect(rows.first()).toBeVisible();

  // L1, L12: row parts, generated cover fallback
  const row = rows.first();
  await expect(row.getByRole('checkbox')).toBeVisible();
  await expect(row.locator('.cover')).toBeVisible();
  await expect(row.locator('.cell-title button')).toBeVisible();
  await expect(row.getByLabel('Status')).toBeVisible();
  await expect(row.getByLabel('Score')).toBeVisible();
  await expect(row.getByRole('button', { name: 'Increase progress' })).toBeVisible();

  // L2, L3: card view and back
  await page.getByRole('button', { name: 'Card view' }).click();
  await expect(page.locator('.tile').first()).toBeVisible();
  await expect(page.locator('.tile .cover').first()).toBeVisible();
  await page.getByRole('button', { name: 'Table view' }).click();
  await expect(rows.first()).toBeVisible();

  // L4: sort by header, by the select, and flip the order
  await page.locator('.th-sort', { hasText: 'Score' }).first().click();
  await expect(page.locator('.th-sort.is-sorted', { hasText: 'Score' })).toBeVisible();
  await page.getByLabel('Sort by').selectOption({ label: 'Title' });
  await expect(page.locator('.th-sort.is-sorted', { hasText: 'Title' })).toBeVisible();
  const firstTitle = () => rows.first().locator('.cell-title button').textContent();
  let firstBefore = await firstTitle();
  await expect // wait until the rows have settled on the new sort
    .poll(async () => {
      const now = await firstTitle();
      const settled = now === firstBefore;
      firstBefore = now;
      return settled;
    })
    .toBe(true);
  const order = page.getByRole('button', { name: /^(Ascending|Descending)$/ });
  const was = await order.getAttribute('aria-label');
  await order.click();
  await expect(order).not.toHaveAttribute('aria-label', was!);
  await expect
    .poll(async () => rows.first().locator('.cell-title button').textContent())
    .not.toBe(firstBefore);

  // L5: column chooser removes a column from the header, and puts it back
  const score = page.locator('.thead').getByText('Score', { exact: true });
  await expect(score).toBeVisible();
  await page.getByRole('button', { name: 'Columns' }).click();
  await page.locator('.pop label', { hasText: 'Score' }).getByRole('checkbox').uncheck();
  await expect(score).toHaveCount(0);
  await page.locator('.pop label', { hasText: 'Score' }).getByRole('checkbox').check();
  await page.keyboard.press('Escape');
  await expect(score).toBeVisible();

  // L6, L7: a filter, its chip, and removing the chip
  const filters = page.getByRole('search', { name: 'Library filters' });
  await filters.getByRole('button', { name: /^Status/ }).click();
  await page.locator('[role=option]').first().click();
  await page.keyboard.press('Escape');
  const chips = page.getByRole('list', { name: 'Active filters' });
  await expect(chips).toBeVisible();
  await chips
    .getByRole('button', { name: /^Remove filter/ })
    .first()
    .click();
  await expect(chips).toHaveCount(0);

  // L8: save, recall and delete a view
  await filters.getByRole('button', { name: /^Status/ }).click();
  await page.locator('[role=option]').first().click();
  await page.keyboard.press('Escape');
  await filters.getByRole('button', { name: 'Views' }).click();
  await page.getByLabel('View name').fill('Parity view');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.keyboard.press('Escape');
  await filters.getByRole('button', { name: /^Clear/ }).click();
  await filters.getByRole('button', { name: 'Views' }).click();
  await page.getByRole('button', { name: 'Parity view', exact: true }).click();
  await expect(chips).toBeVisible();
  await filters.getByRole('button', { name: 'Views' }).click();
  await page.getByRole('button', { name: 'Delete view Parity view' }).click();
  await page.keyboard.press('Escape');
  await filters.getByRole('button', { name: /^Clear/ }).click();

  // L9: counts and the empty-result message with its clear button
  await page.getByLabel('Search titles').fill('zzzz-nothing');
  await expect(page.getByText('No matches')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).first().click();
  await expect(page.getByText('114 titles')).toBeVisible();

  // L10: keyboard cursor and keys
  await blur(page);
  await page.keyboard.press('j');
  await expect(page.locator('.trow.cursor')).toHaveCount(1);
  await page.keyboard.press('j');
  await page.keyboard.press('k');
  await page.keyboard.press('x');
  await expect(page.locator('.bulkbar')).toBeVisible();
  await page.keyboard.press('x');
  await page.keyboard.press('f');
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog', { name: 'Title details' })).toBeVisible();
  await page.keyboard.press('Escape');

  // L11: bulk bar: each action applies to the selection and clears it; delete asks first
  const pick = async () => {
    await page.locator('.trow').nth(0).getByRole('checkbox').check();
    await page.locator('.trow').nth(1).getByRole('checkbox').check();
  };
  const bulk = page.getByRole('toolbar', { name: 'Bulk actions' });
  await pick();
  await expect(bulk).toContainText('2 selected');
  await bulk.getByLabel('Add tag to selection').fill('parity-tag');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Updated 2 titles')).toBeVisible();
  await expect(bulk).toHaveCount(0);
  await pick();
  await bulk.getByLabel('Set status').selectOption({ label: 'Completed' });
  await expect(bulk).toHaveCount(0);
  await pick();
  await expect(bulk.getByLabel('Move to category')).toBeVisible();
  await bulk.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByText('114 titles')).toBeVisible();
  await bulk.getByRole('button', { name: 'Clear' }).click();
  await expect(bulk).toHaveCount(0);
});

test('Drawer, quick add, palette T1-T3, T5-T9, S12', async () => {
  const { page } = await launch(s);
  await importWorkbook(page, 'Watching_Tracker.xlsx');
  await go(page, 'Library');
  const dialog = page.getByRole('dialog', { name: 'Title details' });
  const opener = page.locator('.trow .cell-title button').first();

  // T1: open, Escape closes and focus returns to where it came from
  await opener.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();

  // T2: editable title autosaves; favourite toggles; the stepper moves; sections exist
  await opener.click();
  const title = dialog.getByLabel('Title', { exact: true });
  await title.fill('Parity Renamed Title');
  await title.blur();
  await dialog.getByRole('button', { name: 'Toggle favorite' }).click();
  await dialog.getByRole('button', { name: 'Increase' }).click();
  for (const t of ['Details', 'Tags', 'Notes', 'Links', 'Activity'])
    await expect(dialog.getByRole('heading', { name: t })).toBeVisible();
  await page.getByRole('button', { name: 'Close details' }).click();
  await page.getByLabel('Search titles').fill('Parity Renamed');
  await expect(
    page.locator('.trow .cell-title button', { hasText: 'Parity Renamed Title' }),
  ).toBeVisible();
  await page.getByLabel('Search titles').fill('');

  // T3: tag editor adds and removes a tag
  await page
    .locator('.trow .cell-title button', { hasText: 'Parity Renamed Title' })
    .first()
    .click();
  await dialog.getByLabel('Add tag').fill('parity-drawer-tag');
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: 'Remove tag parity-drawer-tag' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove tag parity-drawer-tag' }).click();
  await expect(dialog.getByRole('button', { name: 'Remove tag parity-drawer-tag' })).toHaveCount(0);

  // T5: the AniList panel is offered in the drawer (the lookup itself needs the network: not run)
  await expect(dialog.getByText(/AniList/i).first()).toBeVisible();

  // T7, S12: delete shows a toast with Undo, and Undo brings the title back
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  const confirm = page
    .getByRole('dialog')
    .filter({ hasText: /Delete|delete/ })
    .last();
  if (await confirm.getByRole('button', { name: 'Delete' }).count())
    await confirm.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByLabel('Search titles').fill('Parity Renamed');
  await expect(
    page.locator('.trow .cell-title button', { hasText: 'Parity Renamed Title' }),
  ).toBeVisible();
  await page.getByLabel('Search titles').fill('');

  // T8: quick add: validation, then add, then the toast offers Open
  await page.getByRole('button', { name: 'Add title' }).click();
  const add = page.getByRole('dialog', { name: 'Add a title' });
  await add.getByRole('button', { name: 'Watching', exact: true }).click(); // no Reading categories on a fresh profile
  await add.getByRole('button', { name: 'Add title' }).click();
  await expect(add).toContainText('Give the title a name.');
  await add.getByLabel('Title', { exact: true }).fill('Parity Quick Added');
  await add.getByRole('button', { name: 'Add title' }).click();
  await expect(page.getByRole('button', { name: 'Open', exact: true })).toBeVisible();

  // T9: palette: titles and commands, run a command
  await blur(page);
  await page.keyboard.press('Control+k');
  const pal = page.getByRole('dialog', { name: 'Command palette' });
  await pal.getByRole('combobox', { name: /Search titles and commands/ }).fill('Parity Quick');
  await expect(pal.locator('[role=option]').first()).toContainText('Parity Quick Added');
  await pal.getByRole('combobox').fill('settings');
  await expect(pal.locator('[role=option]').first()).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(h1(page)).toHaveText('Settings');
});

test('Categories, Tags, Import, Settings: M1, M2, I1-I4, A1, G1-G4', async () => {
  const { page } = await launch(s);
  await importWorkbook(page, 'Watching_Tracker.xlsx'); // I1 (and I2: mapping and warnings steps) via the wizard
  await importWorkbook(page, 'Reading_Tracker.xlsx');

  // M1: add a category (duplicate refused), rename, move, delete with the move-to modal
  await go(page, 'Categories');
  await page.getByLabel('New category name').fill('Parity Shelf');
  await page.getByRole('button', { name: 'Add category' }).click();
  const shelf = page.getByLabel('Name of Parity Shelf');
  await expect(shelf).toBeVisible();
  await page.getByLabel('New category name').fill('Parity Shelf'); // a duplicate is refused inline
  await expect(page.getByRole('button', { name: 'Add category' })).toBeDisabled();
  await expect(page.getByText(/already|exists|duplicate/i).first()).toBeVisible();
  await shelf.fill('Parity Shelf 2');
  await shelf.blur();
  await expect(page.getByLabel('Name of Parity Shelf 2')).toBeVisible();
  const down = page.getByLabel('Move down').first();
  await down.click();
  await page.getByRole('button', { name: 'Delete Parity Shelf 2' }).click(); // empty: deleted at once
  await expect(page.getByLabel('Name of Parity Shelf 2')).toHaveCount(0);
  await page.getByRole('button', { name: 'Delete Sci-Fi' }).click(); // has titles: asks where they go
  await expect(page.getByLabel('Move titles to')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByLabel('Name of Sci-Fi')).toBeVisible();

  // M2: tag cleanup suggestions, filter, select-and-merge control, open in Library
  await go(page, 'Tags');
  await expect(page.getByRole('button', { name: 'Merge' }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Swap' }).first()).toBeVisible();
  await page.getByLabel('Filter tags').fill('zzzz-none');
  await expect(page.getByText(/No tags match/)).toBeVisible();
  await page.getByLabel('Filter tags').fill('');
  await page.locator('input[aria-label^="Select "]').nth(0).check();
  await page.locator('input[aria-label^="Select "]').nth(1).check();
  await expect(page.getByLabel('Merge target')).toBeVisible();

  // I3, I4: export buttons download, back up now lists a backup with a confirmed restore
  await go(page, 'Import / Export');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Watching .csv' }).click();
  expect((await dl).suggestedFilename()).toMatch(/\.csv$/);
  await page.getByRole('button', { name: 'Back up now' }).click();
  await expect(page.getByRole('button', { name: 'Restore' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Restore' }).first().click();
  await expect(page.getByRole('dialog', { name: 'Restore this backup?' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();

  // A1: AniList tabs (matching and account import need the network: not run)
  await go(page, 'AniList');
  await page.getByRole('tab', { name: 'Import from account' }).click();
  await expect(page.getByText('Import a public AniList account')).toBeVisible();
  await page.getByRole('tab', { name: 'Match review' }).click();
  await expect(page.getByRole('button', { name: 'Match my library' })).toBeVisible();

  // G1, G4: theme, accent, density, default library persist across a reload
  await go(page, 'Settings');
  await page.getByRole('button', { name: 'Accent Copper' }).click();
  await page.getByRole('button', { name: 'Compact', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Accent Copper' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: 'Compact', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await go(page, 'Library');
  await page.getByRole('button', { name: 'Card view' }).click();
  await page.reload();
  await expect(page.locator('.tile').first()).toBeVisible();

  // G2: field labels save as you type away; status and score labels have a save bar with Discard
  await go(page, 'Settings');
  const note = page.getByLabel('General notes');
  await note.fill('Parity notes');
  await note.blur();
  await page.reload();
  await go(page, 'Settings');
  await expect(page.getByLabel('General notes')).toHaveValue('Parity notes');
  await page.getByLabel('General notes').fill('');
  await page.getByLabel('General notes').blur();
  const status = page.getByLabel('reading planned label');
  const original = await status.inputValue();
  await status.fill('Parity status');
  await expect(page.getByRole('button', { name: 'Save label sets' })).toBeEnabled();
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(status).toHaveValue(original);

  // G3: backups, data folder, and the clear-cache confirmation
  await expect(page.getByRole('button', { name: 'Open data folder' })).toBeVisible();
  await page.getByRole('button', { name: 'Change folder…' }).click();
  await expect(page.getByRole('dialog', { name: 'Change the data folder' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  // clearing the AniList cache is offered but disabled while the cache is empty (its modal: not run)
  await expect(page.getByRole('button', { name: 'Clear AniList cache' })).toBeDisabled();
});

test('Layout and CSP: X3, X4', async () => {
  const { page } = await launch(s, { width: 1360, height: 900 });
  const external: string[] = [];
  const problems: string[] = [];
  const origin = new URL(page.url()).origin;
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || /Content Security Policy/i.test(m.text())) problems.push(m.text());
  });
  await importWorkbook(page, 'Watching_Tracker.xlsx');
  await importWorkbook(page, 'Reading_Tracker.xlsx');

  const sidebar = async (name: string) => {
    if ((page.viewportSize()?.width ?? 1000) < 900)
      await page.getByRole('button', { name: 'Open menu' }).click();
    await nav(page).getByRole('button', { name, exact: true }).click();
  };
  const overflow = () =>
    page.evaluate(() => {
      const de = document.documentElement;
      const wide = [...document.querySelectorAll('.page-pad, .page, .main, body')].some(
        (el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === 'visible',
      );
      return { page: de.scrollWidth - de.clientWidth, wide };
    });
  const bad: string[] = [];
  for (const width of [375, 768, 1024, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    for (const t of ['Dark', 'Light']) {
      await page.evaluate((th) => {
        document.documentElement.dataset.theme = th.toLowerCase();
      }, t);
      for (const route of [
        'Dashboard',
        'Library',
        'Categories',
        'Tags',
        'Import / Export',
        'AniList',
        'Settings',
      ]) {
        await sidebar(route);
        await page.waitForTimeout(250);
        const o = await overflow();
        if (o.page > 0 || o.wide)
          bad.push(`${width}px ${t} ${route}: page ${o.page}px wide=${o.wide}`);
      }
    }
  }
  expect(bad, bad.join('\n')).toEqual([]);

  // X4: every request stayed on the app's own origin (fonts and textures are bundled or inline)
  expect(external, external.join('\n')).toEqual([]);
  expect(problems.filter((p) => /Content Security Policy|Refused to/i.test(p))).toEqual([]);
  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("font-src 'self' data:");
});

test('Import wizard details I2: mapping, merge policy, warnings, Undo', async () => {
  const { page } = await launch(s);
  await go(page, 'Import / Export');
  await page.setInputFiles('input[type=file]', `${FIXTURES}/Watching_Tracker.xlsx`);
  await expect(page.getByLabel(/^Map /).first()).toBeVisible(); // column mapping
  await expect(page.getByLabel(/^Include /).first()).toBeVisible(); // per-sheet include
  await page.getByRole('button', { name: 'Next: warnings' }).click();
  await expect(page.getByLabel('When a title already exists')).toBeVisible(); // merge policy
  await page.getByRole('button', { name: 'Next: import' }).click();
  await page.getByRole('button', { name: /^Import \d+ titles$/ }).click();
  await expect(page.getByText('Import complete')).toBeVisible();
  await page.getByRole('button', { name: /Undo import/ }).click();
  await go(page, 'Library');
  await expect(page.getByText('Your library is empty')).toBeVisible();
});
