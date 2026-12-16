import { expect, test } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

const ITEM_KEYS = ['id', 'code', 'createdAt', 'hall', 'station', 'board', 'reason', 'state', 'cards', 'progress', 'closedAt', 'daysToReplace', 'alsoUnder', 'reopenedBy'];
const DENIED = ['halls-admin', 'hall-responsible', 'station-responsible', 'anyone'];
const ENDPOINTS = ['/api/requests', '/api/requests/open-count'];

test.beforeEach(({ request }) => resetDb(request));

for (const role of DENIED) {
  test(`[AC-3054] ${role} gets 403 and the list stays unchanged`, async ({ request }) => {
    for (const path of ENDPOINTS) {
      const res = await request.get(path, { headers: asRole(role, { hall: 1 }) });
      expect(res.status()).toBe(403);
      expect(await res.json()).toEqual({ error: 'Forbidden' });
    }
    const after = await request.get('/api/requests', { headers: asRole('board-changer') });
    expect((await after.json()).requests).toHaveLength(5);
  });
}

for (const role of ['board-changer', 'santa']) {
  test(`[AC-3054] ${role} gets 200 with exact RequestItem keys and card keys only`, async ({ request }) => {
    const res = await request.get('/api/requests', { headers: asRole(role) });
    expect(res.status()).toBe(200);
    const { requests } = await res.json();
    expect(requests).toHaveLength(5);
    for (const item of requests) {
      expect(Object.keys(item).sort()).toEqual([...ITEM_KEYS].sort());
      for (const card of item.cards) expect(Object.keys(card).sort()).toEqual(['code', 'status']);
    }
  });
}

test('[AC-3054] nested hall, station and board objects carry only their identity keys', async ({ request }) => {
  const res = await request.get('/api/requests', { headers: asRole('santa') });
  expect(res.status()).toBe(200);
  const { requests } = await res.json();
  for (const item of requests) {
    expect(Object.keys(item.hall).sort()).toEqual(['id', 'name']);
    expect(Object.keys(item.station).sort()).toEqual(['id', 'name']);
    expect(Object.keys(item.board).sort()).toEqual(['code', 'id', 'name']);
  }
});
