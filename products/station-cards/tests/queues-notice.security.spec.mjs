import { test, expect } from '@playwright/test';
import { asRole, gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const URL = '/api/queues/notices';
const ITEM_KEYS = ['id', 'code', 'hallId', 'hall', 'stationId', 'station', 'responsible', 'board', 'boardName', 'reason', 'filedOn', 'openCards'];
const FORBIDDEN = { error: 'Forbidden' };
const ids = body => body.requests.map(r => r.id);
const walk = (value, visit) => {
  if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { visit(k, v); walk(v, visit); }
};
const leaks = body => {
  const found = [];
  walk(body, (k, v) => {
    if (/^(filer|author|reader|user|name)$/i.test(k)) found.push(k);
    if (typeof v === 'string' && /T\d\d:\d\d/.test(v)) found.push(v);
  });
  return found;
};

for (const role of ['board-changer', 'anyone']) {
  test(`[AC-4034] ${role} gets 403 Forbidden on GET`, async ({ request }) => {
    const response = await request.get(URL, { headers: asRole(role) });
    expect(response.status()).toBe(403);
    expect(await response.json()).toEqual(FORBIDDEN);
  });
}

test('[AC-4034] no x-role gets 403 Forbidden', async ({ request }) => {
  const response = await request.get(URL);
  expect(response.status()).toBe(403);
  expect(await response.json()).toEqual(FORBIDDEN);
});

test('[AC-4034] hall responsible without x-hall gets 403 Forbidden', async ({ request }) => {
  const response = await request.get(URL, { headers: asRole('hall-responsible') });
  expect(response.status()).toBe(403);
  expect(await response.json()).toEqual(FORBIDDEN);
});

test('[AC-4034] hall responsible of hall 2 gets only own-hall requests, ?hall=1 ignored', async ({ request }) => {
  const response = await request.get(`${URL}?hall=1`, { headers: asRole('hall-responsible', { hall: 2 }) });
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ requests: [] });
});

test('[AC-4034] santa with x-hall 2 still gets all four requests', async ({ request }) => {
  const body = await (await request.get(URL, { headers: asRole('santa', { hall: 2 }) })).json();
  expect(ids(body)).toEqual([3, 2, 5, 1]);
});

for (const method of ['post', 'put', 'delete']) {
  test(`[AC-4034] ${method.toUpperCase()} on the notice gets 404 and changes nothing`, async ({ request }) => {
    const response = await request[method](URL, { headers: asRole('santa'), data: {} });
    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ error: 'Not found' });
    const body = await (await request.get(URL, { headers: asRole('santa') })).json();
    expect(ids(body)).toEqual([3, 2, 5, 1]);
  });
}

test('[AC-4034] every item has exactly the 12 keys and no person or time-of-day leak', async ({ request }) => {
  const body = await (await request.get(URL, { headers: asRole('santa') })).json();
  for (const item of body.requests) expect(Object.keys(item).sort()).toEqual([...ITEM_KEYS].sort());
  expect(leaks(body)).toEqual([]);
});

test('[AC-4034] board changer has no notice panel on the cards queue', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/cards-queue');
  await expect(page.getByTestId('notice-panel')).toHaveCount(0);
});

for (const [role, hall] of [['board-changer'], ['anyone'], ['hall-responsible', 1]]) {
  for (const method of ['post', 'put', 'delete']) {
    test(`[AC-4034] ${method.toUpperCase()} as ${role} gets 404 and changes nothing`, async ({ request }) => {
      const response = await request[method](URL, { headers: asRole(role, { hall }), data: {} });
      expect(response.status()).toBe(404);
      expect(await response.json()).toEqual({ error: 'Not found' });
      const body = await (await request.get(URL, { headers: asRole('santa') })).json();
      expect(ids(body)).toEqual([3, 2, 5, 1]);
    });
  }
}

test('[AC-4034] hall responsible of hall 1 with ?hall=2 still gets its own four', async ({ request }) => {
  const response = await request.get(`${URL}?hall=2`, { headers: asRole('hall-responsible', { hall: 1 }) });
  expect(response.status()).toBe(200);
  expect(ids(await response.json())).toEqual([3, 2, 5, 1]);
});
