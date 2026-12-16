import { test, expect } from '@playwright/test';
import { resetDb, gotoAs } from './helpers.mjs';

const SHORT = 'Describe briefly what happened (a few words at least).';
const TIME = 'Do not give a time or a shift: the note must be anonymous.';
const NAME = 'Do not name a person: the note must be anonymous.';
const OFFER_REASON = 'Notes are not offered at this station: with so few people a note could point to one of them.';
const field = page => page.getByLabel('What happened, or nearly happened');
const submit = page => page.getByRole('button', { name: 'Leave a note' });

test.beforeEach(({ request }) => resetDb(request));

test('[AC-5011] an anonymous note under K-014 shows the thanks for santa and halls-admin', async ({ page }) => {
  for (const role of ['santa', 'halls-admin']) {
    await gotoAs(page, role, '#/cards/K-014/note');
    await expect(page.getByTestId('note-card-title')).toHaveText('K-014 · Solder the connector');
    await expect(page.getByTestId('note-privacy')).toContainText('Only the setup technician reads it, to fix the card.');
    await field(page).fill('The tip is not the one on the card any more.');
    await submit(page).click();
    await expect(page.getByTestId('banner')).toHaveText('Note left. Thank you.');
    await expect(field(page)).toHaveValue('');
    await expect(page.getByTestId('form-error-text')).toHaveCount(0);
  }
});

test('[AC-5021] a note of 9 characters after trimming is refused and kept in the box', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-014/note');
  for (const text of ['Hot', '  123456789  ']) {
    await field(page).fill(text);
    await submit(page).click();
    await expect(page.getByTestId('form-error-text')).toHaveText(SHORT);
    await expect(field(page)).toHaveValue(text);
  }
  await expect(page.getByTestId('banner')).toHaveCount(0);
});

test('[AC-5031] a time and then a named person are refused, the text stays in the box', async ({ page }) => {
  await gotoAs(page, 'santa', '#/cards/K-014/note');
  const timed = 'at 14:30 on the night shift the guard closes badly';
  await field(page).fill(timed);
  await submit(page).click();
  await expect(page.getByTestId('form-error-text')).toHaveText(TIME);
  await expect(field(page)).toHaveValue(timed);
  const named = 'Ask veteran Halvard about the jig';
  await field(page).fill(named);
  await submit(page).click();
  await expect(page.getByTestId('form-error-text')).toHaveText(NAME);
  await expect(field(page)).toHaveValue(named);
  await expect(page.getByTestId('banner')).toHaveCount(0);
});

test('[AC-5051] a 2-worker station shows the reason and no form; a 3-worker station shows the form', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/cards/K-116/note');
  await expect(page.getByTestId('note-not-offered')).toHaveText(OFFER_REASON);
  await expect(page.getByTestId('note-form')).toHaveCount(0);
  await gotoAs(page, 'halls-admin', '#/cards/K-014/note');
  await expect(page.getByTestId('note-form')).toBeVisible();
});
