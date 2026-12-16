import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const electronicsCounts = async request => {
  const body = await (await request.get('/api/guide/ask-counts', { headers: asRole('santa') })).json();
  const row = body.counts.find(c => c.hall === 'Electronics' && c.month === '2026-12');
  return { new: row.new, repeat: row.repeat };
};

test('[AC-6061] search matches every word in any stored language', async ({ request }) => {
  const rows = [['cable', [1, 2]], ['CABLE drawer', [1]], ['szufladzie', [1]], ['Kable', [1]]];
  for (const [q, ids] of rows) {
    const response = await request.get('/api/stations/4/guide', { params: { q }, headers: asRole('santa') });
    expect(response.status(), q).toBe(200);
    expect((await response.json()).questions.map(item => item.id), q).toEqual(ids);
  }
  const all = await request.get('/api/stations/4/guide', { headers: asRole('santa') });
  expect((await all.json()).questions.map(item => item.id)).toEqual([1, 2, 3, 4, 5, 6]);
});

test('[AC-6062] a search with no match lists nothing', async ({ request }) => {
  const response = await request.get('/api/stations/4/guide', { params: { q: 'after flashing' }, headers: asRole('santa') });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.q).toBe('after flashing');
  expect(body.questions).toEqual([]);
  expect(body.counts).toEqual({ open: 0, closed: 0, printed: 0 });
});

test('[AC-6063] Flashing groups and Polish texts; Lathe is empty', async ({ request }) => {
  const body = await (await request.get('/api/stations/4/guide', { headers: asRole('santa') })).json();
  expect(body.questions.map(item => item.state)).toEqual(['printed', 'printed', 'printed', 'printed', 'closed', 'open']);
  expect(body.counts).toEqual({ open: 1, closed: 1, printed: 4 });
  expect(body.questions[0].checkedByRole).toBe('setup technician');
  expect(body.questions[0].translations.pl).toMatchObject({ question: 'Gdzie leżą zapasowe kable programatora?', kind: 'machine' });
  expect(body.questions[0].translations.pl.answer).toContain('szufladzie');
  expect(body.questions[3].translations.pl.answer).toBe('To pokazuje weteran przy stanowisku. Zawołaj go.');
  expect(body.questions[5].translations.pl.answer).toBeNull();
  const lathe = await (await request.get('/api/stations/11/guide', { headers: asRole('santa') })).json();
  expect(lathe.questions).toEqual([]);
  expect(lathe.counts).toEqual({ open: 0, closed: 0, printed: 0 });
  expect(lathe.binderCount).toBe(0);
});

test('[AC-6071] only printed sheets count as repeat asks', async ({ request }) => {
  const before = await electronicsCounts(request);
  const first = await request.post('/api/stations/4/guide/questions/1/repeat', { headers: asRole('santa') });
  expect(first.status()).toBe(200);
  expect((await first.json()).counted).toBe('repeat');
  const second = await request.post('/api/stations/4/guide/questions/2/repeat', { headers: asRole('santa') });
  expect(second.status()).toBe(200);
  for (const id of [5, 6]) {
    const refused = await request.post(`/api/stations/4/guide/questions/${id}/repeat`, { headers: asRole('santa') });
    expect(refused.status(), `question ${id}`).toBe(409);
    expect(await refused.json()).toEqual({ error: 'Only a printed sheet can be shown as already in the binder.' });
  }
  expect(await electronicsCounts(request)).toEqual({ new: before.new, repeat: before.repeat + 2 });
});

test('[AC-6071] each printed press adds exactly one repeat: 9, 10, 11', async ({ request }) => {
  expect(await electronicsCounts(request)).toEqual({ new: 2, repeat: 9 });
  for (const [id, repeat] of [[1, 10], [2, 11]]) {
    const response = await request.post(`/api/stations/4/guide/questions/${id}/repeat`, { headers: asRole('santa') });
    expect(response.status()).toBe(200);
    expect(await electronicsCounts(request)).toEqual({ new: 2, repeat });
  }
});
