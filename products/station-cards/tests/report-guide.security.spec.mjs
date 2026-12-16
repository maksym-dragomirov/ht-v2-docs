import { test, expect } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb, ROLES } from './helpers.mjs';

const santa = { headers: asRole('santa') };
const path = '/api/report/halls/1/guide';
const privateText = /Soldering|Flashing|Board intake|programmer|grey drawer|K-\d+|R-\d+/i;

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-7023] only Santa can read the guide report', async ({ request }) => {
  const identities = ROLES.filter(role => role !== 'santa').map(role => asRole(role, { hall: 1 }));
  for (const headers of [...identities, {}]) {
    const response = await request.get(path, { headers });
    expect(response.status()).toBe(403);
    expect(await response.json()).toEqual({ error: 'Forbidden' });
  }
});

test('[AC-7023] accepts no writes and returns 404 for an unknown hall', async ({ request }) => {
  const unknown = await request.get('/api/report/halls/99/guide', santa);
  expect(unknown.status()).toBe(404);
  expect(await unknown.json()).toEqual({ error: 'Hall not found' });
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const response = await request.fetch(path, { ...santa, method });
    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ error: 'Not found' });
  }
});

test('[AC-7023] discloses only allow-listed aggregate fields for the selected hall', async ({ request }) => {
  const response = await request.get(path + '?hall=3', santa);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(Object.keys(body).sort()).toEqual([
    'hall', 'limit', 'min_group_size', 'min_group_size_source', 'months', 'open_questions', 'sheets_in_binders'
  ]);
  expect(body.hall).toEqual({ id: 1, name: 'Electronics' });
  const keys = [...Object.keys(body), ...Object.keys(body.hall)];
  for (const row of body.months) {
    expect(Object.keys(row).sort()).toEqual(['already_there', 'month', 'new']);
    keys.push(...Object.keys(row));
    for (const cell of [row.new, row.already_there]) {
      expect(Object.keys(cell).sort()).toEqual(['count', 'suppressed']);
      if (cell.suppressed) expect(cell).toEqual({ suppressed: true, count: null });
      else expect(cell.count === 0 || cell.count >= body.min_group_size).toBe(true);
      keys.push(...Object.keys(cell));
    }
  }
  expect(keys.filter(key => /total|sum|overall/i.test(key))).toEqual([]);
  expect(keys.flatMap(key => key.split('_')).filter(token =>
    /^(station|bench|shift|elf|worker|person|author|user|responsible|card|date|time|hour|day|handled|note|request)$/i.test(token)
  )).toEqual([]);
  expect(JSON.stringify(body)).not.toMatch(privateText);
  expect(JSON.stringify(body)).not.toContain('Textiles');
});

test('[AC-7023] the guide page contains no source records or total', async ({ page }) => {
  await gotoAs(page, 'santa', '#/report/1/guide');
  const report = page.getByTestId('page-report-guide');
  await expect(report.getByTestId('report-hall-name')).toHaveText('Electronics');
  await expect(report).not.toContainText(privateText);
  await expect(report).not.toContainText(/\btotal\b/i);
});
