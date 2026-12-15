import { test, expect } from '@playwright/test';

test('[AC-11] 12 pages returns 120 cents over HTTP', async ({ request }) => {
  const response = await request.post('/api/pages', { data: { pages: 12 } });
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ value: 120 });
});

test('[AC-11] upper boundary of 500 pages returns 5000 cents over HTTP', async ({ request }) => {
  const response = await request.post('/api/pages', { data: { pages: 500 } });
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ value: 5000 });
});
