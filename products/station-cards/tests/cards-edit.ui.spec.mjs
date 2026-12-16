import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, gotoAs } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-2031] the K-021 form saves revision 2 that needs replacement', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-021/edit');
  await expect(page.getByTestId('edit-heading')).toHaveText('Edit K-021 · Fit the terminal');
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Electronics');
  await expect(page.getByTestId('edit-hint')).toHaveText('New revision: 2. One step per line.');
  const save = page.getByTestId('save-card');
  await expect(save).toHaveText('Save revision 2');
  for (const lang of ['en', 'pl', 'uk']) {
    await page.getByTestId(`field-steps-${lang}`).fill(`${lang} 1\n${lang} 2\n${lang} 3`);
  }
  await save.click();
  await expect(page).toHaveURL(/#\/cards\/K-021$/);
  await expect(page.getByTestId('status-needs-replacement')).toBeVisible();
  const metadata = page.getByTestId('card-meta');
  await expect(metadata).toBeVisible();
  await expect(metadata).toHaveText('K-021 · EL-02 Power · Revision 2');
  await expect(page.getByTestId('card-step-1')).toHaveText('en 1');
});

test('[AC-2041] refused edits show their message and nothing is saved', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-021/edit');
  const error = page.getByTestId('form-error-steps');
  await page.getByTestId('field-steps-en').fill(' ');
  await page.getByTestId('save-card').click();
  await expect(error).toHaveText('The English instruction cannot be empty.');
  await page.getByTestId('field-steps-en').fill('a\nb\nc\nd');
  await page.getByTestId('field-steps-pl').fill('a\nb\nc');
  await page.getByTestId('save-card').click();
  await expect(error).toHaveText('Every language must have as many steps as the English (4).');
  await page.getByTestId('cancel-edit').click();
  await expect(page.getByTestId('status-needs-update')).toBeVisible();
  await expect(page.getByTestId('card-meta')).toHaveText('K-021 · EL-02 Power · Revision 1');
});

test('[AC-2041] K-100 opens with an empty French field and refuses a save without it', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-100/edit');
  await expect(page.getByTestId('field-steps-fr')).toHaveValue('');
  await expect(page.getByTestId('field-note-fr')).toHaveText('No translation stored yet: write it here.');
  await page.getByTestId('save-card').click();
  await expect(page.getByTestId('form-error-steps')).toHaveText('Every language must have as many steps as the English (3).');
});
