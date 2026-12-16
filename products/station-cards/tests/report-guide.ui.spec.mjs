import { test, expect } from '@playwright/test';
import { freezeClock, gotoAs, resetDb, ROLES } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-7021] [AC-7022] shows monthly asks, current binder counts and the reading limit', async ({ page }) => {
  await gotoAs(page, 'santa', '#/report/1');
  const get = id => page.getByTestId(id);
  await get('link-report-guide').click();
  await expect(page).toHaveURL(/#\/report\/1\/guide$/);
  await expect(get('report-hall-name')).toHaveText('Electronics');
  await expect(get('report-title')).toHaveText('Report by hall');
  await expect(get('guide-title')).toHaveText("Newcomers' questions to the hall's responsible");
  await expect(get('guide-explain')).toHaveText(
    '"New": the question was not in the binder and was written down. "Already there": the answer was in the binder and the responsible showed the sheet. Hall and month only.');
  await expect(get('guide-table').getByRole('columnheader')).toHaveText(['Month', 'New', 'Already there']);
  for (const [month, newAsks, alreadyThere] of [['2026-10', '14', '5'], ['2026-11', '7', '16'], ['2026-12', '*', '9']]) {
    const row = get(`guide-row-${month}`);
    await expect(row.getByRole('rowheader')).toHaveText(month);
    await expect(row.getByTestId(`guide-new-count-${month}`)).toHaveText(newAsks);
    await expect(row.getByTestId(`guide-already-count-${month}`)).toHaveText(alreadyThere);
  }
  await expect(get('guide-already-count-2026-10')).toHaveAttribute('data-suppressed', 'false');
  await expect(get('guide-new-count-2026-12')).toHaveAttribute('data-suppressed', 'true');
  await expect(get('guide-sheets-count')).toHaveText('17');
  await expect(get('guide-open-count')).toHaveText('4');
  await expect(get('guide-limit').locator('b')).toHaveText('Limit.');
  await expect(get('guide-limit')).toHaveText('Limit. Only questions put to the responsible are counted, not those put to a veteran directly. Fewer new questions is not yet success: newcomers may simply not dare to ask.');
  await expect(get('report-suppression-note')).toContainText('Fewer than 5 events');
  await expect(get('page-report-guide')).not.toContainText(/\btotal\b/i);
  await expect(get('link-report-cards')).toHaveAttribute('href', '#/report/1');
  await expect(get('link-report-guide')).toHaveAttribute('aria-current', 'page');
  await expect(get('report-hall-name')).toHaveCount(1);

  await get('report-hall-select').selectOption({ label: 'Textiles' });
  await expect(page).toHaveURL(/#\/report\/3\/guide$/);
  await expect(get('report-hall-name')).toHaveText('Textiles');
  await expect(get('report-hall-name')).toHaveCount(1);
  for (const month of ['2026-10', '2026-11', '2026-12']) {
    await expect(get(`guide-new-count-${month}`)).toHaveText('0');
    await expect(get(`guide-already-count-${month}`)).toHaveText('0');
  }
  await expect(get('guide-sheets-count')).toHaveText('0');
  await expect(get('guide-open-count')).toHaveText('0');
});

test('[AC-7023] an unknown hall leaves the chooser available', async ({ page }) => {
  await gotoAs(page, 'santa', '#/report/99/guide');
  await expect(page.getByTestId('report-error')).toHaveText('Hall not found');
  await expect(page.getByTestId('report-hall-select')).toBeVisible();
  await expect(page.getByTestId('guide-table')).toHaveCount(0);
});

test('[AC-7023] non-Santa roles see no guide report and make no report request', async ({ page }) => {
  const reportRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/report/')) reportRequests.push(request.url());
  });
  for (const role of ROLES.filter(role => role !== 'santa')) {
    await gotoAs(page, role, '#/report/1/guide', { hall: 1 });
    await expect(page.getByTestId('page-report-guide')).toHaveCount(0);
  }
  expect(reportRequests).toEqual([]);
});
