import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

const PRINT = '/api/cards/K-014/print';

async function state(request) {
  const headers = asRole('santa');
  const card = await (await request.get('/api/cards/K-014', { headers })).json();
  const history = await (await request.get('/api/cards/K-014/history', { headers })).json();
  return { status: card.status, revision: card.revision, rows: history.rows.length };
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-2062] board-changer, anyone and hall 2 responsible get 403 and nothing changes', async ({ request }) => {
  const before = await state(request);
  const denied = [
    ['board-changer', asRole('board-changer')],
    ['anyone', asRole('anyone')],
    ['hall 2 responsible', asRole('hall-responsible', { hall: 2 })],
  ];
  for (const [label, headers] of denied) {
    const res = await request.post(PRINT, { headers });
    expect(res.status(), label).toBe(403);
    expect(await res.json(), label).toEqual({ error: 'Forbidden' });
  }
  expect(await state(request)).toEqual(before);
});

test('[AC-2062] hall 1 responsible gets 200 with exactly the sheet keys', async ({ request }) => {
  const res = await request.post(PRINT, { headers: asRole('hall-responsible', { hall: 1 }) });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(Object.keys(body).sort()).toEqual(['board', 'code', 'language', 'printedAt', 'revision', 'station', 'steps', 'title']);
  expect(body).not.toHaveProperty('actor');
});

test('[AC-2062] unknown field and non-string language are rejected with 400', async ({ request }) => {
  const stamp = await request.post(PRINT, { headers: asRole('santa'), data: { stamp: 'x' } });
  expect(stamp.status()).toBe(400);
  expect(await stamp.json()).toEqual({ error: 'Unknown field: stamp.' });
  const lang = await request.post(PRINT, { headers: asRole('santa'), data: { language: 5 } });
  expect(lang.status()).toBe(400);
  expect(await lang.json()).toEqual({ error: 'language must be a language code.' });
});

test('[AC-2062] unknown card is 404 and French K-100 is 409 with no stored translation', async ({ request }) => {
  const missing = await request.post('/api/cards/K-999/print', { headers: asRole('santa') });
  expect(missing.status()).toBe(404);
  expect(await missing.json()).toEqual({ error: 'Card not found' });
  const french = await request.post('/api/cards/K-100/print', { headers: asRole('santa'), data: { language: 'fr' } });
  expect(french.status()).toBe(409);
  expect(await french.json()).toEqual({ error: 'Printing is not available: this language has no stored translation of the card.' });
});

test('[AC-2062] retired K-014 is 404 Card not found with no sheet body', async () => {
  const { openDb } = await import('../app/db.mjs');
  const { routes } = await import('../app/modules/cards-print.api.mjs');
  const db = openDb(':memory:');
  db.migrate(new URL('../migrations', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  db.seed(new URL('../seed', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  const route = routes.find((r) => r.method === 'POST' && r.path === '/api/cards/:code/print');
  const reply = (status, body) => ({ status, body });
  const call = async () => {
    try {
      return await route.handler({ db, params: { code: 'K-014' }, query: {}, body: {}, role: 'santa', hall: null, hallScope: null,
        iso: () => '2026-12-15T10:00:00Z', json: reply, requireScope() {},
        fail: (status, error) => { throw Object.assign(new Error(error), { reply: reply(status, { error }) }); } });
    } catch (e) {
      if (!e.reply) throw e;
      return e.reply;
    }
  };
  expect(await call()).toMatchObject({ code: 'K-014', revision: 2 });
  db.run('UPDATE card SET retired = 1 WHERE code = ?', 'K-014');
  expect(await call()).toEqual({ status: 404, body: { error: 'Card not found' } });
});
