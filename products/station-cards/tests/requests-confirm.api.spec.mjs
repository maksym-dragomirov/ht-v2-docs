import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

const SANTA = asRole('santa');
const TICK = 'Tick that the STOP card is taken down at every position and the new card hangs.';
const NEEDS_UPDATE = 'update the digital card before confirming the paper replacement';
const FROZEN = '2026-12-16T09:00:00Z';

async function r1CardHistory(request) {
  const response = await request.get('/api/requests/1/cards', { headers: SANTA });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.request.code).toBe('R-1');
  return body.cards.find(card => card.code === 'K-015').history;
}

test.beforeEach(({ request }) => resetDb(request));

test('[AC-3081] hall 1 responsible confirms K-015 and the history row cites R-1', async ({ request }) => {
  await freezeClock(request, FROZEN);
  const before = await r1CardHistory(request);
  const response = await request.post('/api/cards/K-015/confirm', {
    headers: asRole('hall-responsible', { hall: 1 }),
    data: { stopCardDown: true }
  });
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: 'current', code: 'K-015', revision: 2, closedRequests: ['R-1'] });
  expect(await r1CardHistory(request)).toEqual([...before, { at: FROZEN, revision: 2, status: 'current' }]);
});

test('[AC-3082] confirm without a true tick is refused and changes nothing', async ({ request }) => {
  await freezeClock(request, FROZEN);
  const before = await r1CardHistory(request);
  for (const stopCardDown of [undefined, false, 'true']) {
    const response = await request.post('/api/cards/K-015/confirm', { headers: SANTA, data: { stopCardDown } });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: TICK });
  }
  const paper = await (await request.get('/api/requests/1/paper', { headers: SANTA })).json();
  expect(paper.cards.find(c => c.code === 'K-015').status).toBe('needs_replacement');
  expect(await r1CardHistory(request)).toEqual(before);
});

test('[AC-3091] a needs_update card cannot be confirmed even with the tick set', async ({ request }) => {
  const response = await request.post('/api/cards/K-021/confirm', { headers: SANTA, data: { stopCardDown: true } });
  expect(response.status()).toBe(409);
  expect(await response.json()).toEqual({ error: NEEDS_UPDATE });
  const paper = await (await request.get('/api/requests/2/paper', { headers: SANTA })).json();
  expect(paper.cards.find(c => c.code === 'K-021').status).toBe('needs_update');
});

test('[AC-3062] R-1 closes at 6.0 days and the open count drops from 4 to 3', async ({ request }) => {
  await freezeClock(request, FROZEN);
  const before = await (await request.get('/api/requests', { headers: SANTA })).json();
  expect(before.openCount).toBe(4);
  const confirm = await request.post('/api/cards/K-015/confirm', {
    headers: asRole('hall-responsible', { hall: 1 }),
    data: { stopCardDown: true }
  });
  expect(confirm.status()).toBe(200);
  const after = await (await request.get('/api/requests', { headers: SANTA })).json();
  const r1 = after.requests.find(r => r.code === 'R-1');
  expect(r1).toMatchObject({ state: 'closed', closedAt: FROZEN, daysToReplace: 6 });
  expect(r1.progress.steps.slice(1).map(s => [s.count, s.total, s.done])).toEqual([[2, 2, true], [2, 2, true]]);
  expect(after.openCount).toBe(3);
});
