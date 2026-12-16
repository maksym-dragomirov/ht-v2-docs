import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, gotoAs } from './helpers.mjs';

const review = '#/stations/4/guide/review';
const hall1 = { hall: 1 };

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-6101] saves the talk, refuses an empty one and keeps what was typed', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', review, hall1);
  const changed = page.getByLabel('What changed at the station this season?');
  const missing = page.getByLabel('What was missing from the binder?');
  await changed.fill('The programmer was replaced.');
  await page.getByRole('button', { name: 'Save the talk' }).click();
  await expect(page.getByTestId('banner-talk')).toContainText('Talk saved.');
  await changed.fill('');
  await missing.fill('   ');
  await page.getByRole('button', { name: 'Save the talk' }).click();
  await expect(page.getByTestId('form-error-talk')).toHaveText(`Write down at least one of the veteran's answers.`);
  await expect(missing).toHaveValue('   ');
  await page.reload();
  await expect(page.getByLabel('What changed at the station this season?')).toHaveValue('The programmer was replaced.');
});

test('[AC-6111] confirming a printed sheet sets its date and keeps it printed', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', review, hall1);
  const row = page.getByTestId('review-row-1');
  await row.getByRole('button', { name: 'Confirmed' }).click();
  await expect(page.getByTestId('review-checked-1')).toHaveText('2026-12-15');
  await expect(page.getByTestId('banner-review')).toContainText('new check date 2026-12-15');
  await expect(page.getByTestId('review-state-1')).toContainText(/printed/i);
  await expect(row.getByRole('link', { name: 'Correct' })).toHaveAttribute('href', '#/stations/4/guide/questions/1');
});

test('[AC-6112] removing a sheet needs a second press and then leaves the binder', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', review, hall1);
  const row = page.getByTestId('review-row-3');
  await row.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(row.getByRole('button', { name: 'Remove for good' })).toBeVisible();
  await row.getByRole('button', { name: 'No' }).click();
  await expect(row.getByRole('button', { name: 'Remove', exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Remove', exact: true }).click();
  await row.getByRole('button', { name: 'Remove for good' }).click();
  await expect(page.getByTestId('banner-review')).toContainText('"May I change the firmware version myself?" is removed from the binder. It will not be in the next print.');
  await expect(page.getByTestId('review-row-3')).toHaveCount(0);
});
