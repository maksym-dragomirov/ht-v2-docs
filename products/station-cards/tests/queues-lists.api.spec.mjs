import { test, expect } from '@playwright/test';
import { resetDb, asRole } from './helpers.mjs';

const LIST = '/api/queues/cards';
const COUNT = '/api/queues/cards-count';
const SEEN = [['santa'], ['halls-admin'], ['hall-responsible', 1]];

test.beforeEach(({ request }) => resetDb(request));

for (const [role, hall] of SEEN) {
  test(`[AC-4011] ${role} gets the same five and one queue rows`, async ({ request }) => {
    const ref = await request.get(LIST, { headers: asRole('santa') });
    const body = await ref.json();
    expect(body.update.rows.map(r => r.code)).toEqual(['K-021', 'K-116', 'K-137', 'K-138', 'K-139']);
    expect(body.replace.rows.map(r => r.code)).toEqual(['K-015']);
    const res = await request.get(LIST, { headers: asRole(role, { hall }) });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual(body);
  });

  test(`[AC-4021] ${role} gets count six`, async ({ request }) => {
    const res = await request.get(COUNT, { headers: asRole(role, { hall }) });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ count: 6 });
  });
}

test('[AC-4012] hall 2 queue is empty for its responsible', async ({ request }) => {
  const res = await request.get(LIST, { headers: asRole('hall-responsible', { hall: 2 }) });
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ update: { count: 0, rows: [] }, replace: { count: 0, rows: [] } });
});

test('[AC-4022] hall 2 count is zero, not omitted', async ({ request }) => {
  const res = await request.get(COUNT, { headers: asRole('hall-responsible', { hall: 2 }) });
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ count: 0 });
});
