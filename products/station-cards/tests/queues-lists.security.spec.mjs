import { test, expect } from '@playwright/test';
import { resetDb, asRole, gotoAs } from './helpers.mjs';

const LIST = '/api/queues/cards';
const COUNT = '/api/queues/cards-count';
const ROW_KEYS = ['board', 'code', 'hall', 'hallId', 'responsible', 'revision', 'station', 'stationId', 'title'];

test.beforeEach(({ request }) => resetDb(request));

test('[AC-4013] board changer, anyone, no role and unscoped hall role get 403', async ({ request }) => {
  const denied = [asRole('board-changer'), asRole('anyone'), {}, asRole('hall-responsible')];
  for (const headers of denied) {
    for (const path of [LIST, COUNT]) {
      const res = await request.get(path, { headers });
      expect(res.status()).toBe(403);
      expect(await res.json()).toEqual({ error: 'Forbidden' });
    }
  }
});

test('[AC-4013] hall 2 responsible gets own empty lists and ignores ?hall=1', async ({ request }) => {
  const headers = asRole('hall-responsible', { hall: 2 });
  const list = await request.get(`${LIST}?hall=1`, { headers });
  expect(await list.json()).toEqual({ update: { count: 0, rows: [] }, replace: { count: 0, rows: [] } });
  const count = await request.get(`${COUNT}?hall=1`, { headers });
  expect(await count.json()).toEqual({ count: 0 });
});

test('[AC-4013] santa with x-hall 2 still sees all six', async ({ request }) => {
  const res = await request.get(COUNT, { headers: asRole('santa', { hall: 2 }) });
  expect(await res.json()).toEqual({ count: 6 });
});

test('[AC-4013] POST and DELETE on the list are unknown routes', async ({ request }) => {
  const headers = asRole('santa');
  for (const method of ['post', 'delete']) {
    const res = await request[method](LIST, { headers });
    expect(res.status()).toBe(404);
    expect(await res.json()).toEqual({ error: 'Not found' });
  }
});

test('[AC-4013] body has only documented keys and no personal fields', async ({ request }) => {
  const res = await request.get(LIST, { headers: asRole('santa') });
  const body = await res.json();
  expect(Object.keys(body).sort()).toEqual(['replace', 'update']);
  for (const row of [...body.update.rows, ...body.replace.rows]) {
    expect(Object.keys(row).sort()).toEqual(ROW_KEYS);
  }
  expect(JSON.stringify(body)).not.toMatch(/"(name|author|reader|time)"/);
});

test('[AC-4013] board changer has no cards queue page, tab or rows', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/cards-queue');
  await expect(page.getByTestId('nav-cards-queue')).toHaveCount(0);
  await expect(page.getByTestId('page-cards-queue')).toHaveCount(0);
  await expect(page.getByTestId('queue-title')).toHaveCount(0);
  await expect(page.locator('[data-testid^="queue-row-"]')).toHaveCount(0);
});

for (const method of ['post', 'delete']) {
  test(`[AC-4013] ${method.toUpperCase()} on the count is an unknown route`, async ({ request }) => {
    const res = await request[method](COUNT, { headers: asRole('santa') });
    expect(res.status()).toBe(404);
    expect(await res.json()).toEqual({ error: 'Not found' });
  });
}

test('[AC-4013] anyone has no cards queue page, tab or rows', async ({ page }) => {
  await gotoAs(page, 'anyone', '#/cards-queue');
  await expect(page.getByTestId('nav-cards-queue')).toHaveCount(0);
  await expect(page.getByTestId('page-cards-queue')).toHaveCount(0);
  await expect(page.getByTestId('queue-title')).toHaveCount(0);
  await expect(page.locator('[data-testid^="queue-row-"]')).toHaveCount(0);
});
