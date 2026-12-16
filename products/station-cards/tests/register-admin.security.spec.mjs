import { test, expect } from '@playwright/test';
import { asRole, gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const ADMIN = asRole('halls-admin');
const SCOPED = ['hall-responsible', 'station-responsible'];
const DENIED = ['board-changer', 'anyone', 'hall-responsible', 'station-responsible'];
const ROUTES = [
  ['GET', '/api/admin/halls'],
  ['POST', '/api/admin/halls', { name: 'Sec hall' }],
  ['PUT', '/api/admin/halls/1', { icon: 'saw' }],
  ['DELETE', '/api/admin/halls/1'],
  ['GET', '/api/admin/stations'],
  ['POST', '/api/admin/stations', { hallId: 1, name: 'Sec bench' }],
  ['PUT', '/api/admin/stations/3', { name: 'Sec' }],
  ['DELETE', '/api/admin/stations/3']
];
const REFUSED = [
  ['empty hall name', ['POST', '/api/admin/halls', { name: '' }], 400, 'Hall name is required'],
  ['61-character hall name', ['POST', '/api/admin/halls', { name: 'X'.repeat(61) }], 400, 'Hall name must be at most 60 characters'],
  ['unknown hall field', ['POST', '/api/admin/halls', { name: 'X', author: 'a' }], 400, 'Unknown field: author'],
  ['unknown icon', ['POST', '/api/admin/halls', { name: 'X', icon: 'zzz' }], 400, 'Unknown icon'],
  ['duplicate hall name', ['POST', '/api/admin/halls', { name: 'Electronics' }], 409, 'A hall with this name already exists'],
  ['station on unknown hall', ['POST', '/api/admin/stations', { hallId: 99, name: 'X' }], 400, 'Unknown hall'],
  ['unknown responsible role', ['POST', '/api/admin/stations', { hallId: 1, name: 'Test bench', responsibleId: 99 }], 400, 'Unknown responsible role'],
  ['duplicate station name', ['POST', '/api/admin/stations', { hallId: 1, name: 'Soldering' }], 409, 'This hall already has a station with this name'],
  ['hallId on station PUT', ['PUT', '/api/admin/stations/3', { hallId: 2 }], 400, 'Unknown field: hallId'],
  ['non-numeric hall filter', ['GET', '/api/admin/stations?hallId=abc'], 400, 'Invalid hall'],
  ['non-numeric hall id', ['PUT', '/api/admin/halls/abc', { name: 'X' }], 404, 'Hall not found'],
  ['unknown station id', ['PUT', '/api/admin/stations/999', { name: 'X' }], 404, 'Station not found']
];

const send = (request, [method, path, data], headers) => request.fetch(path, { method, headers, data });

async function snapshot(request) {
  const halls = await (await request.get('/api/admin/halls', { headers: ADMIN })).json();
  const stations = await (await request.get('/api/admin/stations', { headers: ADMIN })).json();
  return { halls, stations };
}

test('[AC-1059] board-changer, anyone and both responsibles get 403 on every route and change nothing', async ({ request }) => {
  const before = await snapshot(request);
  for (const role of DENIED) {
    const headers = asRole(role, { hall: SCOPED.includes(role) ? 1 : undefined });
    for (const route of ROUTES) {
      await test.step(`${role} ${route[0]} ${route[1]}`, async () => {
        const response = await send(request, route, headers);
        expect(response.status()).toBe(403);
        expect(await response.json()).toEqual({ error: 'Forbidden' });
      });
    }
  }
  expect(await snapshot(request)).toEqual(before);
});

test('[AC-1059] refused inputs are answered with their error and store nothing', async ({ request }) => {
  const before = await snapshot(request);
  for (const [label, route, status, error] of REFUSED) {
    await test.step(label, async () => {
      const response = await send(request, route, ADMIN);
      expect(response.status()).toBe(status);
      expect(await response.json()).toEqual({ error });
    });
  }
  expect(await snapshot(request)).toEqual(before);
});

test('[AC-1059] a station on a retired hall is refused as Unknown hall', async ({ request }) => {
  const hall = await (await request.post('/api/admin/halls', { headers: ADMIN, data: { name: 'Empty hall' } })).json();
  const hallId = hall.hall.id;
  expect((await request.delete(`/api/admin/halls/${hallId}`, { headers: ADMIN })).status()).toBe(200);
  const before = await snapshot(request);
  const response = await request.post('/api/admin/stations', { headers: ADMIN, data: { hallId, name: 'X' } });
  expect(response.status()).toBe(400);
  expect(await response.json()).toEqual({ error: 'Unknown hall' });
  expect(await snapshot(request)).toEqual(before);
});

test('[AC-1059] administrators have an Admin link and hall responsibles are redirected', async ({ page }) => {
  for (const role of ['santa', 'halls-admin']) {
    await gotoAs(page, role, '#/halls');
    await expect(page.getByTestId('nav-admin')).toBeVisible();
  }
  await gotoAs(page, 'hall-responsible', '#/admin', { hall: 1 });
  await expect(page).toHaveURL(/#\/halls\/1$/);
  await expect(page.getByTestId('nav-admin')).toHaveCount(0);
  await expect(page.getByTestId('page-admin')).toHaveCount(0);
});

test('[AC-1059] responses carry exactly the documented keys with no actor, author or time', async ({ request }) => {
  const hall = await (await request.post('/api/admin/halls', { headers: ADMIN, data: { name: 'Key check' } })).json();
  expect(Object.keys(hall.hall).sort()).toEqual(['icon', 'id', 'name', 'retired', 'stations']);
  const station = await (await request.post('/api/admin/stations', { headers: ADMIN, data: { hallId: 1, name: 'Key check' } })).json();
  expect(Object.keys(station.station).sort()).toEqual(['cards', 'hall', 'hallId', 'id', 'name', 'responsible', 'responsibleId', 'retired', 'workers']);
  expect(JSON.stringify([hall, station])).not.toMatch(/author|actor|created|updated|time/i);
});
