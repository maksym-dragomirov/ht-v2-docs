import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const ADMIN = asRole('halls-admin');
const SANTA = asRole('santa');

test('[AC-1056] adds a hall and santa reads it back with 0 stations', async ({ request }) => {
  const created = await request.post('/api/admin/halls', { headers: ADMIN, data: { name: 'Test hall', icon: 'gear' } });
  expect(created.status()).toBe(201);
  expect(await created.json()).toEqual({ hall: { id: 7, name: 'Test hall', icon: 'gear', retired: false, stations: 0 } });
  const list = await (await request.get('/api/admin/halls', { headers: SANTA })).json();
  expect(list.halls).toHaveLength(7);
  expect(list.halls.find(h => h.id === 7)).toMatchObject({ stations: 0, retired: false });
  const { halls } = await (await request.get('/api/halls', { headers: SANTA })).json();
  expect(halls).toHaveLength(7);
  expect(halls).toContainEqual(expect.objectContaining({ id: 7, name: 'Test hall', stations: 0 }));
});

test('[AC-1056] refuses a duplicate hall name with 409 and accepts an icon edit', async ({ request }) => {
  const duplicate = await request.post('/api/admin/halls', { headers: ADMIN, data: { name: 'Electronics' } });
  expect(duplicate.status()).toBe(409);
  expect(await duplicate.json()).toEqual({ error: 'A hall with this name already exists' });
  const edited = await request.put('/api/admin/halls/1', { headers: ADMIN, data: { icon: 'saw' } });
  expect(edited.status()).toBe(200);
  expect((await edited.json()).hall).toMatchObject({ id: 1, name: 'Electronics', icon: 'saw' });
});

test('[AC-1057] adds a station with no role, assigns role 1, then clears it', async ({ request }) => {
  const created = await request.post('/api/admin/stations', { headers: ADMIN, data: { hallId: 1, name: 'Test bench' } });
  expect(created.status()).toBe(201);
  expect(await created.json()).toEqual({ station: { id: 25, hallId: 1, hall: 'Electronics', name: 'Test bench', responsibleId: null, responsible: null, cards: 0, workers: 0, retired: false } });
  const assigned = await request.put('/api/admin/stations/25', { headers: ADMIN, data: { responsibleId: 1 } });
  expect(await assigned.json()).toMatchObject({ station: { responsibleId: 1, responsible: 'setup technician' } });
  const cleared = await request.put('/api/admin/stations/25', { headers: ADMIN, data: { responsibleId: null } });
  expect(await cleared.json()).toMatchObject({ station: { responsibleId: null, responsible: null } });
  const { stations } = await (await request.get('/api/admin/stations?hallId=1', { headers: SANTA })).json();
  expect(stations.find(s => s.id === 25)).toMatchObject({ cards: 0, responsible: null });
  const register = await (await request.get('/api/halls/1', { headers: SANTA })).json();
  expect(register.stations).toContainEqual(expect.objectContaining({ id: 25, cards: 0, responsible: null }));
});

test('[AC-1058] refuses to retire a station with cards and a hall with stations', async ({ request }) => {
  const cases = [
    ['/api/admin/stations/3', 'This station still has 7 cards. Retire or move them first.'],
    ['/api/admin/stations/10', 'This station still has 1 card. Retire or move it first.'],
    ['/api/admin/halls/1', 'This hall still has 9 stations. Retire them first.']
  ];
  for (const [path, error] of cases) {
    await test.step(path, async () => {
      const response = await request.delete(path, { headers: ADMIN });
      expect(response.status()).toBe(409);
      expect(await response.json()).toEqual({ error });
    });
  }
  const { stations } = await (await request.get('/api/admin/stations', { headers: SANTA })).json();
  for (const id of [3, 10]) expect(stations).toContainEqual(expect.objectContaining({ id, retired: false }));
  const { halls } = await (await request.get('/api/admin/halls', { headers: SANTA })).json();
  expect(halls).toContainEqual(expect.objectContaining({ id: 1, stations: 9, retired: false }));
});

test('[AC-1058] retires an empty station, hides it from the register and restores it', async ({ request }) => {
  await request.post('/api/admin/stations', { headers: ADMIN, data: { hallId: 1, name: 'Test bench' } });
  const retired = await request.delete('/api/admin/stations/25', { headers: ADMIN });
  expect(retired.status()).toBe(200);
  expect(await retired.json()).toMatchObject({ station: { id: 25, retired: true } });
  const hall = async () => (await request.get('/api/halls/1', { headers: SANTA })).json();
  expect((await hall()).stations).not.toContainEqual(expect.objectContaining({ id: 25 }));
  expect((await request.get('/api/stations/25', { headers: SANTA })).status()).toBe(404);
  const restored = await request.put('/api/admin/stations/25', { headers: ADMIN, data: { retired: false } });
  expect(restored.status()).toBe(200);
  expect(await restored.json()).toMatchObject({ station: { id: 25, retired: false } });
  expect((await hall()).stations).toContainEqual(expect.objectContaining({ id: 25 }));
});

test('[AC-1058] restoring a station of a retired hall is refused with 409', async ({ request }) => {
  const hall = await (await request.post('/api/admin/halls', { headers: ADMIN, data: { name: 'Test hall' } })).json();
  const hallId = hall.hall.id;
  const station = await (await request.post('/api/admin/stations', { headers: ADMIN, data: { hallId, name: 'Test bench' } })).json();
  const stationId = station.station.id;
  expect((await request.delete(`/api/admin/stations/${stationId}`, { headers: ADMIN })).status()).toBe(200);
  expect((await request.delete(`/api/admin/halls/${hallId}`, { headers: ADMIN })).status()).toBe(200);
  const response = await request.put(`/api/admin/stations/${stationId}`, { headers: ADMIN, data: { retired: false } });
  expect(response.status()).toBe(409);
  expect(await response.json()).toEqual({ error: 'Restore its hall first.' });
});
