import { test, expect } from '@playwright/test';

const rows = [
  ['[AC-31] member at 1000 cents shows $9.00', 80, true, '$9.00'],
  ['[AC-31] member at 990 cents shows $9.90', 79, true, '$9.90'],
  ['[AC-31] nonmember at 1000 cents shows $10.00', 80, false, '$10.00'],
];

for (const [name, pages, member, text] of rows) {
  test(name, async ({ page }) => {
    await page.goto('/discount');
    await page.getByLabel('Pages').fill(String(pages));
    await page.getByLabel('Binding').check();
    if (member) await page.getByLabel('Member').check();
    await page.getByRole('button', { name: 'Get quote' }).click();
    await expect(page.getByRole('status')).toHaveText(text);
  });
}
