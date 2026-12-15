import { test, expect } from '@playwright/test';

const invalid = [
  ['missing bound', { pages: 12 }],
  ['bound null', { pages: 12, bound: null }],
  ['bound string', { pages: 12, bound: 'true' }],
  ['bound number', { pages: 12, bound: 1 }],
  ['pages zero', { pages: 0, bound: true }],
  ['pages above 500', { pages: 501, bound: false }],
  ['pages string', { pages: '12', bound: true }],
  ['pages fractional', { pages: 12.5, bound: false }],
  ['extra field', { pages: 12, bound: true, note: 'x' }],
];

for (const [name, order] of invalid) {
  test(`[AC-22] rejects ${name} without a quote`, async ({ request }) => {
    const response = await request.post('/api/binding', { data: order });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid input' });
  });
}
