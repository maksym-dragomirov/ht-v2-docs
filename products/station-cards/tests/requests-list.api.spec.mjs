import { expect, test } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

async function list(request, role = 'board-changer') {
  const res = await request.get('/api/requests', { headers: asRole(role) });
  expect(res.status()).toBe(200);
  return res.json();
}

test('[AC-3052] GET /api/requests lists seed requests newest first with fields', async ({ request }) => {
  const body = await list(request);
  expect(body.requests.map(r => r.code)).toEqual(['R-3', 'R-2', 'R-5', 'R-1', 'R-4']);
  expect(body.requests[0]).toMatchObject({
    createdAt: '2026-12-13T11:45:00Z',
    hall: { name: 'Electronics' },
    station: { name: 'Board repair' },
    board: { code: 'EL-04' }
  });
  expect(body.openCount).toBe(4);
});

test('[AC-3051] GET /api/requests reports R-1 open with progress 2/2 and 1/2', async ({ request }) => {
  const r1 = (await list(request)).requests.find(r => r.code === 'R-1');
  expect(r1).toMatchObject({
    state: 'open',
    closedAt: null,
    daysToReplace: null,
    cards: [{ code: 'K-014', status: 'current' }, { code: 'K-015', status: 'needs_replacement' }]
  });
  expect(r1.progress.total).toBe(2);
  expect(r1.progress.steps[0].count).toBeUndefined();
  expect(r1.progress.steps[1]).toMatchObject({ count: 2, total: 2, done: true });
  expect(r1.progress.steps[2]).toMatchObject({ count: 1, total: 2, done: false });
});

test('[AC-3061] GET /api/requests shows R-4 closed in 2.1 days and open-count 4', async ({ request }) => {
  const body = await list(request);
  expect(body.requests.find(r => r.code === 'R-4')).toMatchObject({
    state: 'closed',
    closedAt: '2026-11-19T10:30:00Z',
    daysToReplace: 2.1
  });
  expect(body.requests.filter(r => r.state === 'open').map(r => r.code)).toEqual(['R-3', 'R-2', 'R-5', 'R-1']);
  const res = await request.get('/api/requests/open-count', { headers: asRole('board-changer') });
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ count: 4 });
});

test('[AC-3052] GET /api/requests returns each seeded reason on its own request', async ({ request }) => {
  const { openDb } = await import('../app/db.mjs');
  const { fileURLToPath } = await import('node:url');
  const db = openDb(':memory:');
  db.migrate(fileURLToPath(new URL('../migrations', import.meta.url)));
  db.seed(fileURLToPath(new URL('../seed', import.meta.url)));
  const seeded = db.all('SELECT id, reason FROM change_request ORDER BY created_at DESC, id DESC').map(({ id, reason }) => ({ id, reason }));
  expect(seeded.map(r => r.id)).toEqual([3, 2, 5, 1, 4]);
  for (const { reason } of seeded) expect(reason).toMatch(/\S/);
  const body = await list(request);
  expect(body.requests.map(({ id, reason }) => ({ id, reason }))).toEqual(seeded);
});
