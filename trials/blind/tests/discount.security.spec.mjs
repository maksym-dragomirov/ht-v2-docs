import { test, expect } from '@playwright/test';

const rows = [
  ['missing member', { pages: 80, bound: true }],
  ['string member', { pages: 80, bound: true, member: 'true' }],
  ['non-boolean bound', { pages: 80, bound: 'true', member: true }],
  ['pages below minimum', { pages: 0, bound: true, member: true }],
  ['pages above maximum', { pages: 501, bound: true, member: true }],
  ['fractional pages', { pages: 80.5, bound: true, member: true }],
  ['extra field', { pages: 80, bound: true, member: true, coupon: 'X' }],
];

for (const [label, order] of rows) {
  test(`[AC-32] rejects ${label} with no quote`, async ({ request }) => {
    const response = await request.post('/api/discount', { data: order });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid input' });
  });
}

const invalidOrders = [
  ['missing bound', { pages: 80, member: true }],
  ['missing pages', { bound: true, member: true }],
  ['string pages', { pages: '80', bound: true, member: true }],
];

for (const [label, order] of invalidOrders) {
  test(`[AC-32] rejects ${label} with no quote`, async ({ request }) => {
    const response = await request.post('/api/discount', { data: order });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid input' });
  });
}
