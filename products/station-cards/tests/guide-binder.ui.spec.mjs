import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole, gotoAs } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const electronicsRepeat = async request => {
  const body = await (await request.get('/api/guide/ask-counts', { headers: asRole('santa') })).json();
  return body.counts.find(c => c.hall === 'Electronics' && c.month === '2026-12').repeat;
};

test('[AC-6062] an unmatched search says so and fills the new question', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/4/guide');
  const search = page.getByLabel('What the newcomer asks (words from the question or the answer)');
  await search.fill('after flashing');
  await expect(page.getByTestId('search-none')).toHaveText('Not in the binder. Write the new question down below.');
  await expect(page.getByTestId(/^question-row-/)).toHaveCount(0);
  await expect(page.getByTestId('field-question-en')).toHaveValue('after flashing');
  await page.getByTestId('field-question-en').fill('My own words');
  await search.fill('after flashing again');
  await expect(page.getByTestId('search-none')).toBeVisible();
  await expect(page.getByTestId('field-question-en')).toHaveValue('My own words');
});

test('[AC-6063] Flashing groups, state rows and the Polish tab', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/4/guide');
  await expect(page.getByTestId('group-open')).toHaveText('Open: waiting for the veteran (1)');
  await expect(page.getByTestId('group-closed')).toHaveText('Closed: answered, to be printed (1)');
  await expect(page.getByTestId('group-printed')).toHaveText('Printed: in the binder (4)');
  await expect(page.getByTestId('question-meta-1')).toContainText('Places and materials');
  await expect(page.getByTestId('question-meta-1')).toContainText('checked by the setup technician');
  await expect(page.getByTestId('question-text-1')).toHaveText('Where are the spare programmer cables?');
  await page.getByTestId('guide-lang-pl').click();
  await expect(page.getByTestId('guide-lang-pl')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('question-text-1')).toHaveText('Gdzie leżą zapasowe kable programatora?');
  await expect(page.getByTestId('repeat-1')).toBeVisible();
  await expect(page.getByTestId('print-question-5')).toHaveAttribute('href', '#/stations/4/guide/print?question=5');
  await expect(page.getByTestId('answer-link-6')).toBeVisible();
  await expect(page.getByTestId('link-guide-review')).toBeVisible();
  await expect(page.getByTestId('print-binder')).toHaveAttribute('href', '#/stations/4/guide/print');
});

test('[AC-6063] Lathe has no questions and the binder print is disabled', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/11/guide');
  await expect(page.getByText('None.')).toHaveCount(3);
  await expect(page.getByTestId('print-binder')).toBeDisabled();
});

test('[AC-6071] the repeat button counts one repeat and refuses unprinted rows', async ({ page, request }) => {
  const before = await electronicsRepeat(request);
  await gotoAs(page, 'santa', '#/stations/4/guide');
  await page.getByTestId('repeat-1').click();
  await expect(page.getByTestId('banner-repeat')).toContainText('Counted as "already in the binder"');
  await expect(page.getByTestId('banner-repeat')).toContainText('Where are the spare programmer cables?');
  await expect(page.getByTestId('repeat-5')).toHaveCount(0);
  await expect(page.getByTestId('repeat-6')).toHaveCount(0);
  expect(await electronicsRepeat(request)).toBe(before + 1);
});

test('[AC-6063] each row shows its state, answer and checked date', async ({ page, request }) => {
  const body = await (await request.get('/api/stations/4/guide', { headers: asRole('santa') })).json();
  const labels = { open: 'Open', closed: 'Closed', printed: 'Printed' };
  await gotoAs(page, 'santa', '#/stations/4/guide');
  for (const item of body.questions) {
    await expect(page.getByTestId(`question-state-${item.id}`)).toHaveText(labels[item.state]);
    if (item.answer) await expect(page.getByTestId(`question-answer-${item.id}`)).toContainText(item.answer);
    else await expect(page.getByTestId(`question-answer-${item.id}`)).toHaveCount(0);
  }
  await expect(page.getByTestId('question-meta-1')).toContainText('2026-10-06');
});

test('[AC-6063] printed rows offer repeat and every row an answer link', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/4/guide');
  for (const id of [1, 2, 3, 4]) await expect(page.getByTestId(`repeat-${id}`)).toBeVisible();
  for (const id of [5, 6]) await expect(page.getByTestId(`repeat-${id}`)).toHaveCount(0);
  for (const id of [1, 2, 3, 4, 5]) await expect(page.getByTestId(`answer-link-${id}`)).toHaveText('Change the answer');
  await expect(page.getByTestId('answer-link-6')).toHaveText(`Enter the veteran's answer`);
  for (const id of [1, 2, 3, 4, 6]) await expect(page.getByTestId(`print-question-${id}`)).toHaveCount(0);
  await expect(page.getByTestId('print-question-5')).toBeVisible();
});

test('[AC-6063] every row shows its question, full meta line and Polish question', async ({ page, request }) => {
  const body = await (await request.get('/api/stations/4/guide', { headers: asRole('santa') })).json();
  const expected = [['Places and materials', '2026-10-06'], ['When something is wrong', '2026-10-14'], ['How the work goes', '2026-10-21'], ['When something is wrong', '2026-11-03'], ['When something is wrong', '2026-12-12'], ['How the work goes', null]];
  expect(body.questions.map(item => item.id)).toEqual([1, 2, 3, 4, 5, 6]);
  await gotoAs(page, 'santa', '#/stations/4/guide');
  for (const [index, item] of body.questions.entries()) {
    const [topic, date] = expected[index];
    if (date) expect(item.checkedByRole).toBeTruthy();
    await expect(page.getByTestId(`question-text-${item.id}`)).toHaveText(item.question);
    await expect(page.getByTestId(`question-meta-${item.id}`)).toHaveText(date ? `${topic} · checked by the ${item.checkedByRole}, ${date}` : topic);
  }
  await page.getByTestId('guide-lang-pl').click();
  for (const item of body.questions) await expect(page.getByTestId(`question-text-${item.id}`)).toHaveText(item.translations.pl.question);
});

test('[AC-6071] the repeat banner names the sheet and its topic', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/4/guide');
  await page.getByTestId('repeat-1').click();
  await expect(page.getByTestId('banner-repeat')).toContainText('Show the newcomer the sheet "Where are the spare programmer cables?" under "Places and materials".');
});
