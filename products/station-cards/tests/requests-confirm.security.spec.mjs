import { test, expect } from '@playwright/test';
import { resetDb, asRole } from './helpers.mjs';

const SANTA = asRole('santa');
const FORBIDDEN = { error: 'Forbidden' };

const k015Status = async request => {
  const body = await (await request.get('/api/requests/1/paper', { headers: SANTA })).json();
  return body.cards.find(c => c.code === 'K-015').status;
};

test.beforeEach(({ request }) => resetDb(request));

test('[AC-3083] board changer, anyone and hall 2 responsible are refused and change nothing', async ({ request }) => {
  for (const headers of [asRole('board-changer'), asRole('anyone'), asRole('hall-responsible', { hall: 2 })]) {
    const confirm = await request.post('/api/cards/K-015/confirm', { headers, data: { stopCardDown: true } });
    expect(confirm.status()).toBe(403);
    expect(await confirm.json()).toEqual(FORBIDDEN);
    const paper = await request.get('/api/requests/1/paper', { headers });
    expect(paper.status()).toBe(403);
    expect(await paper.json()).toEqual(FORBIDDEN);
  }
  expect(await k015Status(request)).toBe('needs_replacement');
});

test('[AC-3083] hall 1 responsible, halls admin and santa may confirm K-015', async ({ request }) => {
  for (const headers of [asRole('hall-responsible', { hall: 1 }), asRole('halls-admin'), SANTA]) {
    await resetDb(request);
    const response = await request.post('/api/cards/K-015/confirm', { headers, data: { stopCardDown: true } });
    expect(response.status()).toBe(200);
    expect((await response.json()).status).toBe('current');
  }
});

test('[AC-3083] a current card gives 409 and an unknown card gives 404, with no change', async ({ request }) => {
  const current = await request.post('/api/cards/K-100/confirm', { headers: SANTA, data: { stopCardDown: true } });
  expect(current.status()).toBe(409);
  expect(await current.json()).toEqual({ error: 'Only a card waiting for its paper replacement can be confirmed.' });
  const unknown = await request.post('/api/cards/K-999/confirm', { headers: SANTA, data: { stopCardDown: true } });
  expect(unknown.status()).toBe(404);
  expect(await unknown.json()).toEqual({ error: 'Card not found' });
  expect(await k015Status(request)).toBe('needs_replacement');
});

test('[AC-3083] confirmation, paper and history expose no confirmer identity', async ({ request }) => {
  const response = await request.post('/api/cards/K-015/confirm', {
    headers: asRole('hall-responsible', { hall: 1 }),
    data: { stopCardDown: true, confirmedBy: 'Ada Lovelace' }
  });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(Object.keys(body).sort()).toEqual(['closedRequests', 'code', 'revision', 'status']);
  const paper = await request.get('/api/requests/1/paper', { headers: SANTA });
  expect(paper.status()).toBe(200);
  const detail = await request.get('/api/requests/1/cards', { headers: SANTA });
  expect(detail.status()).toBe(200);
  const rawDetail = await detail.text();
  const { cards } = JSON.parse(rawDetail);
  const confirmed = cards.find(card => card.code === 'K-015').history.at(-1);
  expect(confirmed.status).toBe('current');
  expect(Object.keys(confirmed).sort()).toEqual(['at', 'revision', 'status']);
  const text = JSON.stringify(body) + await paper.text() + rawDetail;
  expect(text).not.toContain('Ada Lovelace');
  expect(text).not.toMatch(/confirmer|confirmed_?by|author/i);
});
