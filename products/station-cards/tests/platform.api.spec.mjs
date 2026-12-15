import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole, SEED } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[P-A1] health is public', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ ok: true });
});

test('[P-A2] roles and halls feed the Working-as switch', async ({ request }) => {
  const body = await (await request.get('/api/roles')).json();
  expect(body.roles.map(r => r.id)).toEqual(['santa', 'board-changer', 'halls-admin', 'hall-responsible', 'station-responsible', 'anyone']);
  expect(body.roles.filter(r => r.scoped).map(r => r.id)).toEqual(['hall-responsible', 'station-responsible']);
  expect(body.halls).toHaveLength(SEED.counts.halls);
  expect(body.halls[0]).toEqual({ id: 1, name: 'Electronics' });
});

test('[P-A3] reset restores the seed and unfreezes the clock', async ({ request }) => {
  expect(await freezeClock(request, '2026-12-15T10:00:00Z')).toEqual({ now: '2026-12-15T10:00:00Z' });
  expect(await (await request.get('/api/test/clock')).json()).toEqual({ now: '2026-12-15T10:00:00Z', frozen: true });
  await resetDb(request);
  expect((await (await request.get('/api/test/clock')).json()).frozen).toBe(false);
  expect((await request.post('/api/test/clock', { data: { now: 'soon' } })).status()).toBe(400);
});

test('[P-A4] a missing role header means anyone; an unknown role is a 400', async ({ request }) => {
  const anyone = await request.get('/api/test/probe/PERM-05');
  expect(anyone.status()).toBe(200);
  expect((await anyone.json()).role).toBe('anyone');
  expect((await request.get('/api/test/probe/PERM-01')).status()).toBe(403);
  const bad = await request.get('/api/test/probe/PERM-01', { headers: asRole('root') });
  expect(bad.status()).toBe(400);
  expect((await request.get('/api/health', { headers: asRole('root') })).status()).toBe(400);
  expect((await request.get('/api/health', { headers: { 'x-role': 'hall-responsible', 'x-hall': 'x' } })).status()).toBe(400);
});

test('[P-A5] a failed permission check is a bare 403', async ({ request }) => {
  const response = await request.get('/api/test/probe/PERM-04', { headers: asRole('halls-admin') });
  expect(response.status()).toBe(403);
  expect(await response.json()).toEqual({ error: 'Forbidden' });
});

test('[P-A6] the probe matrix: who may open each permission', async ({ request }) => {
  const allowed = {
    'PERM-01': ['santa', 'halls-admin'],
    'PERM-02': ['santa', 'halls-admin'],
    'PERM-03': ['santa', 'board-changer'],
    'PERM-04': ['santa'],
    'PERM-05': ['santa', 'halls-admin', 'anyone']
  };
  for (const [perm, roles] of Object.entries(allowed)) {
    for (const role of ['santa', 'board-changer', 'halls-admin', 'anyone']) {
      const response = await request.get('/api/test/probe/' + perm, { headers: asRole(role) });
      expect(response.status(), `${role} ${perm}`).toBe(roles.includes(role) ? 200 : 403);
    }
  }
});

test('[P-A7] hall-scoped roles are limited to their hall', async ({ request }) => {
  const own = await request.get('/api/test/halls/1/probe/PERM-02', { headers: asRole('hall-responsible', { hall: 1 }) });
  expect(own.status()).toBe(200);
  expect((await own.json()).hallScope).toBe(1);
  expect((await request.get('/api/test/halls/2/probe/PERM-02', { headers: asRole('hall-responsible', { hall: 1 }) })).status()).toBe(403);
  expect((await request.get('/api/test/halls/1/probe/PERM-02', { headers: asRole('station-responsible') })).status()).toBe(403);
  expect((await request.get('/api/test/halls/2/probe/PERM-02', { headers: asRole('santa') })).status()).toBe(200);
  expect((await request.get('/api/test/halls/2/probe/PERM-03', { headers: asRole('hall-responsible', { hall: 2 }) })).status()).toBe(403);
});

test('[P-A8] every route lists its permission', async ({ request }) => {
  const { routes } = await (await request.get('/api/test/routes')).json();
  expect(routes.length).toBeGreaterThan(10);
  for (const r of routes) expect(['public', 'PERM-01', 'PERM-02', 'PERM-03', 'PERM-04', 'PERM-05']).toContain(r.perm);
  expect(routes).toContainEqual({ method: 'GET', path: '/api/ui-modules', perm: 'public' });
});

test('[P-A9] unknown API paths and methods are JSON 404s', async ({ request }) => {
  for (const response of [await request.get('/api/nope'), await request.post('/api/health', { data: {} }), await request.get('/nope')]) {
    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ error: 'Not found' });
  }
});

test('[P-A10] ui-modules lists the page modules', async ({ request }) => {
  const { modules } = await (await request.get('/api/ui-modules')).json();
  expect(modules).toContain('/ui/home.page.mjs');
  for (const m of modules) expect((await request.get(m)).status()).toBe(200);
});

test('[P-A11] JSON body rules: 415, 400, 413', async ({ request }) => {
  const headers = { 'x-role': 'santa' };
  const text = await request.post('/api/test/clock', { headers: { ...headers, 'content-type': 'text/plain' }, data: 'now=1' });
  expect(text.status()).toBe(415);
  const broken = await request.post('/api/test/clock', { headers: { ...headers, 'content-type': 'application/json' }, data: '{"now":' });
  expect(broken.status()).toBe(400);
  const list = await request.post('/api/test/clock', { headers: { ...headers, 'content-type': 'application/json' }, data: '[1]' });
  expect(list.status()).toBe(400);
  const big = await request.post('/api/test/clock', { data: { now: null, pad: 'x'.repeat(70 * 1024) } });
  expect(big.status()).toBe(413);
  const fine = await request.post('/api/test/clock', { data: { now: null, pad: 'x'.repeat(60 * 1024) } });
  expect(fine.status()).toBe(200);
});

test('[P-A12] static assets are served with the right types', async ({ request }) => {
  const css = await request.get('/static/app.css');
  expect(css.headers()['content-type']).toContain('text/css');
  const svg = await request.get('/static/sample.svg');
  expect(svg.headers()['content-type']).toContain('image/svg+xml');
  expect((await request.get('/static/icons/chip.svg')).status()).toBe(200);
  const js = await request.get('/ui/shell.mjs');
  expect(js.headers()['content-type']).toContain('text/javascript');
  expect((await request.get('/shared/permissions.mjs')).status()).toBe(200);
  expect((await request.get('/')).headers()['content-type']).toContain('text/html');
});
