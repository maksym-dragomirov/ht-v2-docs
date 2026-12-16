import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, gotoAs } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-7032] Santa sees the default k, the rule and the starred examples', async ({ page }) => {
  await gotoAs(page, 'santa', '#/report/privacy');
  await expect(page.getByTestId('page-report-privacy')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'How small counts are hidden' })).toBeVisible();
  await expect(page.getByTestId('privacy-k')).toHaveText('Minimum group size: 5');
  await expect(page.getByTestId('privacy-source')).toHaveText('Not set by the Elf Works Council yet: 5 applies until it is set.');
  await expect(page.getByTestId('privacy-rule')).toContainText('shown as *');
  await expect(page.getByTestId('privacy-no-totals')).toBeVisible();
  await expect(page.getByTestId('privacy-not-hidden')).toBeVisible();
  await expect(page.getByTestId('privacy-examples').getByRole('listitem')).toHaveCount(4);
  const expected = [['0', '0 → 0', 'false'], ['1', '1 → *', 'true'], ['4', '4 → *', 'true'], ['5', '5 → 5', 'false']];
  for (const [actual, text, suppressed] of expected) {
    const item = page.getByTestId(`privacy-example-${actual}`);
    await expect(item).toHaveText(text);
    await expect(item).toHaveAttribute('data-suppressed', suppressed);
  }
  await expect(page.getByTestId('link-report-back')).toHaveAttribute('href', '#/report');
});

test('[AC-7034] non-Santa roles get no privacy page and make no report request', async ({ page }) => {
  const reportRequests = [];
  page.on('request', req => { if (req.url().includes('/api/report/')) reportRequests.push(req.url()); });
  for (const role of ['board-changer', 'hall-responsible', 'anyone']) {
    await gotoAs(page, role, '#/report/privacy', { hall: 1 });
    await expect(page.getByTestId('page-report-privacy')).toHaveCount(0);
  }
  expect(reportRequests).toEqual([]);
});

test('[AC-7034] halls-admin and station-responsible with hall 1 get no privacy page and make no report request', async ({ page }) => {
  const reportRequests = [];
  page.on('request', req => { if (req.url().includes('/api/report/')) reportRequests.push(req.url()); });
  for (const role of ['halls-admin', 'station-responsible']) {
    await gotoAs(page, role, '#/report/privacy', { hall: 1 });
    await expect(page.getByTestId('page-report-privacy')).toHaveCount(0);
  }
  expect(reportRequests).toEqual([]);
});
