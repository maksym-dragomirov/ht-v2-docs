import { test, expect } from '@playwright/test';

test('[AC-03] reject client overrides and invalid inputs', async ({ request }) => {
  for (const data of [{ size: 5, capacity: 10 }, { size: -1 }, { size: '3' }, { size: 1.1 }]) {
    const result = await request.post('/quote', { data });
    expect(result.status()).toBe(400);
    expect(result.headers()['x-content-type-options']).toBe('nosniff');
    expect(await result.json()).toEqual({ error: 'Invalid group' });
  }
});

test('[AC-04] reject non-JSON, malformed and oversized requests', async ({ request }) => {
  for (const [type, data] of [
    ['text/plain', '{"size":1}'],
    ['application/json', '{'],
    ['application/json', ' '.repeat(513) + '{"size":1}']
  ]) {
    const response = await request.post('/quote', { headers: { 'Content-Type': type }, data });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid group' });
  }
});
