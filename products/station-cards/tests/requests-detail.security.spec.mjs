import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

// Scoped roles get their own hall header; the server answers 403 before the handler runs.
const DENIED = [['halls-admin'], ['hall-responsible', 1], ['station-responsible', 1], ['anyone']];
for (const [role, hall] of DENIED) {
  test(`[AC-3022] ${role} gets 403 Forbidden for the cards`, async ({ request }) => {
    const res = await request.get('/api/requests/1/cards', { headers: asRole(role, { hall }) });
    expect(res.status()).toBe(403);
    expect(await res.json()).toEqual({ error: 'Forbidden' });
  });
}

test('[AC-3022] cards and history carry only the allowed keys, with no filer or time field', async ({ request }) => {
  const filed = await request.post('/api/requests', { headers: asRole('board-changer'), data: { hallId: 1, stationId: 3, boardId: 1, reason: 'Controller rev B', stopCardTicked: true } });
  const id = (await filed.json()).request.id;
  for (const role of ['board-changer', 'santa']) {
    const res = await request.get(`/api/requests/${id}/cards`, { headers: asRole(role) });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.cards.length).toBeGreaterThan(0);
    for (const card of body.cards) {
      expect(Object.keys(card).sort()).toEqual(['code', 'history', 'revision', 'status', 'title']);
      expect(card.history.length).toBeGreaterThan(0);
      for (const item of card.history) expect(Object.keys(item).sort()).toEqual(['at', 'revision', 'status']);
    }
    // RequestItem keeps hall, station and board names, so the leak check covers the cards only.
    expect(JSON.stringify(body.cards)).not.toMatch(/"(filer|author|name|user|time)"\s*:/);
  }
});

test('[AC-3022] unknown and non-numeric ids answer 404 Request not found', async ({ request }) => {
  for (const id of ['999', 'abc']) {
    const res = await request.get(`/api/requests/${id}/cards`, { headers: asRole('board-changer') });
    expect(res.status()).toBe(404);
    expect(await res.json()).toEqual({ error: 'Request not found' });
  }
});
