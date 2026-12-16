import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, gotoAs } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-2111] K-015 history shows its three labelled rows', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-015/history');
  await expect(page.getByTestId('history-heading')).toHaveText('Change history of K-015');
  await expect(page.getByTestId('history-when-0')).toHaveText('2026-12-12 10:05');
  await expect(page.getByTestId('history-event-0')).toHaveText('New revision, paper waiting to be replaced');
  await expect(page.getByTestId('history-revision-0')).toHaveText('2');
  await expect(page.getByTestId('history-request-0')).toHaveText('R-1');
  await expect(page.getByTestId('history-event-1')).toHaveText('Board changed, STOP card hangs');
  await expect(page.getByTestId('history-revision-1')).toHaveText('1');
  await expect(page.getByTestId('history-request-1')).toHaveText('R-1');
  await expect(page.getByTestId('history-event-2')).toHaveText('Current (paper in place)');
  await expect(page.getByTestId('history-revision-2')).toHaveText('1');
  await expect(page.getByTestId('history-request-2')).toHaveText('—');
});

test('[AC-2111] K-014 history has four rows and links revision 1', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-014/history');
  await expect(page.getByTestId(/^history-row-\d+$/)).toHaveCount(4);
  await expect(page.getByTestId('history-event-0')).toHaveText('Current (paper in place)');
  await expect(page.getByTestId('history-revision-link-3')).toHaveAttribute('href', '#/cards/K-014/revisions/1');
});
