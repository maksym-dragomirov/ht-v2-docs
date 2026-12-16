import { test, expect } from '@playwright/test';
import { asRole, resetDb, freezeClock } from './helpers.mjs';

const DEFAULT_BODY = {
  min_group_size: 5,
  source: 'default',
  mark: '*',
  examples: [
    { actual: 0, cell: { suppressed: false, count: 0 } },
    { actual: 1, cell: { suppressed: true, count: null } },
    { actual: 4, cell: { suppressed: true, count: null } },
    { actual: 5, cell: { suppressed: false, count: 5 } }
  ]
};

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-7031] Santa gets the default rule with 200, and a second read is identical', async ({ request }) => {
  const first = await request.get('/api/report/privacy', { headers: asRole('santa') });
  expect(first.status()).toBe(200);
  expect(await first.json()).toEqual(DEFAULT_BODY);
  const second = await request.get('/api/report/privacy', { headers: asRole('santa') });
  expect(await second.json()).toEqual(DEFAULT_BODY);
});

test('[AC-7034] write methods on the report route are 404 even for Santa', async ({ request }) => {
  for (const method of ['post', 'put', 'patch', 'delete']) {
    const response = await request[method]('/api/report/privacy', { headers: asRole('santa'), data: {} });
    expect(response.status(), method).toBe(404);
    expect(await response.json(), method).toEqual({ error: 'Not found' });
  }
});
