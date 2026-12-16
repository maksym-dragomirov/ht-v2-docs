import { test, expect } from '@playwright/test';
import { asRole, freezeClock, resetDb } from './helpers.mjs';

const santa = { headers: asRole('santa') };
const hidden = { suppressed: true, count: null };
const zero = { suppressed: false, count: 0 };
const noDays = { average: null, requests: 0, text: '—' };

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-7041] lists only active hall ids and names in id order', async ({ request }) => {
  const response = await request.get('/api/report/halls', santa);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    halls: ['Electronics', 'Woodcraft', 'Textiles', 'Books & Games', 'Assembly & Wrapping', 'Repair & Refurbish']
      .map((name, index) => ({ id: index + 1, name }))
  });
});

test('[AC-7011] [AC-7012] [AC-7013] returns figures for each hall', async ({ request }) => {
  for (const [id, name, withRole, stations, days, notes] of [
    [1, 'Electronics', 9, 9, noDays, [zero, hidden, hidden]],
    [2, 'Woodcraft', 2, 3, { average: 2.1, requests: 1, text: '2.1 (1 request)' }, [hidden, hidden, zero]],
    [3, 'Textiles', 2, 3, noDays, [zero, zero, zero]]
  ]) {
    const response = await request.get(`/api/report/halls/${id}/cards`, santa);
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({
      hall: { id, name },
      min_group_size: 5,
      min_group_size_source: 'default',
      stations_with_role: withRole,
      stations_in_hall: stations,
      open_requests_without_role: 0,
      days,
      notes: notes.map((cell, index) => ({ month: `2026-${10 + index}`, cell }))
    });
  }
});

test('[AC-7042] returns the hall error for unknown and malformed ids', async ({ request }) => {
  for (const id of ['0', '99', 'x', '1.5', '-1']) {
    const response = await request.get(`/api/report/halls/${id}/cards`, santa);
    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ error: 'Hall not found' });
  }
});
