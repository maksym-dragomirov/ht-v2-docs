import { test, expect } from '@playwright/test';

test('[AC-01] exact capacity', async ({ request }) => {
  const result = await request.post('/quote', { data: { size: 4 } });
  expect(result.status()).toBe(200);
  expect(await result.json()).toEqual({ fits: true });
});
test('[AC-02] availability is unchanged', async ({ request }) => {
  for (const [size, fits] of [[5, false], [2, true]]) {
    const result = await request.post('/quote', { data: { size } });
    expect(result.status()).toBe(200);
    expect(await result.json()).toEqual({ fits });
  }
});
