import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

const EXTRA = 'Only the note text is accepted.';
const TEXT = 'The jig was loose at the bench.';
const url = code => `/api/cards/${code}/notes`;

test.beforeEach(({ request }) => resetDb(request));

test('[AC-5012] extra body keys are refused beside a valid text', async ({ request }) => {
  for (const key of ['author', 'shift', 'time', 'month', 'card', 'id']) {
    const res = await request.post(url('K-014'), { headers: asRole('anyone'), data: { text: TEXT, [key]: 'x' } });
    expect(res.status(), key).toBe(400);
    expect(await res.json()).toEqual({ error: EXTRA });
  }
});

test('[AC-5012] malformed bodies and non-JSON content are refused', async ({ request }) => {
  for (const data of [{}, { text: 42 }, { text: null }]) {
    const res = await request.post(url('K-014'), { headers: asRole('anyone'), data });
    expect(res.status(), JSON.stringify(data)).toBe(400);
  }
  const array = await request.post(url('K-014'), { headers: asRole('anyone'), data: [TEXT] });
  expect(array.status()).toBe(400);
  const plain = await request.post(url('K-014'), { headers: { ...asRole('anyone'), 'content-type': 'text/plain' }, data: `text=${TEXT}` });
  expect(plain.status()).toBe(415);
});

test('[AC-5012] the 201 echoes only ok and message and sets no cookie', async ({ request }) => {
  const res = await request.post(url('K-014'), { headers: asRole('anyone'), data: { text: TEXT } });
  expect(res.status()).toBe(201);
  expect(Object.keys(await res.json()).sort()).toEqual(['message', 'ok']);
  expect(await res.text()).not.toContain(TEXT);
  expect(res.headers()['set-cookie']).toBeUndefined();
});

test('[AC-5012] allowed roles post; board-changer and a foreign hall are refused', async ({ request }) => {
  const allowed = [['santa'], ['halls-admin'], ['anyone'], ['hall-responsible', 1], ['station-responsible', 1]];
  for (const [role, hall] of allowed) {
    const res = await request.post(url('K-014'), { headers: asRole(role, { hall }), data: { text: TEXT } });
    expect(res.status(), role).toBe(201);
  }
  for (const headers of [asRole('board-changer'), asRole('hall-responsible', { hall: 2 })]) {
    const res = await request.post(url('K-014'), { headers, data: { text: TEXT } });
    expect(res.status()).toBe(403);
    expect(await res.json()).toEqual({ error: 'Forbidden' });
  }
  const offer = await request.get('/api/notes/offer/K-014', { headers: asRole('hall-responsible', { hall: 2 }) });
  expect(offer.status()).toBe(403);
});

test('[AC-5012] an unknown card is 404 and the offer reveals no headcount or threshold', async ({ request }) => {
  const post = await request.post(url('K-999'), { headers: asRole('anyone'), data: { text: TEXT } });
  expect(post.status()).toBe(404);
  expect(await post.json()).toEqual({ error: 'Card not found' });
  const get = await request.get('/api/notes/offer/K-999', { headers: asRole('anyone') });
  expect(get.status()).toBe(404);
  expect(await get.json()).toEqual({ error: 'Card not found' });
  const offer = await request.get('/api/notes/offer/K-014', { headers: asRole('anyone') });
  const body = await offer.json();
  expect(body).not.toHaveProperty('workers');
  expect(body).not.toHaveProperty('min');
});
