import { expect, test } from '@playwright/test';
import { asRole, resetDb, ROLES } from './helpers.mjs';

const office = ['santa', 'halls-admin', 'hall-responsible', 'station-responsible'];
const allowed = {
  'PERM-01': office, 'PERM-02': office, 'PERM-03': ['santa', 'board-changer'],
  'PERM-04': ['santa'], 'PERM-05': [...office, 'anyone']
};

const urlFor = (path, hall) => path.replace(/:(\w+)/g, (_, key) => {
  if (key === 'code') return 'K-014';
  return key === 'hallId' ? String(hall) : '1';
});

function call(request, route, role, actorHall, targetHall = 1) {
  return request.fetch(urlFor(route.path, targetHall), {
    method: route.method, headers: asRole(role, { hall: actorHall }),
    ...(route.method === 'GET' ? {} : { data: {} })
  });
}

async function refused(response) {
  expect(response.status(), response.url()).toBe(403);
  expect(await response.text()).toBe('{"error":"Forbidden"}');
}

test.beforeEach(({ request }) => resetDb(request));

test('[AC-8022] each protected route refuses every role outside its permission', async ({ request }) => {
  test.setTimeout(60_000);
  const { routes } = await (await request.get('/api/test/routes')).json();
  const publicRoutes = routes.filter(r => r.perm === 'public' && !r.path.startsWith('/api/test/'));
  expect(publicRoutes.map(r => [r.method, r.path].join(' ')).sort()).toEqual([
    'GET /api/access/me', 'GET /api/health', 'GET /api/roles', 'GET /api/ui-modules'
  ]);
  const protectedRoutes = routes.filter(r => r.perm !== 'public');
  expect(protectedRoutes.length).toBeGreaterThanOrEqual(10);
  let malformedChecked = false;
  for (const route of protectedRoutes) {
    const roles = allowed[route.perm];
    expect(roles, route.path).toBeDefined();
    for (const role of ROLES.filter(role => !roles.includes(role))) {
      await refused(await call(request, route, role, 1));
      if (!malformedChecked && route.method !== 'GET') {
        await refused(await request.fetch(urlFor(route.path, 1), {
          method: route.method, headers: { ...asRole(role, { hall: 1 }), 'content-type': 'application/json' },
          data: 'not json'
        }));
        malformedChecked = true;
      }
    }
  }
});

test('[AC-8023] hall parameters apply scope before any handler runs', async ({ request }) => {
  const { routes } = await (await request.get('/api/test/routes')).json();
  const scoped = routes.filter(r => r.path.includes(':hallId') && ['PERM-01', 'PERM-02', 'PERM-05'].includes(r.perm));
  expect(scoped.length).toBeGreaterThan(0);
  for (const route of scoped) {
    for (const role of ['hall-responsible', 'station-responsible']) {
      await refused(await call(request, route, role, 1, 2));
      await refused(await call(request, route, role));
      if (route.method === 'GET') expect((await call(request, route, role, 1)).status(), route.path).not.toBe(403);
    }
    if (route.method === 'GET') {
      for (const role of ['santa', 'halls-admin']) {
        for (const hall of [1, 2]) expect((await call(request, route, role, null, hall)).status(), route.path).not.toBe(403);
      }
    }
  }
});
