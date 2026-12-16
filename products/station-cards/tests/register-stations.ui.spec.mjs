import { test, expect } from '@playwright/test';
import { asRole, gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

async function stationTile(request, id) {
  const body = await (await request.get('/api/halls/1', { headers: asRole('santa') })).json();
  return body.stations.find(s => s.id === id);
}

test('[AC-1031] Lathe warns with no responsible; Soldering names its responsible', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/11');
  const role = page.getByTestId('station-responsible');
  await expect(role).toHaveText('No responsible assigned');
  await expect(role).toHaveClass(/vacant/);
  await expect(role).toHaveCSS('color', 'rgb(138, 90, 0)');
  await expect(page.getByTestId('page-station')).not.toContainText('Responsible:');
  await gotoAs(page, 'santa', '#/stations/3');
  await expect(page.getByTestId('station-responsible')).toHaveText('Responsible: setup technician');
  await expect(page.getByTestId('station-responsible')).not.toHaveClass(/vacant/);
});

test('[AC-1032] Soldering links to cards, guide and notes; Component fitting has no notes link', async ({ page, request }) => {
  const soldering = await stationTile(request, 3);
  expect(soldering).toBeDefined();
  await gotoAs(page, 'santa', '#/stations/3');
  await expect(page.getByTestId('link-station-cards')).toHaveAttribute('href', '#/stations/3/cards');
  await expect(page.getByTestId('link-station-guide')).toHaveAttribute('href', '#/stations/3/guide');
  await expect(page.getByTestId('link-station-notes')).toHaveAttribute('href', '#/stations/3/notes');
  await expect(page.getByTestId('link-station-notes')).toHaveText('Near-miss notes: 1');
  await expect(page.getByTestId('workers-count')).toHaveText('3');
  await expect(page.getByTestId('breadcrumb').locator('a[href="#/halls/1"]')).toHaveCount(1);
  await expect(page.getByTestId('bell-red')).toHaveCount(soldering.redBell > 0 ? 1 : 0);
  await expect(page.getByTestId('bell-yellow')).toHaveCount(soldering.yellowBell > 0 ? 1 : 0);
  await gotoAs(page, 'santa', '#/stations/2');
  await expect(page.getByTestId('link-station-cards')).toHaveAttribute('href', '#/stations/2/cards');
  await expect(page.getByTestId('link-station-notes')).toHaveCount(0);
});

test('[AC-1041] halls-admin ticks French, saves, then clears to English only', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/stations/3');
  await expect(page.getByTestId('field-language-en')).toBeChecked();
  await expect(page.getByTestId('field-language-en')).toBeDisabled();
  await expect(page.getByTestId('field-language-fr')).not.toBeChecked();
  await page.getByTestId('field-language-fr').check();
  await page.getByTestId('save-languages').click();
  await expect(page.getByTestId('banner')).toHaveText('Languages saved.');
  await expect(page.getByTestId('station-languages')).toHaveText('English, Français, Polski, Українська');
  for (const code of ['fr', 'pl', 'uk']) {
    await page.getByTestId(`field-language-${code}`).uncheck();
  }
  await page.getByTestId('save-languages').click();
  await expect(page.getByTestId('banner')).toHaveText('Languages saved.');
  await expect(page.getByTestId('station-languages')).toHaveText('English');
});

test('[AC-1041] hall-responsible sees the languages but no form', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', '#/stations/3', { hall: 1 });
  await expect(page.getByTestId('station-languages')).toHaveText('English, Polski, Українська');
  await expect(page.getByTestId('languages-form')).toHaveCount(0);
  await expect(page.getByTestId('save-languages')).toHaveCount(0);
  await expect(page.getByTestId('field-language-fr')).toHaveCount(0);
});

test('[AC-1042] Board intake shows only the worker count and the note', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/1');
  await expect(page.getByTestId('page-station')).toContainText('Workers: 4');
  await expect(page.getByTestId('workers-count')).toHaveText('4');
  await expect(page.getByTestId('workers-note')).toHaveText('Workers are only counted here: no names, and the languages are set for the station, not for each worker.');
});
