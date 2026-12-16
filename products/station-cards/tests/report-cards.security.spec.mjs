import { test, expect } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb, ROLES } from './helpers.mjs';

const santa = { headers: asRole('santa') };
const path = '/api/report/halls/1/cards';
const privateText = /Soldering|Flashing|Board intake|Lathe|Cutting|K-\d+|R-\d+|wrong sponge|reject tray|guard closes|old blade/i;

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-7042] forbids every non-Santa identity on both routes', async ({ request }) => {
  const identities = ROLES.filter(role => role !== 'santa').map(role => asRole(role, { hall: 1 }));
  for (const headers of [...identities, {}]) {
    for (const url of ['/api/report/halls', path]) {
      const response = await request.get(url, { headers });
      expect(response.status()).toBe(403);
      expect(await response.json()).toEqual({ error: 'Forbidden' });
    }
  }
});

test('[AC-7042] has no all-halls or write endpoints', async ({ request }) => {
  for (const url of ['/api/report', '/api/report/halls/all', '/api/report/halls/all/cards', '/api/report/cards']) {
    const response = await request.get(url, santa);
    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ error: 'Not found' });
  }
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    for (const url of ['/api/report/halls', path]) {
      const response = await request.fetch(url, { ...santa, method });
      expect(response.status()).toBe(404);
      expect(await response.json()).toEqual({ error: 'Not found' });
    }
  }
});

test('[AC-7042] discloses only allow-listed aggregate fields and ignores hall queries', async ({ request }) => {
  const response = await request.get(path, santa);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(Object.keys(body).sort()).toEqual([
    'days', 'hall', 'min_group_size', 'min_group_size_source', 'notes',
    'open_requests_without_role', 'stations_in_hall', 'stations_with_role'
  ]);
  expect(body.hall).toEqual({ id: 1, name: 'Electronics' });
  expect(body.days).toEqual({ average: null, requests: 0, text: '—' });
  const keys = [...Object.keys(body), ...Object.keys(body.hall), ...Object.keys(body.days)];
  for (const row of body.notes) {
    expect(Object.keys(row).sort()).toEqual(['cell', 'month']);
    expect(Object.keys(row.cell).sort()).toEqual(['count', 'suppressed']);
    if (row.cell.suppressed) expect(row.cell).toEqual({ suppressed: true, count: null });
    else expect(row.cell.count === 0 || row.cell.count >= body.min_group_size).toBe(true);
    keys.push(...Object.keys(row), ...Object.keys(row.cell));
  }
  expect(keys.filter(key => /total|sum|overall/i.test(key))).toEqual([]);
  expect(keys.filter(key => /^(station|bench|shift|elf|worker|person|author|user|responsible|card|date|time|hour|day|handled|note|request)$/i.test(key))).toEqual([]);
  expect(JSON.stringify(body)).not.toMatch(privateText);
  for (const query of ['hall=2', 'halls=1,2']) {
    const queried = await request.get(`${path}?${query}`, santa);
    expect(queried.status()).toBe(200);
    expect(await queried.json()).toEqual(body);
  }
  expect(JSON.stringify(body)).not.toContain('Woodcraft');
});

test('[AC-7042] the cards page contains no source records or total', async ({ page }) => {
  await gotoAs(page, 'santa', '#/report/1');
  const report = page.getByTestId('page-report');
  await expect(report.getByTestId('report-hall-name')).toHaveText('Electronics');
  await expect(report).not.toContainText(privateText);
  await expect(report).not.toContainText(/\btotal\b/i);
});
