import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

const HIST = '/api/cards/K-014/history';
const K014 = [
  ['2026-12-11T13:40:00Z', 2, 'current', 'R-1'],
  ['2026-12-11T09:15:00Z', 2, 'needs_replacement', 'R-1'],
  ['2026-12-10T08:30:00Z', 1, 'needs_update', 'R-1'],
  ['2026-09-20T10:00:00Z', 1, 'current', null],
];
const DENIED = [['board-changer', {}], ['anyone', {}], ['hall-responsible', { hall: 2 }]];
const snapshot = async request => (await (await request.get(HIST, { headers: asRole('santa') })).json()).rows.map(r => [r.at, r.revision, r.status, r.request]);

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-2103] board-changer, anyone and hall 2 responsible get 403', async ({ request }) => {
  for (const [role, opts] of DENIED) {
    const res = await request.get(HIST, { headers: asRole(role, opts) });
    expect(res.status(), role).toBe(403);
    expect(await res.json(), role).toEqual({ error: 'Forbidden' });
  }
});

test('[AC-2103] hall 1 responsible may read the history', async ({ request }) => {
  const res = await request.get(HIST, { headers: asRole('hall-responsible', { hall: 1 }) });
  expect(res.status()).toBe(200);
});

test('[AC-2103] PUT, PATCH, DELETE and POST answer 404 and leave four rows', async ({ request }) => {
  expect(await snapshot(request)).toEqual(K014);
  for (const method of ['put', 'patch', 'delete', 'post']) {
    const res = await request[method](HIST, { headers: asRole('santa'), data: {} });
    expect(res.status(), method).toBe(404);
    expect(await res.json(), method).toEqual({ error: 'Not found' });
  }
  expect(await snapshot(request)).toEqual(K014);
});

test('[AC-2103] unknown card code answers 404 Card not found', async ({ request }) => {
  const res = await request.get('/api/cards/K-999/history', { headers: asRole('santa') });
  expect(res.status()).toBe(404);
  expect(await res.json()).toEqual({ error: 'Card not found' });
});

test('[AC-2103] no history row carries an author, user or actor key', async ({ request }) => {
  const rows = (await (await request.get(HIST, { headers: asRole('santa') })).json()).rows;
  expect(rows).toHaveLength(4);
  for (const row of rows) expect(Object.keys(row).sort()).toEqual(['at', 'event', 'id', 'request', 'requestId', 'revision', 'status']);
});
