import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const EN_STEPS = ['Check the board marking: rev D has two dots', 'Check the connector orientation: key on the left', 'Compare the result with the sample'];
const PL_STEPS = ['Sprawdź oznaczenie płytki: rev D ma dwie kropki', 'Sprawdź orientację złącza: klucz po lewej', 'Porównaj wynik ze wzorem'];
const MACHINE = 'Machine translation of the English. Not checked by a person.';

test('[AC-2011] station 3 lists EL-01, EL-02, EL-03 with seven cards', async ({ request }) => {
  const res = await request.get('/api/stations/3/cards', { headers: asRole('santa') });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.station).toEqual({ id: 3, name: 'Soldering', hallId: 1, hall: 'Electronics' });
  expect(body.count).toBe(7);
  expect(body.boardOptions).toHaveLength(14);
  expect(body.boards.map(b => b.code)).toEqual(['EL-01', 'EL-02', 'EL-03']);
  expect(body.boards.map(b => b.cards.map(c => c.code))).toEqual([
    ['K-014', 'K-015'], ['K-021'], ['K-112', 'K-113', 'K-114', 'K-115'],
  ]);
  expect(body.boards[0].cards[1]).toEqual({ code: 'K-015', title: 'Inspect the joints', revision: 2, status: 'needs_replacement' });
  expect(body.boards[1].cards[0].status).toBe('needs_update');
});

test('[AC-2011] station 12 lists its one Woodcraft card on WC-01', async ({ request }) => {
  const body = await (await request.get('/api/stations/12/cards', { headers: asRole('santa') })).json();
  expect(body.count).toBe(1);
  expect(body.boards.map(b => b.code)).toEqual(['WC-01']);
  expect(body.boards[0].cards.map(c => c.code)).toEqual(['K-148']);
  expect(body.boards[0].cards[0].title).toBe('Sandpaper grit');
});

test('[AC-2012] unknown card, unknown and non-numeric station answer 404', async ({ request }) => {
  const headers = asRole('santa');
  for (const [path, message] of [
    ['/api/cards/K-999', 'Card not found'],
    ['/api/stations/999/cards', 'Station not found'],
    ['/api/stations/abc/cards', 'Station not found'],
  ]) {
    const res = await request.get(path, { headers });
    expect(res.status(), path).toBe(404);
    expect(await res.json()).toEqual({ error: message });
  }
});

test('[AC-2021] K-014 Polish text; fr, no language and an odd code give English', async ({ request }) => {
  const headers = asRole('santa');
  const pl = await (await request.get('/api/cards/K-014?language=pl', { headers })).json();
  expect(pl.language).toBe('pl');
  expect(pl.languages.map(l => l.code)).toEqual(['en', 'pl', 'uk']);
  expect(pl.text).toEqual({ title: 'Lutowanie złącza', steps: PL_STEPS, stored: true, machineTranslation: false, label: null });
  for (const path of ['/api/cards/K-014?language=fr', '/api/cards/K-014', '/api/cards/K-014?language=../../x']) {
    const body = await (await request.get(path, { headers })).json();
    expect(body.language, path).toBe('en');
    expect(body.text, path).toEqual({ title: 'Solder the connector', steps: EN_STEPS, stored: true, machineTranslation: false, label: null });
  }
});

test('[AC-2022] station 1 offers fr; K-100 fr is a labelled English copy, pl is stored', async ({ request }) => {
  const headers = asRole('santa');
  const en = await (await request.get('/api/cards/K-100?language=en', { headers })).json();
  const fr = await (await request.get('/api/cards/K-100?language=fr', { headers })).json();
  expect(fr.language).toBe('fr');
  expect(fr.languages.map(l => l.code)).toEqual(['en', 'pl', 'uk', 'fr']);
  expect(fr.text).toEqual({ title: en.text.title, steps: en.text.steps, stored: false, machineTranslation: true, label: MACHINE });
  const pl = await (await request.get('/api/cards/K-100?language=pl', { headers })).json();
  expect(pl.text.stored).toBe(true);
  expect(pl.text.machineTranslation).toBe(false);
  expect(pl.text.label).toBeNull();
});
