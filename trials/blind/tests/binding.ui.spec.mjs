import { test, expect } from '@playwright/test';

test('[AC-21] shows the 12-page quote with binding switched on and off', async ({ page }) => {
  await page.goto('/binding');
  const pages = page.getByLabel('Pages');
  const binding = page.getByLabel('Binding');
  const quote = page.getByRole('button', { name: 'Get quote' });
  const output = page.getByRole('status');
  await pages.fill('12');
  await expect(binding).not.toBeChecked();
  await quote.click();
  await expect(output).toHaveText('$1.20');
  await binding.check();
  await expect(output).toBeEmpty();
  await quote.click();
  await expect(output).toHaveText('$3.20');
  await binding.uncheck();
  await quote.click();
  await expect(output).toHaveText('$1.20');
});
