import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

const admin = { headers: asRole('halls-admin') };
const TITLE = 'A role is a job title, not a person: use letters, spaces and hyphens only';
const CODE = 'Board code looks like EL-01: 2 to 4 capital letters, a hyphen and 2 or 3 digits';
const idOf = async (request, code) => (await (await request.get('/api/admin/boards', admin)).json()).boards.find(b => b.code === code).id;

test.beforeEach(({ request }) => resetDb(request));

test('[AC-1051] adds TT-01, renames it and lists it', async ({ request }) => {
  const created = await request.post('/api/admin/boards', { ...admin, data: { code: 'TT-01', name: 'Test' } });
  expect(created.status()).toBe(201);
  expect(await created.json()).toEqual({ board: { id: 15, code: 'TT-01', name: 'Test', retired: false, cards: 0 } });
  const renamed = await request.put('/api/admin/boards/15', { ...admin, data: { name: 'Renamed' } });
  expect(renamed.status()).toBe(200);
  expect((await renamed.json()).board.name).toBe('Renamed');
  const { boards } = await (await request.get('/api/admin/boards', admin)).json();
  expect(boards.find(b => b.code === 'TT-01').name).toBe('Renamed');
});

test('[AC-1051] refuses a second TT-01 and malformed codes and names', async ({ request }) => {
  await request.post('/api/admin/boards', { ...admin, data: { code: 'TT-01', name: 'Test' } });
  const dup = await request.post('/api/admin/boards', { ...admin, data: { code: 'TT-01', name: 'Test' } });
  expect(dup.status()).toBe(409);
  expect(await dup.json()).toEqual({ error: 'A board with this code already exists' });
  const cases = [
    [{ code: 'el-01', name: 'T' }, CODE],
    [{ code: 'EL-1', name: 'T' }, CODE],
    [{ code: 'TT-02', name: '' }, 'Board name is required'],
    [{ code: 'TT-02', name: 'a'.repeat(61) }, 'Board name must be at most 60 characters']
  ];
  for (const [data, error] of cases) {
    const r = await request.post('/api/admin/boards', { ...admin, data });
    expect(r.status(), data.code).toBe(400);
    expect(await r.json()).toEqual({ error });
  }
});

test('[AC-1052] keeps EL-03 and EL-02 active while they still hold cards', async ({ request }) => {
  const busy = await request.delete(`/api/admin/boards/${await idOf(request, 'EL-03')}`, admin);
  expect(busy.status()).toBe(409);
  expect(await busy.json()).toEqual({ error: 'This board still has 19 cards. Retire or move them first.' });
  const one = await request.delete(`/api/admin/boards/${await idOf(request, 'EL-02')}`, admin);
  expect(one.status()).toBe(409);
  expect(await one.json()).toEqual({ error: 'This board still has 1 card. Retire or move it first.' });
  const { boards } = await (await request.get('/api/admin/boards', admin)).json();
  expect(boards.filter(b => ['EL-02', 'EL-03'].includes(b.code)).map(b => b.retired)).toEqual([false, false]);
});

test('[AC-1052] retires an empty board and restores it', async ({ request }) => {
  await request.post('/api/admin/boards', { ...admin, data: { code: 'TT-01', name: 'Test' } });
  const retired = await request.delete('/api/admin/boards/15', admin);
  expect(retired.status()).toBe(200);
  expect((await retired.json()).board.retired).toBe(true);
  const restored = await request.put('/api/admin/boards/15', { ...admin, data: { retired: false } });
  expect(restored.status()).toBe(200);
  expect(await restored.json()).toEqual({ board: { id: 15, code: 'TT-01', name: 'Test', retired: false, cards: 0 } });
});

test('[AC-1053] adds and renames night inspector and refuses non-titles', async ({ request }) => {
  const created = await request.post('/api/admin/roles', { ...admin, data: { name: 'night inspector' } });
  expect(created.status()).toBe(201);
  expect(await created.json()).toEqual({ role: { id: 6, name: 'night inspector', stations: 0 } });
  const renamed = await request.put('/api/admin/roles/6', { ...admin, data: { name: 'night auditor' } });
  expect(renamed.status()).toBe(200);
  expect((await renamed.json()).role.name).toBe('night auditor');
  for (const name of ['anna@elf.pl', 'ELF-1001', 'Role 2']) {
    const r = await request.post('/api/admin/roles', { ...admin, data: { name } });
    expect(r.status(), name).toBe(400);
    expect(await r.json()).toEqual({ error: TITLE });
  }
  const dup = await request.post('/api/admin/roles', { ...admin, data: { name: 'SHIFT LEAD' } });
  expect(dup.status()).toBe(409);
  expect(await dup.json()).toEqual({ error: 'This role already exists' });
});

test('[AC-1054] refuses to delete assigned roles and deletes an unused one', async ({ request }) => {
  const { role } = await (await request.post('/api/admin/roles', { ...admin, data: { name: 'night inspector' } })).json();
  const shift = await request.delete('/api/admin/roles/5', admin);
  expect(shift.status()).toBe(409);
  expect(await shift.json()).toEqual({ error: 'This role is still assigned to 8 stations. Assign them another role first.' });
  const intake = await request.delete('/api/admin/roles/4', admin);
  expect(intake.status()).toBe(409);
  expect(await intake.json()).toEqual({ error: 'This role is still assigned to 1 station. Assign it another role first.' });
  const gone = await request.delete(`/api/admin/roles/${role.id}`, admin);
  expect(gone.status()).toBe(204);
  const names = (await (await request.get('/api/admin/roles', admin)).json()).roles.map(r => r.name);
  expect(names).toEqual(expect.arrayContaining(['shift lead', 'intake technician']));
  expect(names).not.toContain('night inspector');
});
