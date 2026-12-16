import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const pick = r => ({ at: r.at, revision: r.revision, status: r.status, event: r.event, request: r.request });

test('[AC-2101] K-014 history lists four rows newest first', async ({ request }) => {
  const res = await request.get('/api/cards/K-014/history', { headers: asRole('santa') });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toMatchObject({ code: 'K-014', title: 'Solder the connector', retired: false });
  expect(body.rows.map(pick)).toEqual([
    { at: '2026-12-11T13:40:00Z', revision: 2, status: 'current', event: 'Current (paper in place)', request: 'R-1' },
    { at: '2026-12-11T09:15:00Z', revision: 2, status: 'needs_replacement', event: 'New revision, paper waiting to be replaced', request: 'R-1' },
    { at: '2026-12-10T08:30:00Z', revision: 1, status: 'needs_update', event: 'Board changed, STOP card hangs', request: 'R-1' },
    { at: '2026-09-20T10:00:00Z', revision: 1, status: 'current', event: 'Current (paper in place)', request: null },
  ]);
});

test('[AC-2111] K-015 history lists its three statuses newest first', async ({ request }) => {
  const res = await request.get('/api/cards/K-015/history', { headers: asRole('santa') });
  expect(res.status()).toBe(200);
  const rows = (await res.json()).rows.map(pick);
  expect(rows.map(r => [r.status, r.revision, r.request, r.event])).toEqual([
    ['needs_replacement', 2, 'R-1', 'New revision, paper waiting to be replaced'],
    ['needs_update', 1, 'R-1', 'Board changed, STOP card hangs'],
    ['current', 1, null, 'Current (paper in place)'],
  ]);
  expect(rows[0].at).toBe('2026-12-12T10:05:00Z');
});
