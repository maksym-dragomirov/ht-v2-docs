import { expect, test } from '@playwright/test';
import { asRole, gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const hall = page => page.getByLabel('Hall', { exact: true });
const station = page => page.getByLabel('Station', { exact: true });
const board = page => page.getByLabel('Board', { exact: true });
const reason = page => page.getByLabel('What changed', { exact: true });
const stop = page => page.getByRole('checkbox', { name: 'STOP card hung at every position' });
const submit = page => page.getByRole('button', { name: 'Board replaced' });

async function pick(page, h, s, b) {
  if (h) { await hall(page).selectOption(h); await expect(station(page)).toBeEnabled(); }
  if (s) { await station(page).selectOption(s); await expect(board(page)).toBeEnabled(); }
  if (b) await board(page).selectOption(b);
}

test('[AC-3011] station and board unlock in turn and a hall change clears them', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests/new');
  await expect(hall(page)).toHaveValue('');
  await expect(station(page)).toBeDisabled();
  await expect(station(page).locator('option')).toHaveText(['choose a hall first']);
  await expect(board(page)).toBeDisabled();
  await expect(board(page).locator('option')).toHaveText(['choose a station first']);
  await pick(page, 'Electronics', 'Soldering', 'EL-02 · Power (1 card)');
  await reason(page).fill('Sensor board rev C');
  await station(page).selectOption('Testing');
  await expect(board(page)).toHaveValue('');
  await hall(page).selectOption('Woodcraft');
  await expect(station(page)).toHaveValue('');
  await expect(board(page)).toHaveValue('');
  await expect(board(page)).toBeDisabled();
  await expect(reason(page)).toHaveValue('Sensor board rev C');
});

test('[AC-3012] the board list offers only boards with cards at Testing', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests/new');
  await expect(hall(page).locator('option')).toHaveCount(7);
  await pick(page, 'Electronics');
  await expect(station(page).locator('option')).toHaveCount(10);
  await pick(page, undefined, 'Testing');
  await expect(board(page).locator('option')).toHaveCount(3);
  await expect(board(page).locator('option').nth(1)).toHaveText('EL-05 · Sensor board (3 cards)');
  await expect(board(page).locator('option').nth(2)).toContainText('EL-06 ·');
});

test('[AC-3031] ticking shows Board replaced and filing lands on the list with the note', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests/new');
  await pick(page, 'Electronics', 'Testing', 'EL-05 · Sensor board (3 cards)');
  await reason(page).fill('Sensor board rev C, new connector');
  await expect(submit(page)).toBeHidden();
  await stop(page).check();
  await expect(submit(page)).toBeVisible();
  await stop(page).uncheck();
  await expect(submit(page)).toBeHidden();
  await stop(page).check();
  const saved = page.waitForResponse(r => r.url().endsWith('/api/requests') && r.request().method() === 'POST');
  await submit(page).click();
  expect((await saved).status()).toBe(201);
  await expect(page.getByTestId('request-filed')).toHaveText('Request R-6 filed: 3 cards stopped at Electronics › Testing.');
  expect(page.url()).toContain('#/requests?filed=6');
});

const rows = [
  ['no hall', [], '', 'Choose a hall.'],
  ['no station', ['Electronics'], '', 'Choose a station.'],
  ['no board', ['Electronics', 'Soldering'], '', 'Choose a board.'],
  ['a short reason', ['Electronics', 'Soldering', 'EL-02 · Power (1 card)'], 'abcd', 'Describe what changed (a few words at least).'],
];
for (const [name, picks, text, message] of rows) {
  test(`[AC-3041] refuses ${name} and keeps the entries`, async ({ page, request }) => {
    await gotoAs(page, 'board-changer', '#/requests/new');
    await pick(page, ...picks);
    await reason(page).fill(text);
    await stop(page).check();
    await submit(page).click();
    await expect(page.getByTestId('form-error')).toHaveText(message);
    await expect(reason(page)).toHaveValue(text);
    const after = await (await request.get('/api/requests', { headers: asRole('board-changer') })).json();
    expect(after.requests).toHaveLength(5);
  });
}
