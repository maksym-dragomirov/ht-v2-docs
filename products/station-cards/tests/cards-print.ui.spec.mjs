import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, gotoAs } from './helpers.mjs';

const SPY = () => { window.__prints = 0; window.print = () => { window.__prints += 1; }; };
const NEEDS = 'Printing is not available: first update the card for the new board.';
const NO_TEXT = 'Printing is not available: this language has no stored translation of the card.';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-2051] print sheet holds only the Polish card and prints once', async ({ page }) => {
  await page.addInitScript(SPY);
  await gotoAs(page, 'santa', '#/cards/K-014?language=pl');
  await page.getByTestId('print-card').click();
  await expect(page.getByTestId('print-title')).toHaveText('Lutowanie złącza');
  await expect(page.getByTestId('print-line')).toHaveText('K-014 · EL-01 · Soldering · Revision 2');
  await expect(page.getByTestId('print-printed')).toHaveText('Printed 2026-12-15 10:00');
  await expect(page.getByTestId('print-takedown')).toContainText('Take the old card down and throw it away');
  await expect(page.locator('[data-testid^="print-step-"]')).toHaveCount(3);
  await expect(page.locator('.print-area')).toHaveCount(1);
  await expect(page.locator('.print-area > *')).toHaveCount(1);
  await expect(page.locator('.print-area img')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__prints)).toBe(1);
});

test('[AC-2052] print layout meets size and border limits in print media', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-014?language=pl');
  await page.getByTestId('print-card').click();
  await expect(page.getByTestId('print-sheet')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('print-sheet')).toBeVisible();
  await expect(page.getByTestId('card-title')).toHaveCount(1);
  await expect(page.getByTestId('card-title')).toBeHidden();
  const m = await page.evaluate(() => {
    const el = (id) => document.querySelector(`[data-testid="${id}"]`);
    const cs = (id) => getComputedStyle(el(id));
    return {
      width: el('print-sheet').getBoundingClientRect().width,
      titlePx: parseFloat(cs('print-title').fontSize),
      stepPx: [1, 2, 3].map((n) => parseFloat(cs(`print-step-${n}`).fontSize)),
      borderPx: parseFloat(cs('print-sheet').borderTopWidth),
      areas: document.querySelectorAll('.print-area').length,
    };
  });
  expect(m.width).toBeLessThanOrEqual(567);
  expect(m.titlePx).toBeGreaterThanOrEqual(29.3);
  for (const px of m.stepPx) expect(px).toBeGreaterThanOrEqual(21.3);
  expect(m.borderPx).toBeGreaterThanOrEqual(4);
  expect(m.areas).toBe(1);
});

test('[AC-2061] K-116 shows the needs-update reason and a disabled button', async ({ page }) => {
  await page.addInitScript(SPY);
  await gotoAs(page, 'santa', '#/cards/K-116');
  await expect(page.getByTestId('print-card')).toBeDisabled();
  await expect(page.getByTestId('print-blocked-reason')).toHaveText(NEEDS);
  await expect(page.getByTestId('print-blocked-reason')).toHaveAttribute('role', 'alert');
  await expect.poll(() => page.evaluate(() => window.__prints)).toBe(0);
});

test('[AC-2061] K-100 in French shows the no-translation reason and stays disabled', async ({ page }) => {
  await page.addInitScript(SPY);
  await gotoAs(page, 'santa', '#/cards/K-100?language=fr');
  await expect(page.getByTestId('print-card')).toBeDisabled();
  await expect(page.getByTestId('print-blocked-reason')).toHaveText(NO_TEXT);
  await expect.poll(() => page.evaluate(() => window.__prints)).toBe(0);
});

import { asRole } from './helpers.mjs';

test('[AC-2051] printing from the page leaves status, revision and history unchanged', async ({ page, request }) => {
  const state = async () => {
    const headers = asRole('santa');
    const card = await request.get('/api/cards/K-014', { headers });
    const history = await request.get('/api/cards/K-014/history', { headers });
    expect([card.status(), history.status()]).toEqual([200, 200]);
    const { status, revision } = await card.json();
    return { status, revision, history: (await history.json()).rows };
  };
  const before = await state();
  expect(before).toMatchObject({ status: 'current', revision: 2 });
  await page.addInitScript(SPY);
  await gotoAs(page, 'santa', '#/cards/K-014?language=pl');
  await page.getByTestId('print-card').click();
  await expect.poll(() => page.evaluate(() => window.__prints)).toBe(1);
  await expect(page.locator('.print-area > *')).toHaveCount(1);
  await expect(page.locator('.print-area > [data-testid="print-sheet"]')).toHaveCount(1);
  expect(await state()).toEqual(before);
});
