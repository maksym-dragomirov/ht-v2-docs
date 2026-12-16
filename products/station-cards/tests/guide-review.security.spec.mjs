import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

const talkUrl = '/api/stations/4/guide/review/talk';
const reviewUrl = '/api/stations/4/guide/review';
const callers = {
  'board-changer': () => asRole('board-changer'),
  anyone: () => asRole('anyone'),
  'hall-responsible of hall 2': () => asRole('hall-responsible', { hall: 2 }),
};

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

for (const [who, headersFor] of Object.entries(callers)) {
  test(`[AC-6103] ${who} is refused both talk routes and changes nothing`, async ({ request }) => {
    const santa = asRole('santa');
    const baseline = (await (await request.get(reviewUrl, { headers: santa })).json()).talk;
    const read = await request.get(reviewUrl, { headers: headersFor() });
    expect(read.status()).toBe(403);
    expect(await read.json()).toEqual({ error: 'Forbidden' });
    const write = await request.put(talkUrl, { headers: headersFor(), data: { changed: 'The programmer was replaced.' } });
    expect(write.status()).toBe(403);
    expect(await write.json()).toEqual({ error: 'Forbidden' });
    expect((await (await request.get(reviewUrl, { headers: santa })).json()).talk).toEqual(baseline);
  });
}

test('[AC-6103] the saved talk response carries no author, asker, shift or time', async ({ request }) => {
  const response = await request.put(talkUrl, { headers: asRole('santa'), data: { changed: 'The programmer was replaced.' } });
  const body = await response.json();
  expect(Object.keys(body).sort()).toEqual(['message', 'season', 'talk']);
  expect(Object.keys(body.talk).sort()).toEqual(['changed', 'missing', 'wrong']);
  expect(JSON.stringify(body)).not.toMatch(/author|asker|shift|time|role|hall/i);
});


const destructiveCallers = {
  'board-changer': () => asRole('board-changer'),
  anyone: () => asRole('anyone'),
  'hall-responsible of hall 2': () => asRole('hall-responsible', { hall: 2 }),
};

test('[AC-6112] other callers cannot confirm or delete a sheet and nothing changes', async ({ request }) => {
  const santa = asRole('santa');
  const before = (await (await request.get(reviewUrl, { headers: santa })).json()).rows;
  for (const headersFor of Object.values(destructiveCallers)) {
    const confirm = await request.post('/api/stations/4/guide/questions/1/confirm', { headers: headersFor() });
    expect(confirm.status()).toBe(403);
    expect(await confirm.json()).toEqual({ error: 'Forbidden' });
    const removal = await request.delete('/api/stations/4/guide/questions/3?confirm=yes', { headers: headersFor() });
    expect(removal.status()).toBe(403);
    expect(await removal.json()).toEqual({ error: 'Forbidden' });
  }
  const after = (await (await request.get(reviewUrl, { headers: santa })).json()).rows;
  expect(after).toEqual(before);
  expect(after.find(r => r.id === 3)?.checkedAt).toBe(before.find(r => r.id === 3)?.checkedAt);
});

test('[AC-6103] non-string and oversized talk fields are refused and leave the stored talk unchanged', async ({ request }) => {
  const headers = asRole('santa');
  const put = data => request.put(talkUrl, { headers, data });
  const stored = async () => (await (await request.get(reviewUrl, { headers })).json()).talk;
  expect((await put({ changed: 'x'.repeat(1000) })).status()).toBe(200);
  const baseline = { changed: 'x'.repeat(1000), missing: '', wrong: '' };
  expect(await stored()).toEqual(baseline);
  const long = 'Each answer may have at most 1000 characters.';
  const cases = [
    [{ changed: 5 }, 'Invalid text.'],
    [{ missing: ['text'] }, 'Invalid text.'],
    [{ wrong: { a: 1 } }, 'Invalid text.'],
    [{ changed: 'x'.repeat(1001) }, long],
    [{ missing: 'x'.repeat(1001) }, long],
    [{ wrong: 'x'.repeat(1001) }, long],
  ];
  for (const [data, error] of cases) {
    const response = await put(data);
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error });
    expect(await stored()).toEqual(baseline);
  }
});
