import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole, gotoAs } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-2121] history row opens revision 1 with three languages', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-014/history');
  await page.getByTestId('history-revision-link-3').click();
  await expect(page).toHaveURL(/#\/cards\/K-014\/revisions\/1$/);
  await expect(page.getByTestId('revision-heading')).toHaveText('Revision 1 of K-014');
  await expect(page.getByTestId('revision-old-note')).toHaveText('An older revision. The current one is revision 2.');
  await expect(page.getByTestId('revision-saved')).toHaveText('Saved 2026-09-20 10:00');
  for (const lang of ['en', 'pl', 'uk']) {
    await expect(page.getByTestId(`revision-language-${lang}`)).toBeVisible();
  }
  await expect(page.getByTestId('revision-steps-pl').getByRole('listitem')).toHaveCount(3);
});

test('[AC-2121] revision 2 is current and invalid revisions show not found', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-014/revisions/2');
  await expect(page.getByTestId('revision-current-note')).toHaveText('This is the current revision.');
  for (const revision of ['3', '0', 'abc']) {
    await gotoAs(page, 'santa', `#/cards/K-014/revisions/${revision}`);
    await expect(page.getByTestId('card-not-found').getByRole('heading')).toHaveText('Not found');
  }
});

test('[AC-2091] the new-card form shows the server error, then creates K-162 at revision 1', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/3/cards');
  await page.getByTestId('new-card').click();
  await expect(page).toHaveURL(/#\/stations\/3\/cards\/new$/);
  await expect(page.getByTestId('new-card-heading')).toHaveText('New card at Soldering');
  await page.getByTestId('field-board').selectOption({ label: 'EL-01 · Controller' });
  await page.getByTestId('field-steps-en').fill('a\nb');
  await page.getByTestId('field-steps-pl').fill('c\nd');
  await page.getByTestId('field-steps-uk').fill('e\nf');
  await page.getByTestId('save-new-card').click();
  await expect(page.getByTestId('form-error-card')).toHaveText('The English title cannot be empty.');
  await page.getByTestId('field-title-en').fill('Check the cable');
  await page.getByTestId('field-title-pl').fill('Sprawdź kabel');
  await page.getByTestId('field-title-uk').fill('Перевірте кабель');
  await page.getByTestId('save-new-card').click();
  await expect(page).toHaveURL(/#\/cards\/K-162$/);
  await expect(page.getByTestId('status-needs-replacement')).toBeVisible();
  await expect(page.getByTestId('card-meta')).toHaveText(/ · Revision 1$/);
  await gotoAs(page, 'santa', '#/stations/3/cards');
  await expect(page.getByTestId('cards-count')).toHaveText('8');
  await expect(page.getByTestId('card-bell-K-162')).toBeVisible();
  await expect(page.getByTestId('board-group-EL-01').getByRole('link').last()).toHaveAttribute('data-testid', 'card-row-K-162');
});

test('[AC-2092] retiring K-148 leaves Sanding with no cards', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-148');
  await page.getByTestId('retire-card').click();
  await expect(page.getByTestId('retire-confirm')).toBeVisible();
  await page.getByTestId('retire-card-confirm').click();
  await expect(page).toHaveURL(/#\/stations\/12\/cards$/);
  await expect(page.getByTestId('empty-cards')).toHaveText('This station has no cards yet.');
});

test('[AC-2092] retiring K-021 removes its bell from Soldering', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-021');
  await expect(page.getByTestId('card-bell-K-021')).toBeVisible();
  await page.getByTestId('retire-card').click();
  await page.getByTestId('retire-card-confirm').click();
  await expect(page).toHaveURL(/#\/stations\/3\/cards$/);
  await expect(page.getByTestId('cards-count')).toHaveText('6');
  await expect(page.getByTestId('card-bell-K-021')).toHaveCount(0);
});

test('[AC-2092] cancel keeps K-148 and retires nothing', async ({ page, request }) => {
  await gotoAs(page, 'santa', '#/cards/K-148');
  await expect(page.getByTestId('retire-confirm')).toBeHidden();
  await page.getByTestId('retire-card').click();
  await expect(page.getByTestId('retire-confirm')).toBeVisible();
  await page.getByTestId('retire-card-cancel').click();
  await expect(page.getByTestId('retire-confirm')).toBeHidden();
  await expect(page).toHaveURL(/#\/cards\/K-148$/);
  await gotoAs(page, 'santa', '#/stations/12/cards');
  await expect(page.getByTestId('card-row-K-148')).toHaveText('K-148 · Sandpaper grit');
  expect((await request.get('/api/cards/K-148', { headers: asRole('santa') })).status()).toBe(200);
});
