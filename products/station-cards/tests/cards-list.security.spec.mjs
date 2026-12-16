import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole, gotoAs } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const CARD = '/api/cards/K-014';
const LIST = '/api/stations/3/cards';

test('[AC-2013] board-changer, anyone and hall 2 get 403 on both reads', async ({ request }) => {
  for (const headers of [asRole('board-changer'), asRole('anyone'), asRole('hall-responsible', { hall: 2 })]) {
    for (const path of [LIST, CARD]) {
      const res = await request.get(path, { headers });
      expect(res.status(), path).toBe(403);
      expect(await res.json()).toEqual({ error: 'Forbidden' });
    }
  }
});

test('[AC-2013] hall 1 may read Electronics but not Woodcraft', async ({ request }) => {
  const headers = asRole('hall-responsible', { hall: 1 });
  expect((await request.get(LIST, { headers })).status()).toBe(200);
  expect((await request.get(CARD, { headers })).status()).toBe(200);
  const wood = await request.get('/api/stations/12/cards', { headers });
  expect(wood.status()).toBe(403);
  expect(await wood.json()).toEqual({ error: 'Forbidden' });
});

test('[AC-2013] an injection-style code gives 404 and changes no card', async ({ request }) => {
  const headers = asRole('santa');
  const bad = await request.get('/api/cards/K-014%27%20OR%20%271%27%3D%271', { headers });
  expect(bad.status()).toBe(404);
  expect(await bad.json()).toEqual({ error: 'Card not found' });
  const list = await (await request.get(LIST, { headers })).json();
  expect(list.count).toBe(7);
  expect((await (await request.get(CARD, { headers })).json()).code).toBe('K-014');
});

test('[AC-2013] an odd language value is answered as English', async ({ request }) => {
  const res = await request.get('/api/cards/K-014?language=../../x', { headers: asRole('santa') });
  expect(res.status()).toBe(200);
  expect((await res.json()).language).toBe('en');
});

test('[AC-2013] responses carry only the documented keys', async ({ request }) => {
  const headers = asRole('santa');
  const card = await (await request.get(CARD, { headers })).json();
  expect(Object.keys(card).sort()).toEqual(['board', 'code', 'language', 'languages', 'revision', 'station', 'status', 'text', 'title']);
  expect(Object.keys(card.text).sort()).toEqual(['label', 'machineTranslation', 'steps', 'stored', 'title']);
  const list = await (await request.get(LIST, { headers })).json();
  expect(Object.keys(list).sort()).toEqual(['boardOptions', 'boards', 'count', 'languages', 'station']);
  for (const board of list.boards) {
    for (const c of board.cards) expect(Object.keys(c).sort()).toEqual(['code', 'revision', 'status', 'title']);
  }
});

test('[AC-2013] in the browser a hall 2 responsible sees no Electronics card row', async ({ page }) => {
  const denied = page.waitForResponse(r => r.url().includes('/api/stations/3/cards'));
  await gotoAs(page, 'hall-responsible', '#/stations/3/cards', { hall: 2 });
  expect((await denied).status()).toBe(403);
  await expect(page.getByTestId('card-row-K-014')).toHaveCount(0);
});
