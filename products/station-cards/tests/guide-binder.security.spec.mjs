import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const countOf = async request => {
  const body = await (await request.get('/api/guide/ask-counts', { headers: asRole('santa') })).json();
  const row = body.counts.find(c => c.hall === 'Electronics' && c.month === '2026-12');
  return { new: row.new, repeat: row.repeat };
};

const keysDeep = v => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...keysDeep(x)]) : []);

test('[AC-6072] denied roles get 403 and change nothing', async ({ request }) => {
  const before = await countOf(request);
  const denied = [['board-changer', {}], ['anyone', {}], ['hall-responsible', { hall: 2 }]];
  for (const [role, options] of denied) {
    const headers = asRole(role, options);
    const read = await request.get('/api/stations/4/guide', { headers });
    expect(read.status(), role).toBe(403);
    expect(await read.json()).toEqual({ error: 'Forbidden' });
    const write = await request.post('/api/stations/4/guide/questions/1/repeat', { headers });
    expect(write.status(), role).toBe(403);
    expect(await write.json()).toEqual({ error: 'Forbidden' });
  }
  expect(await countOf(request)).toEqual(before);
});

test('[AC-6072] halls-admin cannot read ask counts', async ({ request }) => {
  const response = await request.get('/api/guide/ask-counts', { headers: asRole('halls-admin') });
  expect(response.status()).toBe(403);
  expect(await response.json()).toEqual({ error: 'Forbidden' });
});

test('[AC-6072] another station question is 404 and not counted', async ({ request }) => {
  const before = await countOf(request);
  const response = await request.post('/api/stations/11/guide/questions/1/repeat', { headers: asRole('santa') });
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual({ error: 'Question not found' });
  expect(await countOf(request)).toEqual(before);
});

test('[AC-6072] repeat answer has exactly the agreed keys', async ({ request }) => {
  const response = await request.post('/api/stations/4/guide/questions/1/repeat', { headers: asRole('santa') });
  const body = await response.json();
  expect(Object.keys(body).sort()).toEqual(['counted', 'message', 'sheet']);
  expect(Object.keys(body.sheet).sort()).toEqual(['id', 'question', 'topic']);
  expect(body.sheet).toEqual({ id: 1, topic: 'Places and materials', question: 'Where are the spare programmer cables?' });
});

test('[AC-6072] list and repeat carry no author, asker, shift or time', async ({ request }) => {
  const list = await request.get('/api/stations/4/guide', { headers: asRole('santa') });
  const repeat = await request.post('/api/stations/4/guide/questions/1/repeat', { headers: asRole('santa') });
  const banned = /author|asker|shift|time/i;
  for (const response of [list, repeat]) {
    expect(keysDeep(await response.json()).filter(k => banned.test(k))).toEqual([]);
  }
});

test('[AC-6072] list and station carry exactly the agreed keys', async ({ request }) => {
  const body = await (await request.get('/api/stations/4/guide', { headers: asRole('santa') })).json();
  expect(Object.keys(body).sort()).toEqual(['binderCount', 'counts', 'languages', 'q', 'questions', 'station', 'topics']);
  expect(Object.keys(body.station).sort()).toEqual(['hall', 'hallId', 'id', 'name', 'responsible']);
  expect(Object.keys(body.counts).sort()).toEqual(['closed', 'open', 'printed']);
  const codes = body.languages.filter(l => l.code !== 'en').map(l => l.code);
  for (const item of body.questions) {
    expect(Object.keys(item).sort()).toEqual(['answer', 'checkedAt', 'checkedByRole', 'id', 'printedAt', 'question', 'state', 'stationId', 'topic', 'translations']);
    expect(Object.keys(item.translations).sort()).toEqual(codes.slice().sort());
    for (const code of codes) expect(Object.keys(item.translations[code]).sort()).toEqual(['answer', 'kind', 'question']);
  }
});

test('[AC-6072] the hall 1 responsible can read station 4 and count a repeat', async ({ request }) => {
  const headers = asRole('hall-responsible', { hall: 1 });
  const before = await countOf(request);
  const read = await request.get('/api/stations/4/guide', { headers });
  expect(read.status()).toBe(200);
  const write = await request.post('/api/stations/4/guide/questions/1/repeat', { headers });
  expect(write.status()).toBe(200);
  expect((await write.json()).counted).toBe('repeat');
  expect(await countOf(request)).toEqual({ new: before.new, repeat: before.repeat + 1 });
});
