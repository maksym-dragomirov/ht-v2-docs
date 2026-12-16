import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const santa = asRole('santa');
const base = {
  stationId: 3,
  boardId: 1,
  titles: { en: 'Check the cable', pl: 'Sprawdź kabel', uk: 'Перевірте кабель' },
  steps: { en: 'a\nb', pl: 'c\nd', uk: 'e\nf' },
};
const denied = [
  ['board-changer', {}],
  ['anyone', {}],
  ['hall-responsible', { hall: 2 }],
];

test('[AC-2093] board-changer, anyone and hall 2 responsible are forbidden and change nothing', async ({ request }) => {
  const before = await (await request.get('/api/stations/3/cards', { headers: santa })).json();
  for (const [role, opts] of denied) {
    const headers = asRole(role, opts);
    const create = await request.post('/api/cards', { headers, data: base });
    expect(create.status(), role).toBe(403);
    expect(await create.json()).toEqual({ error: 'Forbidden' });
    const retire = await request.post('/api/cards/K-021/retire', { headers });
    expect(retire.status(), role).toBe(403);
    const revision = await request.get('/api/cards/K-014/revisions/1', { headers });
    expect(revision.status(), role).toBe(403);
    expect(await revision.json()).toEqual({ error: 'Forbidden' });
  }
  const after = await (await request.get('/api/stations/3/cards', { headers: santa })).json();
  expect(after.count).toBe(before.count);
  expect((await request.get('/api/cards/K-021', { headers: santa })).status()).toBe(200);
});

test('[AC-2093] hall 1 responsible may create, retire and read revisions', async ({ request }) => {
  const headers = asRole('hall-responsible', { hall: 1 });
  const create = await request.post('/api/cards', { headers, data: base });
  expect(create.status()).toBe(201);
  expect(await create.json()).toEqual({ code: 'K-162', revision: 1, status: 'needs_replacement' });
  const retire = await request.post('/api/cards/K-021/retire', { headers });
  expect(retire.status()).toBe(200);
  expect(await retire.json()).toEqual({ code: 'K-021', retired: true });
  const revision = await request.get('/api/cards/K-014/revisions/1', { headers });
  expect(revision.status()).toBe(200);
  expect(await revision.text()).not.toMatch(/"(author|user|actor)"\s*:/);
});

test('[AC-2093] invalid creations answer the exact error and create nothing', async ({ request }) => {
  const before = await (await request.get('/api/stations/3/cards', { headers: santa })).json();
  const cases = [
    [{ titles: { pl: 'Sprawdź kabel' } }, 400, { error: 'The English title cannot be empty.' }],
    [{ boardId: 9999 }, 400, { error: 'Choose a board for the card.' }],
    [{ stationId: 999 }, 404, { error: 'Station not found' }],
    [{ code: 'K-900' }, 400, { error: 'Unknown field: code.' }],
    [{ titles: { en: 'Check the cable', de: 'Kabel prüfen' } }, 400, { error: 'de is not a language of this station.' }],
    [{ steps: { en: '', pl: '' } }, 400, { error: 'The English instruction cannot be empty.' }],
    [{ steps: { en: 'a\nb', pl: 'c' } }, 400, { error: 'Every language must have as many steps as the English (2).' }],
  ];
  for (const [override, status, body] of cases) {
    const res = await request.post('/api/cards', { headers: santa, data: { ...base, ...override } });
    expect(res.status()).toBe(status);
    expect(await res.json()).toEqual(body);
  }
  const after = await (await request.get('/api/stations/3/cards', { headers: santa })).json();
  expect(after.count).toBe(before.count);
});

test('[AC-2093] hall 2 responsible creates at station 10 and no response carries an actor', async ({ request }) => {
  const res = await request.post('/api/cards', {
    headers: asRole('hall-responsible', { hall: 2 }),
    data: { stationId: 10, boardId: 7, titles: { en: 'Cut the blank', uk: 'Розріз' }, steps: { en: 'a\nb', uk: 'c\nd' } },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  for (const key of ['author', 'user', 'actor']) {
    expect(body).not.toHaveProperty(key);
  }
});
