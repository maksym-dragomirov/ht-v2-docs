import { expect, test } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb } from './helpers.mjs';

const EN_5_ANSWER = 'Put it in the red «Retry» tray on the right. Do not flash it a second time yourself.';
const FOOTER_5 = 'Checked by: setup technician, 2026-12-12. Printed 2026-12-15 10:00.';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

async function stubPrint(page) {
  await page.addInitScript(() => {
    window.__prints = 0;
    window.print = () => { window.__prints++; };
  });
}

test('[AC-6091] the sheet preview is labelled and printing shows the banner once', async ({ page, request }) => {
  await stubPrint(page);
  await gotoAs(page, 'santa', '#/stations/4/guide/print?question=5');
  await expect(page.getByTestId('print-title')).toHaveText('Print: Flashing');
  await expect(page.getByTestId('sheet-heading-5')).toHaveText('Flashing · When something is wrong');
  await expect(page.getByTestId('sheet-label-5-pl')).toHaveText('(Polish, machine translation)');
  await expect(page.getByTestId('sheet-label-5-uk')).toHaveText('(Ukrainian, machine translation)');
  await expect(page.getByTestId('sheet-footer-5')).toHaveText(FOOTER_5);
  const print = page.getByTestId('print-now');
  await expect(print).toHaveText('Print the sheet and contents');
  await print.click();
  await expect(page.getByTestId('banner-printed')).toContainText('The sheet and the new contents page are printed.');
  await expect(page.getByTestId('contents-item-1')).toBeVisible();
  await expect(page.getByTestId('contents-item-5')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__prints)).toBe(1);
  const q = await request.get('/api/stations/4/guide/questions/5', { headers: asRole('santa') });
  expect((await q.json()).question).toMatchObject({ state: 'printed', printedAt: '2026-12-15' });
});

test('[AC-6092] the corrected Polish block is labelled corrected and Ukrainian stays machine', async ({ page, request }) => {
  const fix = await request.post('/api/stations/4/guide/questions/5/answer', {
    headers: asRole('santa'),
    data: { answer: EN_5_ANSWER, readBack: true, translations: { pl: { answer: 'Połóż ją na tacy Retry.' } } },
  });
  expect(fix.ok()).toBeTruthy();
  await gotoAs(page, 'santa', '#/stations/4/guide/print?question=5');
  await expect(page.getByTestId('sheet-label-5-pl')).toHaveText('(Polish, corrected translation)');
  await expect(page.getByTestId('sheet-block-5-pl')).toContainText('Połóż ją na tacy Retry.');
  await expect(page.getByTestId('sheet-label-5-uk')).toHaveText('(Ukrainian, machine translation)');
});

test('[AC-6092] Board intake French block is the English copy labelled machine translation', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/1/guide/print?question=9');
  await expect(page.getByTestId('sheet-label-9-fr')).toHaveText('(French, machine translation)');
  await expect(page.getByTestId('sheet-block-9-fr')).toContainText('What if a batch has boards of a different revision from the card?');
  await expect(page.getByTestId('print-area')).not.toContainText('Translation to come.');
});

test('[AC-6093] the whole binder shows contents and five sheets and the button reads Print the whole binder', async ({ page }) => {
  await stubPrint(page);
  await gotoAs(page, 'santa', '#/stations/4/guide/print');
  const print = page.getByTestId('print-now');
  await expect(print).toHaveText('Print the whole binder');
  await print.click();
  await expect(page.getByTestId('banner-printed')).toContainText('The whole binder is printed: the contents and every sheet.');
  await expect(page.locator('.print-page')).toHaveCount(6);
  await expect(page.getByTestId('contents-footer')).toHaveText('Contents printed 2026-12-15 10:00. Replace the earlier contents page.');
  await expect(page.getByTestId('contents-topic-2')).toContainText('When something is wrong');
  for (const id of [1, 2, 3, 4, 5]) await expect(page.getByTestId(`sheet-heading-${id}`)).toBeVisible();
  await expect(page.getByTestId('contents-item-6')).toHaveCount(0);
  await expect(page.getByTestId('sheet-question-6')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__prints)).toBe(1);
});

test('[AC-6094] Lathe with nothing to print shows the reason and a disabled print button', async ({ page }) => {
  await stubPrint(page);
  await gotoAs(page, 'santa', '#/stations/11/guide/print');
  const empty = page.getByTestId('print-empty');
  await expect(empty).toHaveText('Nothing to print: no question is closed or printed.');
  await expect(empty).toHaveAttribute('role', 'status');
  await expect(page.getByTestId('print-now')).toBeDisabled();
  await expect(page.getByTestId('print-area')).toHaveCount(0);
});

test('[AC-6094] an open question cannot be printed from the page and nothing changes', async ({ page, request }) => {
  await stubPrint(page);
  await gotoAs(page, 'santa', '#/stations/4/guide/print?question=6');
  await expect(page.getByTestId('print-empty')).toHaveText('Only a closed or printed question can be printed.');
  await expect(page.getByTestId('print-now')).toBeDisabled();
  expect(await page.evaluate(() => window.__prints)).toBe(0);
  const q = await request.get('/api/stations/4/guide/questions/6', { headers: asRole('santa') });
  expect((await q.json()).question).toMatchObject({ state: 'open', printedAt: null });
});
