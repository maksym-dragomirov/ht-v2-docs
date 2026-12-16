import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const santa = asRole('santa');
const titles = { en: 'Check the cable', pl: 'Sprawdź kabel', uk: 'Перевірте кабель' };
const steps = { en: 'a\nb', pl: 'c\nd', uk: 'e\nf' };
const newCard = { stationId: 3, boardId: 1, titles, steps };

test('[AC-2121] revision 1 of K-014 lists en, pl and uk in order', async ({ request }) => {
  const res = await request.get('/api/cards/K-014/revisions/1', { headers: santa });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toMatchObject({ code: 'K-014', title: 'Solder the connector', retired: false, revision: 1, currentRevision: 2, isCurrent: false, savedAt: '2026-09-20T10:00:00Z' });
  expect(body.languages.map(l => l.code)).toEqual(['en', 'pl', 'uk']);
  expect(body.languages[0].steps).toEqual([
    'Check the EL-01 (Controller) marking',
    'Solder the connector: follow the sample',
    "Compare the result with the sample. If it differs, call the station's responsible",
  ]);
  for (const language of body.languages.slice(1)) {
    expect(language.steps).toHaveLength(3);
    expect(language.steps.every(step => step.trim().length > 0)).toBe(true);
    expect(language.steps).not.toEqual(body.languages[0].steps);
  }
});

test('[AC-2121] unknown card, revisions 3, 0 and abc answer 404', async ({ request }) => {
  const cases = [
    ['/api/cards/K-999/revisions/1', 'Card not found'],
    ['/api/cards/K-014/revisions/3', 'Revision not found'],
    ['/api/cards/K-014/revisions/0', 'Revision not found'],
    ['/api/cards/K-014/revisions/abc', 'Revision not found'],
  ];
  for (const [path, message] of cases) {
    const res = await request.get(path, { headers: santa });
    expect(res.status(), path).toBe(404);
    expect(await res.json()).toEqual({ error: message });
  }
});

test('[AC-2091] POST creates K-162 at revision 1, then K-163', async ({ request }) => {
  const first = await request.post('/api/cards', { headers: santa, data: newCard });
  expect(first.status()).toBe(201);
  expect(await first.json()).toEqual({ code: 'K-162', revision: 1, status: 'needs_replacement' });
  expect((await request.post('/api/cards/K-162/retire', { headers: santa })).status()).toBe(200);
  const second = await request.post('/api/cards', { headers: santa, data: newCard });
  expect(second.status()).toBe(201);
  expect(await second.json()).toMatchObject({ code: 'K-163' });
});

test('[AC-2091] the created card reads back with a history row and station count 8', async ({ request }) => {
  await request.post('/api/cards', { headers: santa, data: newCard });
  const list = await (await request.get('/api/stations/3/cards', { headers: santa })).json();
  expect(list.count).toBe(8);
  expect(list.boards.find(b => b.code === 'EL-01').cards.at(-1).code).toBe('K-162');
  const history = await request.get('/api/cards/K-162/history', { headers: santa });
  expect(history.status()).toBe(200);
  const { rows } = await history.json();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    revision: 1, status: 'needs_replacement', request: null, requestId: null,
    at: '2026-12-15T10:00:00Z', event: 'New revision, paper waiting to be replaced',
  });
  const revision = await request.get('/api/cards/K-162/revisions/1', { headers: santa });
  expect(revision.status()).toBe(200);
  expect(await revision.json()).toMatchObject({
    revision: 1, retired: false, isCurrent: true, savedAt: '2026-12-15T10:00:00Z',
    languages: Object.keys(titles).map(code => ({ code, title: titles[code], steps: steps[code].split('\n') })),
  });
  const card = await (await request.get('/api/cards/K-162', { headers: santa })).json();
  expect(card.status).toBe('needs_replacement');
});

test('[AC-2092] retired K-148 is 404, leaves the station list and keeps its history', async ({ request }) => {
  const before = await (await request.get('/api/cards/K-148/history', { headers: santa })).json();
  expect(before.rows.length).toBeGreaterThan(0);
  const retire = await request.post('/api/cards/K-148/retire', { headers: santa });
  expect(retire.status()).toBe(200);
  expect(await retire.json()).toEqual({ code: 'K-148', retired: true });
  const gone = await request.get('/api/cards/K-148', { headers: santa });
  expect(gone.status()).toBe(404);
  expect(await gone.json()).toEqual({ error: 'Card not found' });
  const list = await (await request.get('/api/stations/12/cards', { headers: santa })).json();
  expect(list.count).toBe(0);
  expect(list.boards).toEqual([]);
  const history = await request.get('/api/cards/K-148/history', { headers: santa });
  expect(history.status()).toBe(200);
  expect(await history.json()).toEqual({ ...before, retired: true });
  const revision = await request.get('/api/cards/K-148/revisions/1', { headers: santa });
  expect(revision.status()).toBe(200);
  expect((await revision.json()).retired).toBe(true);
});

test('[AC-2092] a second retire answers 404 and retiring K-021 leaves 6 cards at Soldering', async ({ request }) => {
  await request.post('/api/cards/K-148/retire', { headers: santa });
  const again = await request.post('/api/cards/K-148/retire', { headers: santa });
  expect(again.status()).toBe(404);
  expect(await again.json()).toEqual({ error: 'Card not found' });
  await request.post('/api/cards/K-021/retire', { headers: santa });
  const list = await (await request.get('/api/stations/3/cards', { headers: santa })).json();
  expect(list.count).toBe(6);
  expect(JSON.stringify(list)).not.toContain('K-021');
  expect((await request.get('/api/cards/K-021', { headers: santa })).status()).toBe(404);
});
