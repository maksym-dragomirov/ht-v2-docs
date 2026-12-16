import { test, expect } from '@playwright/test';
import { gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const QUEUE = '#/cards-queue';
const NOTE = `This list shows what is open right now, for whoever looks. It does not record who has read it.`;
const rows = page => page.locator('[data-testid^=notice-row-]');
const CELLS = [
  ['notice-code-3', 'R-3'],
  ['notice-where-3', 'Electronics › Board repair'],
  ['notice-board-3', 'EL-04 · Radio module'],
  ['notice-reason-3', 'New radio module RM-2: different antenna and test point.'],
  ['notice-filed-3', 'Filed 2026-12-13'],
  ['notice-cards-3', '3 cards stopped'],
  ['notice-cards-2', '1 card stopped'],
  ['notice-responsible-3', 'Responsible: repair technician'],
];

test('[AC-4031] santa sees four rows above the queue update, newest first', async ({ page }) => {
  await gotoAs(page, 'santa', QUEUE);
  const notice = page.getByTestId('notice-panel');
  await expect(notice).toBeVisible();
  await expect(page.getByTestId('notice-count')).toHaveText('4');
  await expect(rows(page)).toHaveCount(4);
  const order = await rows(page).evaluateAll(els => els.map(e => e.getAttribute('data-testid')));
  expect(order).toEqual(['notice-row-3', 'notice-row-2', 'notice-row-5', 'notice-row-1']);
  const noticeBox = await notice.boundingBox();
  const updateBox = await page.getByTestId('queue-update-count').boundingBox();
  expect(noticeBox.y + noticeBox.height).toBeLessThanOrEqual(updateBox.y);
  await expect(page.getByTestId('queue-update-count')).toHaveText('5');
});

test('[AC-4031] R-3 cells and station link read exactly as specified', async ({ page }) => {
  await gotoAs(page, 'santa', QUEUE);
  for (const [id, text] of CELLS) await expect(page.getByTestId(id)).toHaveText(text);
  await expect(page.getByTestId('notice-station-3')).toHaveText(`Open the station's cards`);
  await expect(page.getByTestId('notice-station-3')).toHaveAttribute('href', '#/stations/8/cards');
});

test('[AC-4032] hall responsible of Woodcraft sees the empty notice', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', QUEUE, { hall: 2 });
  await expect(page.getByTestId('notice-count')).toHaveText('0');
  await expect(page.getByTestId('notice-empty')).toHaveText('No request is waiting at a station.');
  await expect(rows(page)).toHaveCount(0);
});

test('[AC-4032] hall responsible of Electronics sees four rows', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', QUEUE, { hall: 1 });
  await expect(page.getByTestId('notice-count')).toHaveText('4');
  await expect(rows(page)).toHaveCount(4);
});

test('[AC-4033] the notice has no controls, no read wording, and survives reload', async ({ page }) => {
  await gotoAs(page, 'santa', QUEUE);
  const notice = page.getByTestId('notice-panel');
  await expect(notice.locator('button, input, select, textarea, [role=button]')).toHaveCount(0);
  await expect(notice).not.toContainText(/since you last|unread/i);
  const chrome = await notice.locator('h2, [data-testid=notice-note], [data-testid=notice-count]').allTextContents();
  for (const text of chrome) expect(text).not.toMatch(/\bnew\b/i);
  await expect(notice.getByTestId('notice-note')).toHaveText(NOTE);
  await page.reload();
  await expect(rows(page)).toHaveCount(4);
  await expect(rows(page).first()).toHaveAttribute('data-testid', 'notice-row-3');
});

test('[AC-4031] the notice fits a 375 px phone with the seeded reasons', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await gotoAs(page, 'santa', QUEUE);
  await expect(rows(page)).toHaveCount(4);
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
  const reason = await page.getByTestId('notice-reason-3').boundingBox();
  expect(reason.x + reason.width).toBeLessThanOrEqual(375);
});

test('[AC-4033] notice chrome, without reason text, has no read or new wording', async ({ page }) => {
  await gotoAs(page, 'santa', QUEUE);
  const chrome = await page.getByTestId('notice-panel').evaluate(panel => {
    const copy = panel.cloneNode(true);
    copy.querySelectorAll('[data-testid^="notice-reason-"]').forEach(el => el.remove());
    return copy.textContent;
  });
  expect(chrome).toContain('Requests waiting at stations');
  expect(chrome).toContain('This list shows what is open right now');
  expect(chrome).not.toMatch(/\bnew\b|unread|since you last/i);
});
