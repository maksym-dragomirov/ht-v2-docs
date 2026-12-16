import { test, expect } from '@playwright/test';
import { resetDb, asRole } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const ALLOWED = [['santa'], ['halls-admin'], ['hall-responsible', 1], ['station-responsible', 1]];
const DENIED = [['hall-responsible', 2], ['station-responsible', 2], ['board-changer'], ['anyone']];
const headers = ([role, hall]) => asRole(role, { hall });

test('[AC-5043] only allowed roles read station 7 notes', async ({ request }) => {
  for (const row of ALLOWED) {
    const r = await request.get('/api/stations/7/notes', { headers: headers(row) });
    expect({ role: row[0], status: r.status() }).toEqual({ role: row[0], status: 200 });
  }
  for (const row of DENIED) {
    const r = await request.get('/api/stations/7/notes', { headers: headers(row) });
    expect({ role: row[0], status: r.status() }).toEqual({ role: row[0], status: 403 });
    expect(await r.json()).toEqual({ error: 'Forbidden' });
  }
});

test('[AC-5043] only allowed roles mark note 2 dealt with, and a denial leaves it open', async ({ request }) => {
  for (const row of DENIED) {
    const r = await request.post('/api/notes/2/dealt-with', { headers: headers(row) });
    expect({ role: row[0], status: r.status() }).toEqual({ role: row[0], status: 403 });
    expect(await r.json()).toEqual({ error: 'Forbidden' });
  }
  const open = await (await request.get('/api/stations/7/notes', { headers: asRole('santa') })).json();
  expect(open.notes.find(n => n.id === 2).handled).toBe(false);
  for (const row of ALLOWED) {
    const r = await request.post('/api/notes/2/dealt-with', { headers: headers(row) });
    expect({ role: row[0], status: r.status() }).toEqual({ role: row[0], status: 200 });
    expect(await r.json()).toEqual({ id: 2, handled: true });
  }
});

test('[AC-5043] unknown station and note ids answer 404 with the named message', async ({ request }) => {
  for (const id of ['9999', 'abc']) {
    const r = await request.get(`/api/stations/${id}/notes`, { headers: asRole('santa') });
    expect({ id, status: r.status() }).toEqual({ id, status: 404 });
    expect(await r.json()).toEqual({ error: 'Station not found' });
  }
  const note = await request.post('/api/notes/9999/dealt-with', { headers: asRole('santa') });
  expect(note.status()).toBe(404);
  expect(await note.json()).toEqual({ error: 'Note not found' });
});

test('[AC-5043] no route reopens or edits a note', async ({ request }) => {
  const attempts = [
    ['PATCH', '/api/notes/2', { handled: false }],
    ['PUT', '/api/notes/2', { handled: false }],
    ['DELETE', '/api/notes/2'],
    ['POST', '/api/notes/4/reopen']
  ];
  for (const [method, path, data] of attempts) {
    const r = await request.fetch(path, { method, headers: asRole('santa'), data });
    expect({ method, path, status: r.status() }).toEqual({ method, path, status: 404 });
    expect(await r.json()).toEqual({ error: 'Not found' });
  }
  const hall1 = await (await request.get('/api/stations/7/notes', { headers: asRole('santa') })).json();
  expect(hall1.notes.find(n => n.id === 2).handled).toBe(false);
  const cutting = await (await request.get('/api/stations/10/notes', { headers: asRole('santa') })).json();
  expect(cutting.notes.find(n => n.id === 4).handled).toBe(true);
});

test('[AC-5043] dealt-with is one way and returns no author or time', async ({ request }) => {
  for (let i = 0; i < 2; i++) {
    const r = await request.post('/api/notes/4/dealt-with', { headers: asRole('santa') });
    expect(r.status()).toBe(200);
    expect(await r.json()).toEqual({ id: 4, handled: true });
  }
  const r = await request.get('/api/stations/10/notes', { headers: asRole('santa') });
  expect(r.status()).toBe(200);
  const body = await r.json();
  expect(Object.keys(body).sort()).toEqual(['notes', 'offerReason', 'offered', 'openCount', 'responsible', 'station']);
  for (const n of body.notes) {
    expect(Object.keys(n).sort()).toEqual(['code', 'handled', 'id', 'month', 'text', 'title']);
    expect(n.month).toMatch(/^\d{4}-\d{2}$/);
  }
  expect(body.notes.find(n => n.id === 4).handled).toBe(true);
});
