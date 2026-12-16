import { test, expect } from '@playwright/test';
import { resetDb, gotoAs } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-4011] santa sees five update rows, one replace row and no overflow at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await gotoAs(page, 'santa', '#/cards-queue');
  await expect(page.getByTestId('queue-update-count')).toHaveText('5');
  await expect(page.getByTestId('queue-replace-count')).toHaveText('1');
  await expect(page.getByRole('heading', { name: /update the digital card/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: /print the paper card and hang it/i })).toBeVisible();
  const card = page.getByTestId('queue-card-K-021');
  await expect(card).toHaveText('K-021 · Fit the terminal');
  await expect(card).toHaveAttribute('href', '#/cards/K-021');
  await expect(page.getByTestId('queue-board-K-021')).toHaveText('EL-02');
  await expect(page.getByTestId('queue-where-K-021')).toHaveText('Electronics › Soldering');
  await expect(page.getByTestId('queue-responsible-K-021')).toHaveText('setup technician');
  await expect(page.getByTestId('queue-revision-K-015')).toHaveText('2');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('[AC-4012] hall 2 shows both empty texts and no tables', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', '#/cards-queue', { hall: 2 });
  await expect(page.getByTestId('queue-update-empty')).toHaveText('Every digital card matches its board.');
  await expect(page.getByTestId('queue-replace-empty')).toHaveText('No paper card is waiting to be replaced.');
  await expect(page.getByTestId('queue-update-table')).toHaveCount(0);
  await expect(page.getByTestId('queue-replace-table')).toHaveCount(0);
});

test('[AC-4012] a vacant station shows not assigned', async ({ page, request }) => {
  const res = await request.get('/api/queues/cards', { headers: { 'x-role': 'santa' } });
  const stub = await res.json();
  stub.update.rows.find(r => r.code === 'K-021').responsible = null;
  await page.route('**/api/queues/cards', route => route.fulfill({ json: stub }));
  await gotoAs(page, 'santa', '#/cards-queue');
  await expect(page.getByTestId('queue-responsible-K-021')).toHaveText('not assigned');
});

for (const role of ['santa', 'halls-admin']) {
  test(`[AC-4021] ${role} sees Cards (6) in the nav`, async ({ page }) => {
    await gotoAs(page, role, '#/cards-queue');
    await expect(page.getByTestId('nav-cards-queue')).toHaveText('Cards (6)');
  });
}

test('[AC-4022] hall 2 responsible sees Cards with no count', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', '#/cards-queue', { hall: 2 });
  await expect(page.getByTestId('nav-cards-queue')).toHaveText('Cards');
});

const QUEUE_ROWS = [
  ['K-021', 'Fit the terminal', 'EL-02', 'Electronics › Soldering', 'setup technician', 1],
  ['K-116', 'Flash the controller', 'EL-01', 'Electronics › Flashing', 'setup technician', 1],
  ['K-137', 'Replace the radio module', 'EL-04', 'Electronics › Board repair', 'repair technician', 1],
  ['K-138', 'Re-solder the antenna', 'EL-04', 'Electronics › Board repair', 'repair technician', 1],
  ['K-139', 'Link test', 'EL-04', 'Electronics › Board repair', 'repair technician', 1],
  ['K-015', 'Inspect the joints', 'EL-01', 'Electronics › Soldering', 'setup technician', 2]
];

for (const [code, title, board, where, responsible, revision] of QUEUE_ROWS) {
  test(`[AC-4011] ${code} row shows link, board, where, responsible and revision`, async ({ page }) => {
    await gotoAs(page, 'santa', '#/cards-queue');
    await expect(page.getByTestId(`queue-row-${code}`)).toBeVisible();
    const card = page.getByTestId(`queue-card-${code}`);
    await expect(card).toHaveText(`${code} · ${title}`);
    await expect(card).toHaveAttribute('href', `#/cards/${code}`);
    await expect(page.getByTestId(`queue-board-${code}`)).toHaveText(board);
    await expect(page.getByTestId(`queue-where-${code}`)).toHaveText(where);
    await expect(page.getByTestId(`queue-responsible-${code}`)).toHaveText(responsible);
    await expect(page.getByTestId(`queue-revision-${code}`)).toHaveText(String(revision));
  });
}

test('[AC-4022] nav stays Cards after the zero count response is applied', async ({ page }) => {
  const counted = page.waitForResponse(r => new URL(r.url()).pathname === '/api/queues/cards-count');
  const [response] = await Promise.all([
    counted,
    gotoAs(page, 'hall-responsible', '#/cards-queue', { hall: 2 })
  ]);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ count: 0 });
  expect(await response.finished()).toBeNull();
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await expect(page.getByTestId('nav-cards-queue')).toHaveText('Cards');
});
