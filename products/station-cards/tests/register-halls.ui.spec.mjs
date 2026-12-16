import { test, expect } from '@playwright/test';
import { gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-1011] six hall tiles show their station counts and the legend', async ({ page }) => {
  await gotoAs(page, 'santa', '#/halls');
  await expect(page.locator('[data-testid^="hall-tile-"]')).toHaveCount(6);
  await expect(page.getByTestId('hall-tile-1').getByTestId('stations-count')).toHaveText('9 stations');
  await expect(page.getByTestId('hall-tile-2').getByTestId('stations-count')).toHaveText('3 stations');
  await expect(page.getByTestId('legend')).toHaveText('A red bell on a hall: open board change requests · A yellow bell: open questions in the station guides');
});

test('[AC-1011] halls page has no horizontal overflow at 375 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await gotoAs(page, 'santa', '#/halls');
  await expect(page.getByTestId('hall-tile-1')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('[AC-1012] Electronics tile shows red and yellow bells of 4 and Woodcraft shows none', async ({ page }) => {
  await gotoAs(page, 'santa', '#/halls');
  const electronics = page.getByTestId('hall-tile-1');
  await expect(electronics.getByTestId('bell-red')).toHaveText('🔔 4');
  await expect(electronics.getByTestId('bell-yellow')).toHaveText('🔔 4');
  const woodcraft = page.getByTestId('hall-tile-2');
  await expect(woodcraft.getByTestId('bell-red')).toHaveCount(0);
  await expect(woodcraft.getByTestId('bell-yellow')).toHaveCount(0);
});

test('[AC-1021] Soldering tile shows its counts, responsible role, bells and links', async ({ page }) => {
  await gotoAs(page, 'santa', '#/halls/1');
  const tile = page.getByTestId('station-tile-3');
  await expect(tile.getByTestId('workers-count')).toHaveText('3');
  await expect(tile.getByTestId('cards-count')).toHaveText('7');
  await expect(tile.getByTestId('station-responsible')).toHaveText('Responsible: setup technician');
  await expect(tile.getByTestId('open-notes-count')).toHaveText('1');
  await expect(tile.getByTestId('guide-sheets-count')).toHaveText('3');
  await expect(tile.getByTestId('open-questions-count')).toHaveText('1');
  await expect(tile.getByTestId('bell-red')).toHaveText('🔔 2');
  await expect(tile.getByTestId('bell-yellow')).toHaveText('🔔 1');
  const links = { 'link-station-cards': '#/stations/3/cards', 'link-station-notes': '#/stations/3/notes', 'link-station-guide': '#/stations/3/guide', 'link-station-page': '#/stations/3' };
  for (const [testid, href] of Object.entries(links)) await expect(tile.getByTestId(testid)).toHaveAttribute('href', href);
});

test('[AC-1022] Lathe shows a vacant responsible and Component fitting shows no notes link or bell', async ({ page }) => {
  await gotoAs(page, 'santa', '#/halls/2');
  const lathe = page.getByTestId('station-tile-11').getByTestId('station-responsible');
  await expect(lathe).toHaveText('No responsible assigned');
  await expect(lathe).toHaveClass(/vacant/);
  await expect(lathe).toHaveCSS('color', 'rgb(138, 90, 0)');
  await gotoAs(page, 'santa', '#/halls/1');
  const fitting = page.getByTestId('station-tile-2');
  await expect(fitting.getByTestId('link-station-notes')).toHaveCount(0);
  await expect(fitting.getByTestId('link-station-guide')).toHaveText('Station guide: 2 sheets');
  await expect(fitting.getByTestId('open-questions-count')).toHaveCount(0);
  await expect(fitting.getByTestId('bell-red')).toHaveCount(0);
  await expect(fitting.getByTestId('bell-yellow')).toHaveCount(0);
});

test('[AC-1011] a hall with one station reads 1 station', async ({ page }) => {
  await page.route('**/api/halls', route => route.fulfill({ json: { halls: [{ id: 7, name: 'Test hall', icon: null, stations: 1, redBell: 0, yellowBell: 0 }] } }));
  await gotoAs(page, 'santa', '#/halls');
  await expect(page.getByTestId('hall-tile-7').getByTestId('stations-count')).toHaveText('1 station');
});

test('[AC-1011] each hall tile shows its own hall name', async ({ page }) => {
  await gotoAs(page, 'santa', '#/halls');
  const names = ['Electronics', 'Woodcraft', 'Textiles', 'Books & Games', 'Assembly & Wrapping', 'Repair & Refurbish'];
  for (const [i, name] of names.entries()) {
    await expect(page.getByTestId(`hall-tile-${i + 1}`).getByRole('heading', { level: 2 })).toHaveText(name);
  }
});
