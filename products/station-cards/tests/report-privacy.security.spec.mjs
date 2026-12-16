import { test, expect } from '@playwright/test';
import { asRole, resetDb, freezeClock } from './helpers.mjs';

const FORBIDDEN = [
  ['board-changer', asRole('board-changer')],
  ['halls-admin', asRole('halls-admin')],
  ['hall-responsible', asRole('hall-responsible', { hall: 1 })],
  ['station-responsible', asRole('station-responsible', { hall: 1 })],
  ['anyone', asRole('anyone')],
  ['no x-role', {}]
];

function keysOf(value, found = []) {
  if (Array.isArray(value)) value.forEach(v => keysOf(v, found));
  else if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) { found.push(key); keysOf(inner, found); }
  return found;
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-7034] every non-Santa identity gets 403 with the exact body', async ({ request }) => {
  for (const [label, headers] of FORBIDDEN) {
    const response = await request.get('/api/report/privacy', { headers });
    expect(response.status(), label).toBe(403);
    expect(await response.json(), label).toEqual({ error: 'Forbidden' });
  }
});

test('[AC-7033] the privacy response has no total keys, no hidden count and no names', async ({ request }) => {
  const body = await (await request.get('/api/report/privacy', { headers: asRole('santa') })).json();
  expect(Object.keys(body).sort()).toEqual(['examples', 'mark', 'min_group_size', 'source']);
  expect(keysOf(body).filter(key => /total|sum|overall/i.test(key))).toEqual([]);
  for (const example of body.examples) {
    if (example.cell.suppressed) expect(example.cell.count).toBeNull();
  }
  expect(JSON.stringify(body)).not.toMatch(/K-[0-9]|R-[0-9]|WC-|EL-|Electronics|Woodcraft/);
});
