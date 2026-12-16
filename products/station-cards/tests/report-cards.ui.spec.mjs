import { test, expect } from '@playwright/test';
import { freezeClock, gotoAs, resetDb, ROLES } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-7041] [AC-7011] [AC-7012] [AC-7013] picks a hall and shows its figures only', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await gotoAs(page, 'santa', '#/report');
  const get = id => page.getByTestId(id);
  const selector = get('report-hall-select');
  await expect(get('nav-report')).toHaveText('Report');
  await expect(get('report-choose-hall')).toHaveText('Choose a hall to see its report. The report shows one hall at a time.');
  await expect(selector.locator('option').first()).toHaveText('Choose a hall');
  await expect(selector.getByText(/all halls/i)).toHaveCount(0);
  await expect(get('report-hall-name')).toHaveCount(0);
  await expect(get('report-tabs')).toHaveCount(0);
  await expect(get('report-notes-table')).toHaveCount(0);

  await selector.selectOption({ label: 'Woodcraft' });
  await expect(page).toHaveURL(/#\/report\/2$/);
  await expect(get('report-hall-name')).toHaveText('Woodcraft');
  await expect(get('link-report-cards')).toHaveAttribute('href', '#/report/2');
  await expect(get('link-report-guide')).toHaveAttribute('href', '#/report/2/guide');
  await expect(get('stat-stations-with-role')).toHaveText('2 of 3');
  await expect(get('stat-open-requests-no-role')).toHaveText('0');
  await expect(get('stat-days')).toHaveText('2.1 (1 request)');
  await expect(get('report-days-note')).toHaveText('No target is set for this figure yet. Only closed requests count.');
  for (const month of ['2026-10', '2026-11']) {
    await expect(get(`notes-count-${month}`)).toHaveText('*');
    await expect(get(`notes-count-${month}`)).toHaveAttribute('data-suppressed', 'true');
  }
  await expect(get('notes-count-2026-12')).toHaveText('0');
  await expect(get('report-suppression-note')).toContainText('Fewer than 5 events');
  await expect(get('page-report').locator('.chip, .bell')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await selector.selectOption({ label: 'Electronics' });
  await expect(page).toHaveURL(/#\/report\/1$/);
  await expect(get('report-hall-name')).toHaveCount(1);
  await expect(get('report-hall-name')).toHaveText('Electronics');
  await expect(get('stat-stations-with-role')).toHaveText('9 of 9');
  await expect(get('stat-open-requests-no-role')).toHaveText('0');
  await expect(get('stat-days')).toHaveText('—');
  await expect(get('notes-count-2026-10')).toHaveText('0');
  await expect(get('notes-count-2026-11')).toHaveText('*');
  await expect(get('notes-count-2026-12')).toHaveText('*');
});

test('[AC-7041] an unknown hall leaves the chooser available', async ({ page }) => {
  await gotoAs(page, 'santa', '#/report/99');
  await expect(page.getByTestId('report-error')).toHaveText('Hall not found');
  await expect(page.getByTestId('report-hall-select')).toBeVisible();
  await expect(page.getByTestId('report-hall-name')).toHaveCount(0);
});

test('[AC-7042] non-Santa roles see no report and make no report request', async ({ page }) => {
  const reportRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/report/')) reportRequests.push(request.url());
  });
  for (const role of ROLES.filter(role => role !== 'santa')) {
    await gotoAs(page, role, '#/report/1', { hall: 1 });
    await expect(page.getByTestId('page-report')).toHaveCount(0);
    await expect(page.getByTestId('nav-report')).toHaveCount(0);
  }
  expect(reportRequests).toEqual([]);
});
