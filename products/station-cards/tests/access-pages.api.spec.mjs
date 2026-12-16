import { expect, test } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-8012] access summary uses the written matrix for all roles', async ({ request }) => {
  const office = ['halls', 'stations', 'workers', 'cards', 'cards-queue'];
  const matrix = [
    ['santa', 'Santa', null, '#/halls', ['halls', 'stations', 'workers', 'admin', 'cards', 'cards-queue', 'requests', 'report'], [1, 2, 3, 4, 5]],
    ['board-changer', 'Board changer', null, '#/requests', ['requests'], [3]],
    ['halls-admin', 'Halls administrator', null, '#/halls', [...office, 'admin'], [1, 2, 5]],
    ['hall-responsible', 'Hall responsible', 1, '#/halls/1', office, [1, 2, 5]],
    ['hall-responsible', 'Hall responsible', null, '#/halls', office, []],
    ['station-responsible', 'Station responsible', 1, '#/halls/1', office, [1, 2, 5]],
    ['station-responsible', 'Station responsible', null, '#/halls', office, []],
    ['anyone', 'Anyone at the station', null, '#/home', [], [5]]
  ];
  for (const [role, label, hall, landing, sections, perms] of matrix) {
    const response = await request.get('/api/access/me', { headers: asRole(role, { hall }) });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ role, label, hall, landing, sections, permissions: perms.map(n => `PERM-0${n}`) });
  }
  expect(await (await request.get('/api/access/me')).json()).toEqual({
    role: 'anyone', label: 'Anyone at the station', hall: null, landing: '#/home', sections: [], permissions: ['PERM-05']
  });
  const post = await request.post('/api/access/me', { data: {} });
  expect(post.status()).toBe(404);
  expect(await post.json()).toEqual({ error: expect.any(String) });
});
