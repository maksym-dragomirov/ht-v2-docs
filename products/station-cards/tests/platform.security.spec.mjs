import { test, expect } from '@playwright/test';
import { resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[P-S1] security headers on API, page and static responses', async ({ request }) => {
  for (const path of ['/api/health', '/', '/static/app.css', '/api/nope']) {
    const headers = (await request.get(path)).headers();
    expect(headers['content-security-policy'], path).toContain("default-src 'self'");
    expect(headers['content-security-policy'], path).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['cache-control'], path).toBe('no-store');
  }
});

test('[P-S2] a foreign Host or Origin is refused', async ({ request, baseURL }) => {
  const evil = await request.get('/api/health', { headers: { origin: 'http://evil.example' } });
  expect(evil.status()).toBe(403);
  const sameOrigin = await request.get('/api/health', { headers: { origin: baseURL } });
  expect(sameOrigin.status()).toBe(200);
  const port = new URL(baseURL).port;
  const localhost = await request.get('/api/health', { headers: { origin: `http://localhost:${port}` } });
  expect(localhost.status()).toBe(200);
  const rebinding = await request.get('/api/health', { headers: { host: 'evil.example' } });
  expect(rebinding.status()).toBe(403);
});

test('[P-S3] static paths cannot leave their folders', async ({ request }) => {
  for (const path of ['/static/..%2Fserver.mjs', '/ui/..%2Fserver.mjs', '/shared/%2e%2e/server.mjs', '/static/../server.mjs',
    '/ui/shell.mjs/../../server.mjs', '/server.mjs', '/db.mjs', '/modules/health.api.mjs', '/ui/home.page.mjs.map']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test('[P-S4] server errors are generic', async ({ request }) => {
  const response = await request.get('/api/test/boom');
  expect(response.status()).toBe(500);
  const text = await response.text();
  expect(JSON.parse(text)).toEqual({ error: 'Internal error' });
  expect(text).not.toMatch(/boom|stack|\.mjs|at /);
});

test('[P-S5] a forbidden response reveals nothing', async ({ request }) => {
  const response = await request.get('/api/test/probe/PERM-04', { headers: { 'x-role': 'anyone' } });
  expect(response.status()).toBe(403);
  expect(await response.text()).toBe('{"error":"Forbidden"}');
});

test('[P-S6] the shell makes no third-party requests and sets no cookies', async ({ page, baseURL }) => {
  const outside = [];
  page.on('request', r => { if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:')) outside.push(r.url()); });
  await page.goto('/');
  await page.locator('body[data-ready="true"]').waitFor();
  expect(outside).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('[P-S7] no inline script or style is needed: the CSP raises no violations', async ({ page }) => {
  const violations = [];
  page.on('console', m => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()); });
  await page.goto('/');
  await page.locator('body[data-ready="true"]').waitFor();
  expect(violations).toEqual([]);
});
