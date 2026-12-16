import { test, expect } from '@playwright/test';
import { SEED, asRole, resetDb, freezeClock } from './helpers.mjs';

const BC = asRole('board-changer');
const file = (request, data) => request.post('/api/requests', { headers: BC, data });
const list = async request => (await request.get('/api/requests', { headers: BC })).json();
const cardsOf = async (request, id) => (await request.get(`/api/requests/${id}/cards`, { headers: BC })).json();

test.beforeEach(({ request }) => resetDb(request));

test('[AC-3021] EL-05 at Testing stops exactly its three cards', async ({ request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const filed = await file(request, { hallId: 1, stationId: 7, boardId: 5, reason: 'Sensor board rev C, new connector', stopCardTicked: true });
  expect(filed.status()).toBe(201);
  const body = await cardsOf(request, (await filed.json()).request.id);
  expect(body.request.code).toBe('R-6');
  expect(body.cards.map(c => c.code)).toEqual(['K-131', 'K-132', 'K-133']);
  for (const card of body.cards) {
    expect(card).toMatchObject({ status: 'needs_update', revision: 1 });
    expect(card.history).toEqual([{ at: '2026-12-15T10:00:00Z', revision: 1, status: 'needs_update' }]);
  }
  const all = await list(request);
  const codes = all.requests.flatMap(r => r.cards.map(c => c.code));
  expect(codes.filter(c => ['K-129', 'K-130'].includes(c))).toEqual([]);
  expect(all.openCount).toBe(5);
});

test('[AC-3071] a second EL-01 request at Soldering pushes back K-015 and overlaps R-1', async ({ request }) => {
  const before = await cardsOf(request, 5);
  const filed = await file(request, { hallId: 1, stationId: 3, boardId: 1, reason: 'Controller rev B', stopCardTicked: true });
  expect(filed.status()).toBe(201);
  const body = await filed.json();
  expect(body.request.code).toBe('R-6');
  expect(body.pushedBack).toEqual(['K-015']);
  expect(body.request.alsoUnder).toEqual(['R-1']);
  const r6 = await cardsOf(request, body.request.id);
  expect(r6.cards.map(c => [c.code, c.status])).toEqual([['K-014', 'needs_update'], ['K-015', 'needs_update']]);
  const r1 = await cardsOf(request, 1);
  expect(r1.request.alsoUnder).toEqual(['R-6']);
  expect(r1.request.progress.steps.slice(1).map(s => [s.count, s.total])).toEqual([[0, 2], [0, 2]]);
  expect(await cardsOf(request, 5)).toEqual(before);
});

test('[AC-3072] filing WC-01 at Cutting reopens R-4 and counts six open', async ({ request }) => {
  const r4Before = (await list(request)).requests.find(r => r.code === 'R-4');
  expect(r4Before.daysToReplace).toBe(SEED.requests.closedDays);
  const filed = await file(request, { hallId: 2, stationId: 10, boardId: 7, reason: 'Cutting guide check', stopCardTicked: true });
  expect(filed.status()).toBe(201);
  expect((await filed.json()).request.alsoUnder).toEqual([]);
  const all = await list(request);
  const r4 = all.requests.find(r => r.code === 'R-4');
  expect(r4).toMatchObject({ state: 'open', closedAt: null, daysToReplace: null, reopenedBy: ['R-6'] });
  expect(all.openCount).toBe(6);
});
