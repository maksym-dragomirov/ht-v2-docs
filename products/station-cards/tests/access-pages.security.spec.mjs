import { expect, test } from '@playwright/test';
import { asRole, gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-8014] access summary honors header identity and has exactly six keys', async ({ request }) => {
  const path = '/api/access/me';
  const spoof = await request.fetch(path + '?role=santa', { method: 'GET', data: { role: 'santa' } });
  expect(spoof.status()).toBe(200);
  expect(await spoof.json()).toEqual({
    role: 'anyone', label: 'Anyone at the station', hall: null, landing: '#/home', sections: [], permissions: ['PERM-05']
  });
  for (const role of ['SANTA', 'Santa', 'root', 'santa, anyone']) {
    const response = await request.get(path, { headers: asRole(role) });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'Unknown role' });
  }
  for (const hall of ['abc', '0']) {
    const response = await request.get(path, { headers: asRole('hall-responsible', { hall }) });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid hall' });
  }
  expect(await (await request.get(path, { headers: asRole('santa', { hall: 1 }) })).json()).toMatchObject({ hall: null });
});

test('[AC-8014] anyone cannot open the report or read its permission probe', async ({ page, request }) => {
  await gotoAs(page, 'anyone', '#/report');
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByTestId('page-report')).toHaveCount(0);
  const response = await request.get('/api/test/probe/PERM-04');
  expect(response.status()).toBe(403);
  expect(await response.text()).toBe('{"error":"Forbidden"}');
});
