import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const FORBIDDEN = { error: 'Forbidden' };
async function languagesOf(request, id) {
  const body = await (await request.get(`/api/stations/${id}`, { headers: asRole('halls-admin') })).json();
  return body.station.languages.map(l => l.code);
}

test('[AC-1043] board-changer and anyone are refused on read and write', async ({ request }) => {
  const before = await languagesOf(request, 3);
  for (const role of ['board-changer', 'anyone']) {
    const get = await request.get('/api/stations/3', { headers: asRole(role) });
    expect(get.status(), role).toBe(403);
    expect(await get.json()).toEqual(FORBIDDEN);
    const set = await request.put('/api/stations/3/languages', { headers: asRole(role), data: { languages: ['fr'] } });
    expect(set.status(), role).toBe(403);
    expect(await set.json()).toEqual(FORBIDDEN);
  }
  expect(await languagesOf(request, 3)).toEqual(before);
});

test('[AC-1043] hall and station responsible read only their own hall and never write', async ({ request }) => {
  const before = await languagesOf(request, 3);
  for (const role of ['hall-responsible', 'station-responsible']) {
    const headers = asRole(role, { hall: 1 });
    expect((await request.get('/api/stations/3', { headers })).status(), role).toBe(200);
    const other = await request.get('/api/stations/10', { headers });
    expect(other.status(), role).toBe(403);
    expect(await other.json()).toEqual(FORBIDDEN);
    const own = await request.put('/api/stations/3/languages', { headers, data: { languages: ['fr'] } });
    expect(own.status(), role).toBe(403);
    expect(await own.json()).toEqual(FORBIDDEN);
  }
  expect(await languagesOf(request, 3)).toEqual(before);
});

test('[AC-1043] a hall-limited role with no hall header is refused', async ({ request }) => {
  for (const role of ['hall-responsible', 'station-responsible']) {
    const res = await request.get('/api/stations/3', { headers: asRole(role) });
    expect(res.status(), role).toBe(403);
    expect(await res.json()).toEqual(FORBIDDEN);
  }
});

test('[AC-1043] halls-admin and santa may set languages; no who or when comes back', async ({ request }) => {
  for (const role of ['halls-admin', 'santa']) {
    const res = await request.put('/api/stations/3/languages', { headers: asRole(role), data: { languages: ['fr'] } });
    expect(res.status(), role).toBe(200);
    const body = await res.json();
    expect(JSON.stringify(body)).not.toMatch(/author|updated|changed|timestamp/i);
  }
  expect(await languagesOf(request, 3)).toEqual(['en', 'fr']);
});

test('[AC-1043] refused language bodies answer 400 and change nothing', async ({ request }) => {
  const headers = asRole('halls-admin');
  const before = await languagesOf(request, 3);
  const bad = [
    [{ languages: 'pl' }, 'languages must be a list of language codes'],
    [{}, 'languages must be a list of language codes'],
    [{ languages: ['en'] }, 'English is always included'],
    [{ languages: ['xx'] }, 'Unknown language: xx'],
    [{ languages: [1] }, 'languages must be a list of language codes'],
    [{ languages: [], author: 'x' }, 'Unknown field: author']
  ];
  for (const [data, message] of bad) {
    const res = await request.put('/api/stations/3/languages', { headers, data });
    expect(res.status(), message).toBe(400);
    expect(await res.json()).toEqual({ error: message });
  }
  expect(await languagesOf(request, 3)).toEqual(before);
});

test('[AC-1043] unknown or non-numeric station ids answer 404', async ({ request }) => {
  const headers = asRole('halls-admin');
  for (const id of ['999', 'abc']) {
    const res = await request.get(`/api/stations/${id}`, { headers });
    expect(res.status(), id).toBe(404);
    expect(await res.json()).toEqual({ error: 'Station not found' });
  }
  const put = await request.put('/api/stations/999/languages', { headers, data: { languages: ['fr'] } });
  expect(put.status()).toBe(404);
  expect(await put.json()).toEqual({ error: 'Station not found' });
});
