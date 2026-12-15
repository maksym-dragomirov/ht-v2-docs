import { test, expect } from '@playwright/test';

const invalid = [
  ['0 pages', { pages: 0 }],
  ['501 pages', { pages: 501 }],
  ['negative pages', { pages: -1 }],
  ['fractional pages', { pages: 1.5 }],
  ['string count', { pages: '12' }],
  ['null pages', { pages: null }],
  ['missing pages', {}],
  ['added price field', { pages: 12, price: 1 }]
];

for (const [label, order] of invalid) {
  test(`[AC-12] rejects ${label} with no quote`, async ({ request }) => {
    const response = await request.post('/api/pages', { data: order });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid input' });
  });
}


const wrongType = [
  ['boolean pages', { pages: true }],
  ['array pages', { pages: [12] }],
  ['object pages', { pages: {} }]
];

for (const [label, order] of wrongType) {
  test(`[AC-12] rejects ${label} with no quote`, async ({ request }) => {
    const response = await request.post('/api/pages', { data: order });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid input' });
  });
}
