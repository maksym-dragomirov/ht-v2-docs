import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, gotoAs } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-2011] station 3 list shows three boards, seven cards and two bells', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/3/cards');
  await expect(page.getByTestId('cards-heading')).toHaveText('Soldering · Cards');
  await expect(page.getByTestId('cards-count')).toHaveText('7');
  const list = page.getByTestId('card-list');
  await expect(list.locator('[data-testid^="board-group-"]')).toHaveCount(3);
  await expect(list.locator('[data-testid^="card-row-"]')).toHaveCount(7);
  await expect(page.locator('[data-testid^="card-bell-"]')).toHaveCount(2);
  await expect(page.getByTestId('card-bell-K-015')).toHaveAttribute('aria-label', 'Replace the paper card');
  await expect(page.getByTestId('card-bell-K-021')).toHaveAttribute('aria-label', 'Needs update');
  await expect(page.getByTestId('card-row-K-014').locator('[data-testid^="card-bell-"]')).toHaveCount(0);
});

test('[AC-2012] the first card opens and a row click changes the hash', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/3/cards');
  await expect(page.getByTestId('card-title')).toHaveText('Solder the connector');
  await expect(page.getByTestId('card-row-K-014')).toHaveAttribute('aria-current', 'true');
  await page.getByTestId('card-row-K-021').click();
  await expect(page).toHaveURL(new RegExp('#/cards/K-021$'));
  await expect(page.getByTestId('card-title')).toHaveText('Fit the terminal');
});

test('[AC-2012] a card of another station shows Not found', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/3/cards?card=K-100');
  await expect(page.getByTestId('card-not-found')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible();
  await expect(page.getByTestId('card-title')).toHaveCount(0);
});

test('[AC-2021] Polish shows stored text, then an unoffered language falls back to English', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-014');
  await expect(page.locator('[data-testid^="language-tab-"]')).toHaveCount(3);
  await page.getByTestId('language-tab-pl').click();
  await expect(page.getByTestId('language-tab-pl')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('card-title')).toHaveText('Lutowanie złącza');
  await expect(page.getByTestId('card-step-1')).toHaveText('Sprawdź oznaczenie płytki: rev D ma dwie kropki');
  await expect(page.getByTestId('card-meta')).toHaveText('K-014 · EL-01 Controller · Revision 2');
  await expect(page.getByTestId('status-current')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/cards/K-014?language=fr'; });
  await expect(page.getByTestId('language-tab-en')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('card-title')).toHaveText('Solder the connector');
});

test('[AC-2021] the card page fits 375 px without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await gotoAs(page, 'santa', '#/cards/K-014');
  await expect(page.getByTestId('card-title')).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
});

test('[AC-2022] Board intake in French shows the machine copy; Polish shows none', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-100?language=en');
  await expect(page.getByTestId('language-tab-en')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('machine-translation-label')).toHaveCount(0);
  const english = await page.getByTestId('card-steps').locator('li').allTextContents();
  await page.evaluate(() => { location.hash = '#/cards/K-100?language=fr'; });
  await expect(page.locator('[data-testid^="language-tab-"]')).toHaveCount(4);
  await expect(page.getByTestId('language-tab-fr')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('machine-translation-label')).toHaveText('Machine translation of the English. Not checked by a person.');
  await expect(page.getByTestId('card-steps').locator('li')).toHaveText(english);
  await page.evaluate(() => { location.hash = '#/cards/K-100?language=pl'; });
  await expect(page.getByTestId('language-tab-pl')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('machine-translation-label')).toHaveCount(0);
});
