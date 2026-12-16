import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-1031] station API responsible is the role or null', async ({ request }) => {
  const lathe = await request.get('/api/stations/11', { headers: asRole('santa') });
  expect(lathe.status()).toBe(200);
  expect((await lathe.json()).station.responsible).toBeNull();
  const soldering = await request.get('/api/stations/3', { headers: asRole('santa') });
  expect((await soldering.json()).station.responsible).toBe('setup technician');
});

test('[AC-1032] station 3 counts and bells match the hall list tile', async ({ request }) => {
  const body = await (await request.get('/api/stations/3', { headers: asRole('santa') })).json();
  const hall = await (await request.get('/api/halls/1', { headers: asRole('santa') })).json();
  const tile = hall.stations.find(s => s.id === 3);
  expect(tile).toBeDefined();
  expect(body.station.hallId).toBe(1);
  expect(body.station.openNotes).toBe(1);
  expect(body.station.workers).toBe(3);
  const pick = s => ({ red: s.redBell, yellow: s.yellowBell, notes: s.openNotes, workers: s.workers });
  expect(pick(body.station)).toEqual(pick(tile));
});

test('[AC-1041] halls-admin PUT stores languages and empty means English only', async ({ request }) => {
  const headers = asRole('halls-admin');
  const saved = await request.put('/api/stations/3/languages', { headers, data: { languages: ['pl', 'uk', 'fr'] } });
  expect(saved.status()).toBe(200);
  expect((await saved.json()).languages.map(l => l.code)).toEqual(['en', 'fr', 'pl', 'uk']);
  const read = await request.get('/api/stations/3', { headers });
  expect((await read.json()).station.languages.map(l => l.code)).toEqual(['en', 'fr', 'pl', 'uk']);
  const cleared = await request.put('/api/stations/3/languages', { headers, data: { languages: [] } });
  expect(cleared.status()).toBe(200);
  expect((await cleared.json()).languages.map(l => l.code)).toEqual(['en']);
});

test('[AC-1042] workers are a count only, with no per-worker route or fields', async ({ request }) => {
  const res = await request.get('/api/stations/1', { headers: asRole('santa') });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.station.workers).toBe(4);
  expect(Object.keys(body.station).sort()).toEqual(['cards', 'guideSheets', 'hall', 'hallId', 'id', 'languages', 'name', 'openNotes', 'redBell', 'responsible', 'workers', 'yellowBell']);
  expect(body.station.languages.map(l => l.code)).toEqual(['en', 'fr', 'pl', 'uk']);
  const workers = await request.get('/api/stations/1/workers', { headers: asRole('santa') });
  expect(workers.status()).toBe(404);
  expect(await workers.json()).toEqual({ error: 'Not found' });
});
