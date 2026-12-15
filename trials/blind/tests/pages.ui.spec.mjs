import { test, expect } from '@playwright/test';

test('[AC-11] 12 pages shows $1.20 from the server quote', async ({ page }) => {
  await page.goto('/pages');
  const pages = page.getByLabel('Pages');
  const submit = page.getByRole('button', { name: 'Get quote' });
  await pages.fill('12');
  const posted = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/api/pages'));
  await submit.click();
  expect((await posted).postDataJSON()).toEqual({ pages: 12 });
  await expect(page.getByRole('status')).toHaveText('$1.20');
});
