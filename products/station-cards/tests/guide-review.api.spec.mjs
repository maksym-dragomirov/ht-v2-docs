import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

const talkUrl = '/api/stations/4/guide/review/talk';
const readReview = async (request, stationId = 4) =>
  (await request.get(`/api/stations/${stationId}/guide/review`, { headers: asRole('santa') })).json();

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test('[AC-6101] saves one talk per station and refuses an empty one', async ({ request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const talk = { changed: 'The programmer was replaced.', missing: '', wrong: '' };
  const saved = await request.put(talkUrl, { headers: asRole('santa'), data: talk });
  expect(saved.status()).toBe(200);
  expect(await saved.json()).toEqual({ season: '2026', talk, message: 'Talk saved.' });
  const stored = await readReview(request);
  expect(stored.season).toBe('2026');
  expect(stored.talk).toEqual(talk);
  const empty = await request.put(talkUrl, { headers: asRole('santa'), data: { changed: '', missing: '  ', wrong: '' } });
  expect(empty.status()).toBe(400);
  expect(await empty.json()).toEqual({ error: `Write down at least one of the veteran's answers.` });
  expect((await readReview(request)).talk).toEqual(talk);
});

test('[AC-6102] a second save replaces the first and leaves other stations alone', async ({ request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const put = (stationId, data) =>
    request.put(`/api/stations/${stationId}/guide/review/talk`, { headers: asRole('santa'), data });
  await put(4, { missing: 'first missing' });
  await put(3, { changed: 'soldering talk' });
  expect((await put(4, { changed: 'second' })).status()).toBe(200);
  expect((await readReview(request)).talk).toEqual({ changed: 'second', missing: '', wrong: '' });
  expect((await readReview(request, 3)).talk).toEqual({ changed: 'soldering talk', missing: '', wrong: '' });
  await freezeClock(request, '2027-01-10T09:00:00Z');
  expect((await readReview(request)).season).toBe('2026');
  await put(4, { wrong: 'third' });
  expect((await readReview(request)).talk).toEqual({ changed: '', missing: '', wrong: 'third' });
});

test('[AC-6103] refuses a name, shift or time and stores nothing', async ({ request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const before = (await readReview(request)).talk;
  for (const data of [{ changed: 'Ask veteran Halvard' }, { wrong: 'on the night shift' }]) {
    const response = await request.put(talkUrl, { headers: asRole('santa'), data });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'Remove the name, shift or time: the guide must not point at anyone.' });
  }
  expect((await readReview(request)).talk).toEqual(before);
});

test('[AC-6103] an unknown station is 404 on read and write', async ({ request }) => {
  const read = await request.get('/api/stations/999/guide/review', { headers: asRole('santa') });
  expect(read.status()).toBe(404);
  expect(await read.json()).toEqual({ error: 'Station not found' });
  const write = await request.put('/api/stations/999/guide/review/talk', { headers: asRole('santa'), data: { changed: 'x' } });
  expect(write.status()).toBe(404);
  expect(await write.json()).toEqual({ error: 'Station not found' });
});

test('[AC-6111] confirms a printed sheet and refuses an open one', async ({ request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const confirmed = await request.post('/api/stations/4/guide/questions/1/confirm', { headers: asRole('santa') });
  expect(confirmed.status()).toBe(200);
  const body = await confirmed.json();
  expect(body.question).toMatchObject({ id: 1, state: 'printed', checkedAt: '2026-12-15' });
  expect(body.message).toBe(`"${body.question.question}": confirmed, new check date 2026-12-15.`);
  const open6 = (await readReview(request)).rows.find(r => r.id === 6);
  const refused = await request.post('/api/stations/4/guide/questions/6/confirm', { headers: asRole('santa') });
  expect(refused.status()).toBe(409);
  expect(await refused.json()).toEqual({ error: 'An open question has no answer to confirm.' });
  const rows = (await readReview(request)).rows;
  expect(rows.find(r => r.id === 1).checkedAt).toBe('2026-12-15');
  expect(rows.find(r => r.id === 6)).toEqual(open6);
});

test('[AC-6112] delete needs confirm=yes and refuses foreign or unknown questions', async ({ request }) => {
  const headers = asRole('santa');
  const del = (id, query = '') => request.delete(`/api/stations/4/guide/questions/${id}${query}`, { headers });
  const ids = async () => (await readReview(request)).rows.map(r => r.id);
  const all = await ids();
  const refused = await del(3);
  expect(refused.status()).toBe(400);
  expect(await refused.json()).toEqual({ error: 'Press Remove for good to confirm.' });
  expect(await ids()).toEqual(all);
  const removed = await del(3, '?confirm=yes');
  expect(removed.status()).toBe(200);
  expect(await removed.json()).toEqual({ removed: 3, message: '"May I change the firmware version myself?" is removed from the binder. It will not be in the next print.' });
  expect((await del(6, '?confirm=yes')).status()).toBe(200);
  expect(await ids()).toEqual(all.filter(id => id !== 3 && id !== 6));
  const foreign = await del(13, '?confirm=yes');
  expect(foreign.status()).toBe(404);
  expect(await foreign.json()).toEqual({ error: 'Question not found' });
  expect((await del(9999, '?confirm=yes')).status()).toBe(404);
  expect((await readReview(request, 3)).rows.map(r => r.id)).toContain(13);
});
