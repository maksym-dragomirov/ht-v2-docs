import { expect, test } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

const valid = { hallId: 1, stationId: 7, boardId: 5, reason: 'Sensor board rev C, new connector', stopCardTicked: true };
const denied = [['halls-admin', {}], ['hall-responsible', { hall: 1 }], ['station-responsible', { hall: 1 }], ['anyone', {}]];
const routes = ['/api/request-options/halls', '/api/request-options/stations?hallId=1', '/api/request-options/boards?stationId=7'];

test.beforeEach(({ request }) => resetDb(request));

for (const [role, opts] of denied) {
  test(`[AC-3032] ${role} cannot file a request and the list stays unchanged`, async ({ request }) => {
    const response = await request.post('/api/requests', { headers: asRole(role, opts), data: valid });
    expect(response.status()).toBe(403);
    expect(await response.json()).toEqual({ error: 'Forbidden' });
    const after = await (await request.get('/api/requests', { headers: asRole('board-changer') })).json();
    expect(after.requests).toHaveLength(5);
    expect(after.openCount).toBe(4);
  });

  test(`[AC-3032] ${role} cannot read the request options`, async ({ request }) => {
    for (const path of routes) {
      const response = await request.get(path, { headers: asRole(role, opts) });
      expect(response.status()).toBe(403);
      expect(await response.json()).toEqual({ error: 'Forbidden' });
    }
  });
}

test('[AC-3032] the 201 body carries only request fields and no filer identity', async ({ request }) => {
  const response = await request.post('/api/requests', { headers: asRole('board-changer'), data: valid });
  expect(response.status()).toBe(201);
  const { request: item } = await response.json();
  expect(Object.keys(item).sort()).toEqual(['alsoUnder', 'board', 'cards', 'closedAt', 'code', 'createdAt', 'daysToReplace', 'hall', 'id', 'progress', 'reason', 'reopenedBy', 'state', 'station']);
});
