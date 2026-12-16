import { test, expect } from '@playwright/test';
import { asRole, resetDb, freezeClock, gotoAs } from './helpers.mjs';

const file = (request, data) => request.post('/api/requests', { headers: asRole('board-changer'), data });
const HISTORY = '2026-12-15 10:00 · Revision 1 · Board changed, STOP card hangs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-3021] the R-6 page lists its three stopped cards and their history', async ({ page, request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  await file(request, { hallId: 1, stationId: 7, boardId: 5, reason: 'Sensor board rev C, new connector', stopCardTicked: true });
  await gotoAs(page, 'board-changer', '#/requests/6');
  await expect(page.getByTestId('request-title')).toHaveText('Request R-6');
  const table = page.getByTestId('detail-cards');
  await expect(table.getByTestId(/^detail-card-/)).toHaveCount(3);
  await expect(table.getByTestId('status-needs-update')).toHaveCount(3);
  for (const code of ['K-131', 'K-132', 'K-133']) {
    await expect(page.getByTestId(`detail-history-${code}`).getByRole('listitem')).toHaveText(HISTORY);
  }
  await expect(page.getByTestId('detail-card-K-129')).toHaveCount(0);
  await expect(page.getByTestId('detail-card-K-130')).toHaveCount(0);
});

test('[AC-3071] the overlap shows on both detail pages and in the list', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests/new');
  await page.getByTestId('field-hall').selectOption('1');
  await page.getByTestId('field-station').selectOption('3');
  await page.getByTestId('field-board').selectOption('1');
  await page.getByTestId('field-reason').fill('Controller rev B');
  await page.getByTestId('field-stop').check();
  await page.getByTestId('file-request').click();

  await expect(page).toHaveURL(/#\/requests\?filed=6$/);
  await expect(page.getByTestId('request-filed')).toHaveText('Request R-6 filed: 2 cards stopped at Electronics › Soldering.');
  await expect(page.getByTestId('request-overlap-note')).toContainText('Also open under R-1');
  await page.getByTestId('request-link-1').click();
  await expect(page.getByTestId('request-step-2-1')).toContainText('Updated 0/2');
  await expect(page.getByTestId('request-step-3-1')).toContainText('Paper replaced 0/2');
  await expect(page.getByTestId('detail-also-under')).toContainText('Also open under R-6');
  await page.getByTestId('breadcrumb').getByRole('link', { name: 'Board change requests' }).click();
  await page.getByTestId('request-link-6').click();
  await expect(page.getByTestId('detail-card-K-014').getByTestId('status-needs-update')).toBeVisible();
  await expect(page.getByTestId('detail-card-K-015').getByTestId('status-needs-update')).toBeVisible();
  await expect(page.getByTestId('detail-also-under')).toContainText('Also open under R-1');
});

test('[AC-3072] a request for a closed spot reopens it in the list', async ({ page, request }) => {
  await file(request, { hallId: 2, stationId: 10, boardId: 7, reason: 'Cutting guide check', stopCardTicked: true });
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('request-reopened-4')).toHaveText('Flagged again by R-6');
  await expect(page.getByTestId('request-state-4')).toHaveText('Open');
});
