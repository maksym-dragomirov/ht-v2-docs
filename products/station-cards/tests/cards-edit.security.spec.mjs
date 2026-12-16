import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const body = { revision: 1, steps: { en: 'a\nb\nc', pl: 'a\nb\nc', uk: 'a\nb\nc' } };
const put = (request, headers, code = 'K-021', data = body) =>
  request.put(`/api/cards/${code}`, { headers, data });
const read = async (request) => ({
  card: await (await request.get('/api/cards/K-021?language=en', { headers: asRole('santa') })).json(),
  history: await (await request.get('/api/cards/K-021/history', { headers: asRole('santa') })).json(),
});

test('[AC-2042] board-changer, anyone and hall 2 get 403 and K-021 is unchanged', async ({ request }) => {
  const before = await read(request);
  for (const headers of [asRole('board-changer'), asRole('anyone'), asRole('hall-responsible', { hall: 2 })]) {
    const r = await put(request, headers);
    expect(r.status()).toBe(403);
    expect(await r.json()).toEqual({ error: 'Forbidden' });
  }
  expect(await read(request)).toEqual(before);
});

test('[AC-2042] a hall-responsible of hall 1 may save K-021', async ({ request }) => {
  const r = await put(request, asRole('hall-responsible', { hall: 1 }));
  expect(r.status()).toBe(200);
  expect(await r.json()).toMatchObject({ revision: 2 });
});

test('[AC-2042] stale, foreign-language and long-step edits are refused and change nothing', async ({ request }) => {
  const before = await read(request);
  const long = 'x'.repeat(301);
  const cases = [
    [{ ...body, revision: 0 }, 409, { error: 'This card changed while you were editing. Reload it and try again.' }],
    [{ ...body, steps: { ...body.steps, de: 'a' } }, 400, { error: 'de is not a language of this station.' }],
    [{ ...body, steps: { ...body.steps, '': 'a' } }, 400, { error: ' is not a language of this station.' }],
    [{ ...body, steps: { en: long, pl: long, uk: long } }, 400, { error: 'A step can have at most 300 characters.' }],
  ];
  for (const [data, status, error] of cases) {
    const r = await put(request, asRole('santa'), 'K-021', data);
    expect(r.status()).toBe(status);
    expect(await r.json()).toEqual(error);
  }
  expect(await read(request)).toEqual(before);
});

test('[AC-2042] unknown field, array steps and missing revision answer 400', async ({ request }) => {
  const before = await read(request);
  const cases = [
    [{ ...body, author: 'x' }, 'Unknown field: author.'],
    [{ ...body, '': 'x' }, 'Unknown field: .'],
    [{ revision: 1, steps: ['a', 'b'] }, 'Send the steps for every language.'],
    [{ steps: body.steps }, 'Send the revision you are editing.'],
  ];
  for (const [data, message] of cases) {
    const r = await put(request, asRole('santa'), 'K-021', data);
    expect(r.status()).toBe(400);
    expect(await r.json()).toEqual({ error: message });
  }
  expect(await read(request)).toEqual(before);
});

test('[AC-2042] an unknown card code answers 404 Card not found', async ({ request }) => {
  const r = await put(request, asRole('santa'), 'K-999');
  expect(r.status()).toBe(404);
  expect(await r.json()).toEqual({ error: 'Card not found' });
});

test('[AC-2042] responses and history rows carry no author, user or actor key', async ({ request }) => {
  const save = await put(request, asRole('santa'));
  expect(save.status()).toBe(200);
  const texts = [await save.text(), JSON.stringify(await read(request))];
  for (const text of texts) expect(text).not.toMatch(/(author|user|actor)"\s*:/);
});
