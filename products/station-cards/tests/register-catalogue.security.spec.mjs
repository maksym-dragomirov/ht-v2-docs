import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

const admin = { headers: asRole('halls-admin') };
const TITLE = 'A role is a job title, not a person: use letters, spaces and hyphens only';
const denied = [['board-changer'], ['anyone'], ['hall-responsible', 1], ['station-responsible', 1]];
const routes = [
  ['GET', '/api/admin/boards'],
  ['POST', '/api/admin/boards', { code: 'TT-09', name: 'Test' }],
  ['PUT', '/api/admin/boards/3', { name: 'Hacked' }],
  ['DELETE', '/api/admin/boards/3'],
  ['GET', '/api/admin/roles'],
  ['POST', '/api/admin/roles', { name: 'night inspector' }],
  ['PUT', '/api/admin/roles/5', { name: 'Hacked' }],
  ['DELETE', '/api/admin/roles/5']
];
const snapshot = async request => ({
  boards: await (await request.get('/api/admin/boards', admin)).json(),
  roles: await (await request.get('/api/admin/roles', admin)).json()
});

test.beforeEach(({ request }) => resetDb(request));

test('[AC-1055] denies board and role routes to non-admin roles and changes nothing', async ({ request }) => {
  const before = await snapshot(request);
  for (const [role, hall] of denied) {
    for (const [method, path, data] of routes) {
      const r = await request.fetch(path, { method, headers: asRole(role, { hall }), data });
      expect(r.status(), `${role} ${method} ${path}`).toBe(403);
      expect(await r.json()).toEqual({ error: 'Forbidden' });
    }
  }
  expect(await snapshot(request)).toEqual(before);
});

test('[AC-1055] lets halls-admin and santa read and create boards and roles', async ({ request }) => {
  const rows = [['halls-admin', 'TT-01', 'night inspector'], ['santa', 'TT-02', 'night auditor']];
  for (const [role, code, title] of rows) {
    const headers = asRole(role);
    expect((await request.get('/api/admin/boards', { headers })).status()).toBe(200);
    const board = await request.post('/api/admin/boards', { headers, data: { code, name: 'Test' } });
    expect(board.status()).toBe(201);
    const role2 = await request.post('/api/admin/roles', { headers, data: { name: title } });
    expect(role2.status()).toBe(201);
  }
});

test('[AC-1055] stores nothing for unknown, missing or malformed input', async ({ request }) => {
  const before = await snapshot(request);
  const bad = [
    ['POST', '/api/admin/boards', { code: 'TT-02', name: 'T', author: 'x' }, 400, 'Unknown field: author'],
    ['POST', '/api/admin/boards', { code: 'TT-02' }, 400, 'Board name is required'],
    ['POST', '/api/admin/roles', { name: 'anna@elf.pl' }, 400, TITLE],
    ['POST', '/api/admin/roles', { name: 'ELF-1001' }, 400, TITLE],
    ['PUT', '/api/admin/boards/abc', { name: 'T' }, 404, 'Board not found'],
    ['DELETE', '/api/admin/boards/999', undefined, 404, 'Board not found'],
    ['PUT', '/api/admin/roles/abc', { name: 'Night Shift' }, 404, 'Role not found'],
    ['DELETE', '/api/admin/roles/999', undefined, 404, 'Role not found']
  ];
  for (const [method, path, data, status, error] of bad) {
    const r = await request.fetch(path, { method, ...admin, data });
    expect(r.status(), `${method} ${path}`).toBe(status);
    expect(await r.json()).toEqual({ error });
  }
  const notJson = await request.post('/api/admin/boards', { headers: { ...admin.headers, 'content-type': 'text/plain' }, data: 'code=TT-02' });
  expect(notJson.status()).toBe(415);
  expect(await snapshot(request)).toEqual(before);
});

test('[AC-1055] returns only the documented keys with no actor or time', async ({ request }) => {
  const board = await (await request.post('/api/admin/boards', { ...admin, data: { code: 'TT-01', name: 'Test' } })).json();
  const role = await (await request.post('/api/admin/roles', { ...admin, data: { name: 'night inspector' } })).json();
  const list = await (await request.get('/api/admin/boards', admin)).json();
  expect(Object.keys(board)).toEqual(['board']);
  expect(Object.keys(board.board).sort()).toEqual(['cards', 'code', 'id', 'name', 'retired']);
  expect(Object.keys(role.role).sort()).toEqual(['id', 'name', 'stations']);
  expect(Object.keys(list)).toEqual(['boards']);
  expect(JSON.stringify([board, role, list])).not.toMatch(/author|actor|created|updated|time/i);
});
