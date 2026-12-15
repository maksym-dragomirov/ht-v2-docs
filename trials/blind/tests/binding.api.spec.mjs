import { test, expect } from '@playwright/test';

const cases = [
  ['1 page without binding', { pages: 1, bound: false }, 10],
  ['1 page with binding', { pages: 1, bound: true }, 210],
  ['12 pages without binding', { pages: 12, bound: false }, 120],
  ['12 pages with binding', { pages: 12, bound: true }, 320],
];

for (const [name, order, value] of cases) {
  test(`[AC-21] quotes ${name} over HTTP`, async ({ request }) => {
    const response = await request.post('/api/binding', { data: order });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ value });
  });
}
