import { expect, test } from '@playwright/test';
import { asRole, freezeClock, resetDb } from './helpers.mjs';

const FORBIDDEN_KEY = /author|asker|asked|shift|hour|daypart|timeOfDay|requester|time/i;
const SANTA = { headers: asRole('santa') };
const REFUSED = [
  ['board-changer', null],
  ['anyone', null],
  ['hall-responsible', 2],
];

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

function keysOf(value, out = []) {
  if (Array.isArray(value)) value.forEach(v => keysOf(v, out));
  else if (value && typeof value === 'object') {
    for (const [key, v] of Object.entries(value)) {
      out.push(key);
      keysOf(v, out);
    }
  }
  return out;
}

test('[AC-6095] board-changer, anyone and hall 2 responsible get 403 on preview and print', async ({ request }) => {
  for (const [role, hall] of REFUSED) {
    const headers = hall ? asRole(role, { hall }) : asRole(role);
    const get = await request.get('/api/stations/4/guide/print?question=5', { headers });
    expect(get.status()).toBe(403);
    expect(await get.json()).toEqual({ error: 'Forbidden' });
    const post = await request.post('/api/stations/4/guide/print', { headers, data: { question: 5 } });
    expect(post.status()).toBe(403);
    expect(await post.json()).toEqual({ error: 'Forbidden' });
  }
});

test('[AC-6095] a refused print changes nothing', async ({ request }) => {
  const post = await request.post('/api/stations/4/guide/print', {
    headers: asRole('hall-responsible', { hall: 2 }),
    data: { question: 5 },
  });
  expect(post.status()).toBe(403);
  const response = await request.get('/api/stations/4/guide/questions/5', SANTA);
  expect((await response.json()).question).toMatchObject({ state: 'closed', printedAt: null });
  const preview = await request.get('/api/stations/4/guide/print', SANTA);
  expect((await preview.json()).station.sheetPrintedAt).toBeNull();
});

test('[AC-6095] an unknown station answers 404 Station not found', async ({ request }) => {
  const get = await request.get('/api/stations/999/guide/print', SANTA);
  expect(get.status()).toBe(404);
  expect(await get.json()).toEqual({ error: 'Station not found' });
  const post = await request.post('/api/stations/999/guide/print', { ...SANTA, data: {} });
  expect(post.status()).toBe(404);
  expect(await post.json()).toEqual({ error: 'Station not found' });
});

test('[AC-6095] question 1 requested under station 5 answers 404 Question not found', async ({ request }) => {
  const get = await request.get('/api/stations/5/guide/print?question=1', SANTA);
  expect(get.status()).toBe(404);
  expect(await get.json()).toEqual({ error: 'Question not found' });
  const post = await request.post('/api/stations/5/guide/print', { ...SANTA, data: { question: 1 } });
  expect(post.status()).toBe(404);
  expect(await post.json()).toEqual({ error: 'Question not found' });
});

test('[AC-6095] print responses carry no author, asker, shift or time-of-day field', async ({ request }) => {
  const preview = await request.get('/api/stations/4/guide/print?question=5', SANTA);
  const printed = await request.post('/api/stations/4/guide/print', { ...SANTA, data: { question: 5 } });
  for (const response of [preview, printed]) {
    const keys = keysOf(await response.json());
    expect(keys.filter(key => FORBIDDEN_KEY.test(key))).toEqual([]);
  }
});

test('[AC-6095] board-changer and anyone refusals leave question 5 closed and unstamped', async ({ request }) => {
  for (const role of ['board-changer', 'anyone']) {
    const post = await request.post('/api/stations/4/guide/print', { headers: asRole(role), data: { question: 5 } });
    expect(post.status()).toBe(403);
    const question = await request.get('/api/stations/4/guide/questions/5', SANTA);
    expect((await question.json()).question).toMatchObject({ state: 'closed', printedAt: null });
    const preview = await request.get('/api/stations/4/guide/print', SANTA);
    expect((await preview.json()).station.sheetPrintedAt).toBeNull();
  }
});

for (const question of ['abc', 0]) {
  test(`[AC-6095] malformed question ${JSON.stringify(question)} is refused safely and changes nothing`, async ({ request }) => {
    const post = await request.post('/api/stations/4/guide/print', { ...SANTA, data: { question } });
    expect(post.status()).toBe(404);
    expect(await post.json()).toEqual({ error: 'Question not found' });
    const after = await request.get('/api/stations/4/guide/questions/5', SANTA);
    expect((await after.json()).question).toMatchObject({ state: 'closed', printedAt: null });
    const preview = await request.get('/api/stations/4/guide/print', SANTA);
    expect(preview.status()).toBe(200);
    expect((await preview.json()).station.sheetPrintedAt).toBeNull();
  });
}
