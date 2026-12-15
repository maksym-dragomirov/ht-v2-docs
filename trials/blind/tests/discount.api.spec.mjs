import { test, expect } from '@playwright/test';

const rows = [
  ['[AC-31] member at 1000 cents is discounted over HTTP', { pages: 80, bound: true, member: true }, 900],
  ['[AC-31] member at 990 cents is full price over HTTP', { pages: 79, bound: true, member: true }, 990],
  ['[AC-31] nonmember at 1000 cents is full price over HTTP', { pages: 80, bound: true, member: false }, 1000],
  ['[AC-31] member discount is subtracted once over HTTP', { pages: 100, bound: true, member: true }, 1100],
];

for (const [name, order, value] of rows) {
  test(name, async ({ request }) => {
    const response = await request.post('/api/discount', { data: order });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ value });
  });
}
