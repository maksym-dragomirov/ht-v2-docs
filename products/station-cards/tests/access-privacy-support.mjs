import { expect } from '@playwright/test';
import { asRole, gotoAs } from './helpers.mjs';

const patterns = [
  /https?:\/\//i, /(?:src|href)\s*=\s*["']?\/\/|url\(\s*["']?\/\//i,
  /localStorage|document\.cookie|sendBeacon|XMLHttpRequest|WebSocket|EventSource|indexedDB|navigator\.geolocation/i,
  /gtag\(|googletagmanager|google-analytics|analytics\.js|matomo|piwik|plausible\.io|hotjar|sentry\.io|@sentry|segment\.(com|io)|mixpanel|amplitude\.com|fullstory|clarity\.ms|posthog/i
];

export function forbiddenPatterns(text) {
  const clean = text.replaceAll('http://www.w3.org/2000/svg', '').replaceAll('http://www.w3.org/1999/xlink', '');
  return patterns.filter(pattern => pattern.test(clean)).map(String);
}

export async function inspectServedPrivacy(request) {
  function checkHeaders(response) {
    for (const header of ['set-cookie', 'x-request-id', 'x-correlation-id', 'server-timing', 'via']) {
      expect(response.headers(), response.url()).not.toHaveProperty(header);
    }
    expect(response.headers()['content-security-policy'], response.url()).toContain("default-src 'self'");
    expect(response.headers()['cache-control'], response.url()).toBe('no-store');
  }
  const headers = asRole('santa');
  const discovery = await request.get('/api/ui-modules', { headers });
  expect(discovery.ok()).toBe(true);
  const { modules } = await discovery.json();
  expect(modules.length).toBeGreaterThan(0);
  for (const path of ['/', '/static/app.css', '/shared/permissions.mjs', ...modules, '/static/sample.svg']) {
    const response = await request.get(path, { headers });
    expect(response.ok(), path).toBe(true);
    checkHeaders(response);
    expect(forbiddenPatterns(await response.text()), path).toEqual([]);
  }
  const { routes } = await (await request.get('/api/test/routes', { headers })).json();
  for (const { method, path } of routes) {
    if (method === 'GET' && !path.includes(':')) checkHeaders(await request.get(path, { headers }));
  }
}

export async function inspectBrowserPrivacy({ page, context, baseURL }) {
  const urls = [];
  page.on('request', request => urls.push(request.url()));
  await page.addInitScript(() => {
    window.privacyProbe = [];
    const beacon = navigator.sendBeacon;
    navigator.sendBeacon = function (...args) {
      window.privacyProbe.push('sendBeacon');
      return beacon.apply(this, args);
    };
    for (const key of ['WebSocket', 'EventSource']) {
      window[key] = new Proxy(window[key], {
        construct(target, args, proxy) {
          window.privacyProbe.push(key);
          return Reflect.construct(target, args, proxy);
        }
      });
    }
  });
  async function checkStorage() {
    await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
    const storage = await page.evaluate(() => ({
      calls: window.privacyProbe, cookie: document.cookie, local: localStorage.length, session: Object.keys(sessionStorage)
    }));
    expect(storage.calls).toEqual([]);
    expect(storage.cookie).toBe('');
    expect(storage.local).toBe(0);
    expect(storage.session.filter(key => !['sc.role', 'sc.hall'].includes(key))).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  }
  for (const role of ['santa', 'halls-admin', 'hall-responsible', 'board-changer', 'anyone']) {
    const actor = { hall: role === 'hall-responsible' ? 1 : undefined };
    await gotoAs(page, role, '#/', actor);
    await expect(page.getByTestId('role-switch')).toHaveValue(role);
    await expect(page.locator('main [data-testid^="page-"] h1')).toBeVisible();
    await checkStorage();
    const nav = await page.locator('nav [data-testid^="nav-"]').evaluateAll(links => links.map(link => link.getAttribute('href')));
    for (const hash of nav) {
      await gotoAs(page, role, hash, actor);
      await checkStorage();
    }
  }
  expect(urls.length).toBeGreaterThan(0);
  expect(urls.filter(url => !url.startsWith('data:') && new URL(url).origin !== new URL(baseURL).origin)).toEqual([]);
}
