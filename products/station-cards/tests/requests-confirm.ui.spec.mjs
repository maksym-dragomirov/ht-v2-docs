import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, gotoAs } from './helpers.mjs';

const TICK = 'STOP card taken down at every position, the new card hangs';
const TICK_ERR = 'Tick that the STOP card is taken down at every position and the new card hangs.';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-3082] confirming without the tick shows the error and keeps the card waiting', async ({ page, request }) => {
  await freezeClock(request, '2026-12-16T09:00:00Z');
  await gotoAs(page, 'hall-responsible', '#/requests/1/confirm', { hall: 1 });
  await page.getByRole('button', { name: 'Confirm replacement' }).click();
  await expect(page.getByTestId('confirm-error-K-015')).toHaveText(TICK_ERR);
  await expect(page.getByTestId('confirm-row-K-015').getByTestId('status-needs-replacement')).toBeVisible();
  await expect(page.getByTestId('confirm-done-K-015')).toHaveCount(0);
});

test('[AC-3081] ticking and confirming K-015 closes R-1 on the confirm page', async ({ page, request }) => {
  await freezeClock(request, '2026-12-16T09:00:00Z');
  await gotoAs(page, 'hall-responsible', '#/requests/1/confirm', { hall: 1 });
  await page.getByLabel(TICK, { exact: true }).check();
  await page.getByRole('button', { name: 'Confirm replacement' }).click();
  await expect(page.getByTestId('confirm-ok')).toHaveText('K-015 confirmed: paper in place.');
  await expect(page.getByTestId('confirm-closed')).toHaveText('R-1 closed: all its cards are back in use.');
  await expect(page.getByTestId('confirm-done-K-015')).toHaveText('Paper in place.');
});

test('[AC-3091] a card that needs its update has no tick or confirm control', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', '#/requests/2/confirm', { hall: 1 });
  await expect(page.getByTestId('confirm-wait-K-021')).toHaveText('Update the digital card first: a STOP card still hangs.');
  await expect(page.getByTestId('confirm-tick-K-021')).toHaveCount(0);
  await expect(page.getByTestId('confirm-replacement-K-021')).toHaveCount(0);
});

test('[AC-3062] the requests list shows R-1 closed at 6.0 days and the count at 3', async ({ page, request }) => {
  await freezeClock(request, '2026-12-16T09:00:00Z');
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByText('Requests (4)', { exact: true })).toBeVisible();
  await gotoAs(page, 'hall-responsible', '#/requests/1/confirm', { hall: 1 });
  await page.getByLabel(TICK, { exact: true }).check();
  await page.getByRole('button', { name: 'Confirm replacement' }).click();
  await expect(page.getByTestId('confirm-closed')).toBeVisible();
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('request-state-1')).toHaveText('Closed');
  await expect(page.getByText('6.0 days from request to paper replaced')).toBeVisible();
  await expect(page.getByTestId('request-step-2-1')).toHaveText('2. Updated 2/2');
  await expect(page.getByTestId('request-step-3-1')).toHaveText('3. Paper replaced 2/2');
  await expect(page.getByText('Requests (3)', { exact: true })).toBeVisible();
});
