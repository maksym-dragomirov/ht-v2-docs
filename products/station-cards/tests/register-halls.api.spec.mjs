import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

async function getOk(request, path, role = 'santa') {
  const response = await request.get(path, { headers: asRole(role) });
  expect(response.status()).toBe(200);
  return response.json();
}

test('[AC-1011] lists the six seeded halls with names, icons and station counts', async ({ request }) => {
  const { halls } = await getOk(request, '/api/halls');
  expect(halls.map(h => h.name)).toEqual(['Electronics', 'Woodcraft', 'Textiles', 'Books & Games', 'Assembly & Wrapping', 'Repair & Refurbish']);
  expect(halls.map(h => h.stations)).toEqual([9, 3, 3, 3, 3, 3]);
  expect(halls[1].icon).toBe('saw');
});

test('[AC-1012] reports Electronics with 4 red and 4 yellow bells and Woodcraft with none', async ({ request }) => {
  const { halls } = await getOk(request, '/api/halls');
  expect(halls[0]).toMatchObject({ id: 1, redBell: 4, yellowBell: 4 });
  expect(halls[1]).toMatchObject({ id: 2, redBell: 0, yellowBell: 0 });
});

test('[AC-1021] returns the Soldering tile with its counts, responsible role and bells', async ({ request }) => {
  const { stations } = await getOk(request, '/api/halls/1');
  expect(stations).toHaveLength(9);
  expect(stations.find(s => s.id === 3)).toEqual({ id: 3, hallId: 1, name: 'Soldering', responsible: 'setup technician', workers: 3, cards: 7, redBell: 2, yellowBell: 1, openNotes: 1, guideSheets: 3 });
});

test('[AC-1022] returns Lathe with responsible null and Component fitting with no notes or bells', async ({ request }) => {
  const lathe = (await getOk(request, '/api/halls/2')).stations.find(s => s.id === 11);
  expect(lathe?.responsible).toBeNull();
  const fitting = (await getOk(request, '/api/halls/1')).stations.find(s => s.id === 2);
  expect(fitting).toMatchObject({ responsible: 'setup technician', openNotes: 0, yellowBell: 0, redBell: 0, guideSheets: 2 });
});
