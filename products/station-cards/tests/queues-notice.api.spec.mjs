import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const ACTORS = [['santa'], ['halls-admin'], ['hall-responsible', 1]];
const READERS = [['santa'], ['hall-responsible', 1]];
const get = (request, role, hall) => request.get('/api/queues/notices', { headers: asRole(role, { hall }) });
const keysDeep = (value, out = []) => {
  if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { out.push(k); keysDeep(v, out); }
  return out;
};

for (const [role, hall] of ACTORS) {
  test(`[AC-4031] ${role} gets ids 3, 2, 5, 1`, async ({ request }) => {
    const response = await get(request, role, hall);
    expect(response.status()).toBe(200);
    expect((await response.json()).requests.map(r => r.id)).toEqual([3, 2, 5, 1]);
  });
}

test('[AC-4032] hall-responsible of hall 2 gets an empty list', async ({ request }) => {
  const response = await get(request, 'hall-responsible', 2);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ requests: [] });
});

for (const [role, hall] of READERS) {
  test(`[AC-4033] ${role} reads the same notice twice with no read state`, async ({ request }) => {
    const first = await (await get(request, role, hall)).json();
    const second = await (await get(request, role, hall)).json();
    expect(second).toEqual(first);
    expect(keysDeep(first).filter(k => /read|seen|unread|new|dismiss|ack/i.test(k))).toEqual([]);
  });
}
