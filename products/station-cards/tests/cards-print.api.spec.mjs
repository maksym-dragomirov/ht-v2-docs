import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

const PRINT = '/api/cards/K-014/print';

async function state(request, code) {
  const headers = asRole('santa');
  const card = await (await request.get(`/api/cards/${code}`, { headers })).json();
  const history = await (await request.get(`/api/cards/${code}/history`, { headers })).json();
  return { status: card.status, revision: card.revision, rows: history.rows.length };
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-2051] Polish K-014 sheet returns exact fields and changes nothing', async ({ request }) => {
  const before = await state(request, 'K-014');
  const res = await request.post(PRINT, { headers: asRole('santa'), data: { language: 'pl' } });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(Object.keys(body).sort()).toEqual(['board', 'code', 'language', 'printedAt', 'revision', 'station', 'steps', 'title']);
  expect(body).toMatchObject({
    code: 'K-014', language: 'pl', title: 'Lutowanie złącza', board: 'EL-01',
    station: 'Soldering', revision: 2, printedAt: '2026-12-15T10:00:00Z',
  });
  expect(body.steps).toHaveLength(3);
  expect(await state(request, 'K-014')).toEqual(before);
});

test('[AC-2051] missing body and French both print the English sheet', async ({ request }) => {
  const none = await request.post(PRINT, { headers: asRole('santa') });
  expect(none.status()).toBe(200);
  expect(await none.json()).toMatchObject({ language: 'en', title: 'Solder the connector', revision: 2 });
  const fr = await request.post(PRINT, { headers: asRole('santa'), data: { language: 'fr' } });
  expect(fr.status()).toBe(200);
  expect(await fr.json()).toMatchObject({ language: 'en', title: 'Solder the connector' });
});

test('[AC-2051] needs_replacement K-015 still prints and changes nothing', async ({ request }) => {
  const before = await state(request, 'K-015');
  const res = await request.post('/api/cards/K-015/print', { headers: asRole('santa') });
  expect(res.status()).toBe(200);
  expect(await res.json()).toMatchObject({ code: 'K-015', board: 'EL-01', revision: 2 });
  expect(await state(request, 'K-015')).toEqual(before);
  expect(before).toMatchObject({ status: 'needs_replacement' });
});

test('[AC-2061] K-116 print answers 409 and records nothing', async ({ request }) => {
  const before = await state(request, 'K-116');
  expect(before).toMatchObject({ status: 'needs_update', revision: 1 });
  const res = await request.post('/api/cards/K-116/print', { headers: asRole('santa') });
  expect(res.status()).toBe(409);
  expect(await res.json()).toEqual({ error: 'Printing is not available: first update the card for the new board.' });
  expect(await state(request, 'K-116')).toEqual(before);
});

test('[AC-2061] K-100 French is refused while Polish still prints', async ({ request }) => {
  const fr = await request.post('/api/cards/K-100/print', { headers: asRole('santa'), data: { language: 'fr' } });
  expect(fr.status()).toBe(409);
  expect(await fr.json()).toEqual({ error: 'Printing is not available: this language has no stored translation of the card.' });
  const pl = await request.post('/api/cards/K-100/print', { headers: asRole('santa'), data: { language: 'pl' } });
  expect(pl.status()).toBe(200);
  expect(await pl.json()).toMatchObject({ code: 'K-100', language: 'pl' });
});

test('[AC-2051] no-body and French K-014 calls change no state', async ({ request }) => {
  const cases = [
    { label: 'no body', data: undefined },
    { label: 'fr', data: { language: 'fr' } },
  ];
  for (const { label, data } of cases) {
    const before = await state(request, 'K-014');
    const res = await request.post(PRINT, { headers: asRole('santa'), data });
    expect(res.status(), label).toBe(200);
    expect(await state(request, 'K-014'), label).toEqual(before);
  }
});

test('[AC-2061] K-100 French refusal and Polish print change no state', async ({ request }) => {
  const cases = [
    { language: 'fr', status: 409 },
    { language: 'pl', status: 200 },
  ];
  for (const { language, status } of cases) {
    const before = await state(request, 'K-100');
    const res = await request.post('/api/cards/K-100/print', { headers: asRole('santa'), data: { language } });
    expect(res.status(), language).toBe(status);
    expect(await state(request, 'K-100'), language).toEqual(before);
  }
});
