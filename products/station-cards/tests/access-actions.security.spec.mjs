import { expect, test } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

async function refused(response) {
  expect(response.status(), response.url()).toBe(403);
  expect(await response.text()).toBe('{"error":"Forbidden"}');
  expect(response.headers()).not.toHaveProperty('www-authenticate');
}

test('[AC-8024] PERM-02 writes refuse unauthorized roles before body validation', async ({ request }) => {
  const { routes } = await (await request.get('/api/test/routes')).json();
  const writes = routes.filter(r => r.perm === 'PERM-02' && r.method !== 'GET');
  for (const { method, path } of writes) {
    const url = path.replace(/:(\w+)/g, (_, key) => key === 'code' ? 'K-014' : '1');
    for (const role of ['board-changer', 'anyone']) {
      await refused(await request.fetch(url, { method, headers: asRole(role), data: {} }));
    }
    await refused(await request.fetch(url + '?role=santa', {
      method, headers: { 'X-ROLE': 'board-changer' }, data: { role: 'santa' }
    }));
    await refused(await request.fetch(url, {
      method, headers: { ...asRole('anyone'), 'content-type': 'application/json' }, data: 'not json'
    }));
  }
  const probe = '/api/test/probe/PERM-04';
  await refused(await request.get(probe + '?role=santa', { headers: { 'X-ROLE': 'board-changer' } }));
  expect((await request.get(probe, { headers: asRole('santa') })).status()).toBe(200);
});
