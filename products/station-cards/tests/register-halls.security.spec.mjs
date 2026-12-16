import { test, expect } from '@playwright/test';
import { asRole, gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const FORBIDDEN = { error: 'Forbidden' };
const HALL_KEYS = ['icon', 'id', 'name', 'redBell', 'stations', 'yellowBell'];
const TILE_KEYS = ['cards', 'guideSheets', 'hallId', 'id', 'name', 'openNotes', 'redBell', 'responsible', 'workers', 'yellowBell'];

test('[AC-1023] board-changer, anyone and a request without headers get 403 on both hall endpoints', async ({ request }) => {
  for (const headers of [asRole('board-changer'), asRole('anyone'), {}]) {
    for (const path of ['/api/halls', '/api/halls/1']) {
      const response = await request.get(path, { headers });
      expect(response.status()).toBe(403);
      expect(await response.json()).toEqual(FORBIDDEN);
    }
  }
});

test('[AC-1023] hall and station responsible see only hall 1 and get 403 for hall 2', async ({ request }) => {
  for (const role of ['hall-responsible', 'station-responsible']) {
    const headers = asRole(role, { hall: 1 });
    const list = await request.get('/api/halls', { headers });
    expect(list.status()).toBe(200);
    expect((await list.json()).halls.map(h => h.id)).toEqual([1]);
    expect((await request.get('/api/halls/1', { headers })).status()).toBe(200);
    const other = await request.get('/api/halls/2', { headers });
    expect(other.status()).toBe(403);
    expect(await other.json()).toEqual(FORBIDDEN);
    const none = await request.get('/api/halls', { headers: asRole(role, { hall: 99 }) });
    expect(await none.json()).toEqual({ halls: [] });
  }
});

test('[AC-1023] santa and halls administrator see all six halls', async ({ request }) => {
  for (const role of ['santa', 'halls-admin']) {
    const response = await request.get('/api/halls', { headers: asRole(role) });
    expect(response.status()).toBe(200);
    expect((await response.json()).halls.map(h => h.id)).toEqual([1, 2, 3, 4, 5, 6]);
  }
});

test('[AC-1023] hall and station tiles expose only the documented keys', async ({ request }) => {
  const headers = asRole('santa');
  const { halls } = await (await request.get('/api/halls', { headers })).json();
  expect(Object.keys(halls[0]).sort()).toEqual(HALL_KEYS);
  const { stations } = await (await request.get('/api/halls/1', { headers })).json();
  for (const tile of stations) expect(Object.keys(tile).sort()).toEqual(TILE_KEYS);
});

test('[AC-1023] a hall responsible opening hall 2 lands on hall 1 and sees no hall-tile-2', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', '#/halls/2', { hall: 1 });
  await expect(page).toHaveURL(/#\/halls\/1$/);
  await expect(page.getByTestId('station-tile-3')).toBeVisible();
  await expect(page.getByTestId('station-tile-11')).toHaveCount(0);
  await expect(page.getByTestId('hall-tile-2')).toHaveCount(0);
});

test('[AC-1023] hall responsible sees only their own hall tile on the halls page', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', '#/halls', { hall: 1 });
  await expect(page.getByTestId('hall-tile-1')).toHaveCount(1);
  await expect(page.getByTestId('hall-tile-2')).toHaveCount(0);
});

test('[AC-1023] a station responsible opening hall 2 lands on hall 1 and sees no hall 2 content', async ({ page }) => {
  await gotoAs(page, 'station-responsible', '#/halls/2', { hall: 1 });
  await expect(page).toHaveURL(/#\/halls\/1$/);
  await expect(page.getByTestId('station-tile-3')).toBeVisible();
  await expect(page.getByTestId('station-tile-11')).toHaveCount(0);
  await expect(page.getByTestId('hall-tile-2')).toHaveCount(0);
});
