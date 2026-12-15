import { test, expect } from '@playwright/test';

async function check(page, size, message) {
  await page.getByLabel('Group size').fill(size);
  await page.getByRole('button', { name: 'Check seats' }).click();
  await expect(page.getByRole('status')).toHaveText(message);
}
test('[AC-01] whole group fits', async ({ page }) => {
  await page.goto('/');
  await check(page, '4', 'Your group fits.');
});
test('[AC-02] recover from a large group', async ({ page }) => {
  await page.goto('/');
  await check(page, '5', 'Too many people. Try a smaller group.');
  await check(page, '2', 'Your group fits.');
});
