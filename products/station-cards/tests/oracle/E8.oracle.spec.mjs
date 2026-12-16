import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb, SEED } from '../helpers.mjs';

const ownHall = SEED.halls.electronics;
const otherHall = SEED.halls.woodcraft;
const station = SEED.stations.soldering;
const card = SEED.cards.solderConnector;
const hallPath = hall => '#/halls/' + hall;
const cardPath = '#/cards/' + card;
const paperMessage = 'The cards and the station guide are on paper at your station. Ask the responsible for this station.';
const emptyHome = 'Nothing is installed for this role yet.';
const registerSections = ['halls', 'stations', 'workers', 'cards', 'cards-queue'];
const registerPerms = ['PERM-01', 'PERM-02', 'PERM-05'];

// D-E8-01 to D-E8-03 and D-P04.
const roles = [
  { role: 'santa', label: 'Santa', landing: '#/halls',
    sections: ['halls', 'stations', 'workers', 'admin', 'cards', 'cards-queue', 'requests', 'report'],
    permissions: ['PERM-01', 'PERM-02', 'PERM-03', 'PERM-04', 'PERM-05'] },
  { role: 'board-changer', label: 'Board changer', landing: '#/requests',
    sections: ['requests'], permissions: ['PERM-03'] },
  { role: 'halls-admin', label: 'Halls administrator', landing: '#/halls',
    sections: [...registerSections, 'admin'], permissions: registerPerms },
  { role: 'hall-responsible', label: 'Hall responsible', hall: ownHall, landing: hallPath(ownHall),
    sections: registerSections, permissions: registerPerms },
  { role: 'station-responsible', label: 'Station responsible', hall: ownHall, landing: hallPath(ownHall),
    sections: registerSections, permissions: registerPerms },
  { role: 'anyone', label: 'Anyone at the station', landing: '#/home',
    sections: [], permissions: ['PERM-05'] }
];
const limitedRoles = roles.filter(actor => actor.hall !== undefined);
const publicRoutes = ['GET /api/access/me', 'GET /api/health', 'GET /api/roles', 'GET /api/ui-modules'];
const permitted = ['public', ...roles[0].permissions];

test.beforeEach(({ request }) => resetDb(request));

function caller(actor, hall = actor.hall ?? null) {
  if (actor.hall === undefined) return { ...actor, hall: null };
  return {
    ...actor, hall,
    landing: hall === null ? '#/halls' : hallPath(hall),
    permissions: hall === null ? [] : actor.permissions
  };
}

async function expectJson(response, status, expected) {
  expect(response.status(), response.url()).toBe(status);
  expect(await response.json(), response.url()).toEqual(expected);
}

async function expectForbidden(response, reason) {
  expect(response.status(), reason).toBe(403);
  expect(await response.text(), reason).toBe('{"error":"Forbidden"}');
  expect(response.headers(), reason).not.toHaveProperty('www-authenticate');
}

test('[ORA-801-1] access profile reports exactly the six fields in the role matrix', async ({ request }) => {
  for (const actor of roles) {
    await expectJson(
      await request.get('/api/access/me', { headers: asRole(actor.role, actor) }),
      200, caller(actor)
    );
  }
  for (const actor of limitedRoles) {
    for (const hall of [null, otherHall]) {
      await expectJson(await request.get('/api/access/me', { headers: asRole(actor.role, { hall }) }), 200, caller(actor, hall));
    }
  }
  await expectJson(await request.get('/api/access/me'), 200, caller(roles.at(-1)));
  await expectJson(await request.post('/api/access/me', { data: {} }), 404, { error: 'Not found' });
});

test('[ORA-801-2] malformed identity is refused and query and body cannot replace the caller', async ({ request }) => {
  for (const role of ['SANTA', 'Santa', 'root', 'santa, anyone']) {
    await expectJson(await request.get('/api/access/me', { headers: { 'x-role': role } }), 400, { error: 'Unknown role' });
  }
  for (const hall of ['abc', '0']) {
    await expectJson(
      await request.get('/api/access/me', { headers: asRole('hall-responsible', { hall }) }),
      400, { error: 'Invalid hall' }
    );
  }
  const actor = roles[1];
  await expectJson(await request.fetch('/api/access/me?role=santa&hall=1', {
    method: 'GET', headers: asRole(actor.role, { hall: ownHall }),
    data: { role: 'santa', hall: ownHall, author: 'oracle-fixture' }
  }), 200, caller(actor));
  await expectForbidden(await request.get('/api/test/probe/PERM-04'), 'anonymous report permission');
});

// Only fixture pages are injected. The shell, home, router, breadcrumb,
// and permission probes are served by the configured product.
const pages = [
  { id: 'halls', route: '/halls', perm: 'PERM-01', navLabel: 'Halls' },
  { id: 'hall', route: '/halls/:hallId', perm: 'PERM-01', example: '/halls/' + ownHall },
  { id: 'stations', route: '/stations/:stationId', perm: 'PERM-01', example: '/stations/' + station },
  { id: 'workers', route: '/workers', perm: 'PERM-01' },
  { id: 'admin', route: '/admin', perm: 'PERM-02' },
  { id: 'cards', route: '/cards/:code', perm: 'PERM-01', example: '/cards/' + card },
  { id: 'cards-queue', route: '/cards-queue', perm: 'PERM-01', navLabel: 'Cards' },
  { id: 'notes', route: '/stations/:stationId/notes', perm: 'PERM-02', example: '/stations/' + station + '/notes' },
  { id: 'guide', route: '/stations/:stationId/guide', perm: 'PERM-01', example: '/stations/' + station + '/guide' },
  { id: 'leave-note', route: '/cards/:code/note', perm: 'PERM-05', example: '/cards/' + card + '/note' },
  { id: 'requests', route: '/requests', perm: 'PERM-03', navLabel: 'Requests' },
  { id: 'report', route: '/report', perm: 'PERM-04', navLabel: 'Report' }
];

async function withPages(page, fixtures = pages) {
  const modules = ['/ui/home.page.mjs'];
  for (const [order, { id, route, perm, navLabel }] of fixtures.entries()) {
    const path = '/ui/oracle-' + id + '.page.mjs';
    modules.push(path);
    const definition = { id, route, perm, nav: navLabel ? { label: navLabel, order } : null };
    const source = [
      "import { api, errorBox, h } from './dom.mjs';",
      "import { breadcrumb } from './common.mjs';",
      "import { canOpen } from './router.mjs';",
      'const definition = ' + JSON.stringify(definition) + ';',
      'const card = ' + JSON.stringify(card) + ';',
      'const cardPath = ' + JSON.stringify(cardPath) + ';',
      renderFixture.toString(),
      'export const page = { ...definition, render: ctx => renderFixture(ctx, { definition, h, breadcrumb, canOpen, card, cardPath, api, errorBox }) };'
    ].join('\n');
    await page.route('**' + path, route => route.fulfill({ contentType: 'text/javascript', body: source }));
  }
  await page.route('**/api/ui-modules', route => route.fulfill({ json: { modules } }));
}

// Serialized into the fixture module above, where the DOM helpers are loaded by the browser.
function renderFixture({ el }, { definition, h, breadcrumb, canOpen, card, cardPath, api, errorBox }) {
  el.append(h('h1', null, definition.nav?.label ?? definition.id),
    breadcrumb([['Halls', '#/halls'], ['Requests', '#/requests'], ['Here']]));
  if (definition.id === 'requests') {
    const attrs = { 'data-testid': 'card-code-' + card };
    el.append(canOpen(cardPath) ? h('a', { ...attrs, href: cardPath }, card) : h('span', attrs, card));
  }
  if (definition.id === 'action') {
    const button = h('button', { type: 'button', 'data-testid': 'do-action' }, 'Check report access');
    button.addEventListener('click', async () => {
      try {
        await api('/api/test/probe/PERM-04');
        el.append(h('p', { 'data-testid': 'action-ok' }, 'ok'));
      } catch (error) {
        el.append(errorBox(error, 'action-error'));
      }
    });
    el.append(button);
  }
}

async function expectHash(page, hash) {
  await expect.poll(() => new URL(page.url()).hash).toBe(hash);
}

async function expectFits(page) {
  await expect.poll(() => page.evaluate(() => ({
    viewport: window.innerWidth,
    overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth
  }))).toEqual({ viewport: 375, overflow: 0 });
}

async function expectLanding(page, actor) {
  await expectHash(page, actor.landing);
  if (actor.role === 'anyone') {
    await expect(page.getByTestId('home-message')).toHaveText(paperMessage);
  } else {
    const id = actor.hall ? 'hall' : actor.landing.slice(2);
    await expect(page.getByTestId('page-' + id)).toBeVisible();
  }
}

test.describe('page access at 375 px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  for (const [index, actor] of roles.entries()) {
    test('[ORA-801-' + (index + 3) + '] ' + actor.label + ' sees only allowed pages and navigation', async ({ page }) => {
      test.setTimeout(60_000);
      await withPages(page);
      const expectedNav = pages.filter(fixture => fixture.navLabel && actor.sections.includes(fixture.id));
      for (const fixture of pages) {
        const hash = '#' + (fixture.example ?? fixture.route);
        const section = fixture.route.split('/')[1];
        const pageRoot = page.getByTestId('page-' + fixture.id);
        await gotoAs(page, actor.role, hash, actor);
        if (actor.sections.includes(section)) {
          await expect(pageRoot).toBeVisible();
          await expectHash(page, hash);
        } else {
          await expectLanding(page, actor);
          await expect(pageRoot).toHaveCount(0);
        }
        const nav = page.getByTestId('nav');
        await expect(nav.getByRole('link')).toHaveCount(expectedNav.length);
        for (const item of expectedNav) {
          await expect(nav.getByTestId('nav-' + item.id)).toHaveAttribute('href', '#' + item.route);
        }
        await expectFits(page);
      }
      if (actor.hall) {
        await gotoAs(page, actor.role, hallPath(otherHall), actor);
        await expectLanding(page, actor);
      }
    });
  }

  test('[ORA-801-9] board changer sees a card code as text and Santa can follow it', async ({ page }) => {
    await withPages(page);
    const code = page.getByTestId('card-code-' + card);
    await gotoAs(page, 'board-changer', '#/requests');
    await expect(code).toHaveText(card);
    await expect(page.getByTestId('page-requests').locator('a[href="' + cardPath + '"]')).toHaveCount(0);
    await gotoAs(page, 'santa', '#/requests');
    await expect(code).toHaveAttribute('href', cardPath);
    await code.click();
    await expect(page.getByTestId('page-cards')).toBeVisible();
  });

  test('[ORA-803-1] forbidden addresses redirect to the role landing and breadcrumbs gate links', async ({ page }) => {
    await withPages(page);
    await gotoAs(page, 'halls-admin', '#/report');
    await expectLanding(page, roles[2]);
    for (const hash of ['#/report', '#/halls']) {
      await gotoAs(page, 'anyone', hash);
      await expectLanding(page, roles.at(-1));
    }
    const crumb = page.getByTestId('breadcrumb');
    await gotoAs(page, 'hall-responsible', hallPath(ownHall), { hall: ownHall });
    await expect(crumb.getByText('Requests', { exact: true })).toBeVisible();
    await expect(crumb.getByRole('link', { name: 'Requests', exact: true })).toHaveCount(0);
    await expect(crumb.locator('a[href="#/requests"]')).toHaveCount(0);
    await gotoAs(page, 'santa', hallPath(ownHall));
    await expect(crumb.getByRole('link', { name: 'Requests', exact: true })).toHaveAttribute('href', '#/requests');

    await gotoAs(page, 'halls-admin', hallPath(ownHall));
    await expect(page.getByTestId('page-hall')).toBeVisible();
    await page.evaluate(() => { window.location.hash = '#/report'; });
    await expectLanding(page, roles[2]);
    await page.goBack();
    await expectHash(page, hallPath(ownHall));
    await expect(page.getByTestId('page-hall')).toBeVisible();
  });

  test('[ORA-803-2] an unknown route offers a working Halls link', async ({ page }) => {
    await withPages(page);
    for (const hash of ['#/nowhere', hallPath(ownHall) + '/nothing-here']) {
      await gotoAs(page, 'santa', hash);
      await expect(page.getByTestId('not-found').getByRole('heading', { name: 'Not found', exact: true })).toBeVisible();
      const link = page.getByTestId('not-found-halls');
      await expect(link).toHaveText('Halls');
      await expect(link).toHaveAttribute('href', '#/halls');
      await expectFits(page);
      await link.click();
      await expect(page.getByTestId('page-halls')).toBeVisible();
      await expectHash(page, '#/halls');
    }
  });

  test('[ORA-803-3] home lists openable navigation when the default landing is unavailable', async ({ page }) => {
    await withPages(page, pages.filter(({ id }) => ['requests', 'report'].includes(id)));
    await gotoAs(page, 'santa', '#/');
    await expect(page.getByRole('heading', { name: 'Station Cards', exact: true })).toBeVisible();
    await expect(page.getByTestId('home-message')).toHaveText('Open one of these pages.');
    const links = page.getByTestId('home-links');
    await expect(links.getByRole('link')).toHaveText(['Requests', 'Report']);
    await expect(links.getByTestId('home-link-requests')).toHaveAttribute('href', '#/requests');
    await expect(links.getByTestId('home-link-report')).toHaveAttribute('href', '#/report');
    await expectFits(page);
    await gotoAs(page, 'halls-admin', '#/home');
    await expect(page.getByTestId('home-message')).toHaveText(emptyHome);
    await expect(page.getByTestId('home-links')).toHaveCount(0);
    await expectFits(page);
  });

  test('[ORA-803-4] empty registration shows home and an unavailable landing does not loop', async ({ page }) => {
    await withPages(page, []);
    await gotoAs(page, 'santa', '#/');
    await expect(page.getByTestId('home-message')).toHaveText(emptyHome);
    await expect(page.getByTestId('home-links')).toHaveCount(0);
    await expectFits(page);

    await page.unroute('**/api/ui-modules');
    await withPages(page, pages.filter(({ id }) => id === 'report'));
    await gotoAs(page, 'halls-admin', '#/report');
    await expect(page.getByTestId('not-available')).toContainText('This page is not available for Halls administrator.');
    await expect(page.getByTestId('page-report')).toHaveCount(0);
    await expectFits(page);
  });

  test('[ORA-802-5] a refused action shows an alert in place and Santa succeeds', async ({ page }) => {
    await withPages(page, [{ id: 'action', route: '/oracle-action', perm: 'PERM-03' }]);
    const path = '#/oracle-action';
    const button = page.getByTestId('do-action');
    await gotoAs(page, 'board-changer', path);
    await button.click();
    const alert = page.getByTestId('action-error');
    await expect(alert).toHaveAttribute('role', 'alert');
    await expect(alert).toHaveText('You cannot do this as the current role.');
    await expect(page.getByTestId('action-ok')).toHaveCount(0);
    await expectHash(page, path);
    await expectFits(page);
    await gotoAs(page, 'santa', path);
    await button.click();
    await expect(page.getByTestId('action-ok')).toHaveText('ok');
    await expect(page.getByTestId('action-error')).toHaveCount(0);
    await expectHash(page, path);
  });
});


async function registeredRoutes(request) {
  const response = await request.get('/api/test/routes');
  expect(response.status()).toBe(200);
  return (await response.json()).routes;
}

function routeUrl(path, hall = ownHall) {
  return path.replace(/:([a-zA-Z][a-zA-Z0-9_]*)/g, (parameter, name) => {
    if (name === 'hallId') return String(hall);
    if (name === 'code') return card;
    return '1';
  });
}

function isMutation({ method }) {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
}

test('[ORA-802-1] route registry declares valid permissions, unique routes and the exact public allowlist', async ({ request }) => {
  const routes = await registeredRoutes(request);
  const keys = new Set();
  for (const { method, path, perm } of routes) {
    const key = method + ' ' + path.replace(/:[^/]+/g, ':');
    expect(path).toMatch(/^\/api\//);
    expect(permitted, key).toContain(perm);
    expect(keys.has(key), key + ' must be unique').toBe(false);
    keys.add(key);
  }
  expect(routes.filter(({ perm }) => perm !== 'public').length).toBeGreaterThanOrEqual(10);
  expect(routes.filter(({ path, perm }) => perm === 'public' && !path.startsWith('/api/test/'))
    .map(({ method, path }) => method + ' ' + path).sort()).toEqual(publicRoutes);
});

test('[ORA-802-2] every protected route refuses every role lacking its permission', async ({ request }) => {
  test.setTimeout(90_000);
  for (const entry of (await registeredRoutes(request)).filter(({ perm }) => perm !== 'public')) {
    for (const actor of roles.filter(({ permissions }) => !permissions.includes(entry.perm))) {
      const url = routeUrl(entry.path);
      const options = { method: entry.method, headers: asRole(actor.role, actor) };
      if (isMutation(entry)) options.data = {};
      await expectForbidden(await request.fetch(url, options), actor.role + ' ' + entry.method + ' ' + url);
    }
  }
});

test('[ORA-802-3] hall-scoped routes enforce the assigned hall and require it to be present', async ({ request }) => {
  test.setTimeout(90_000);
  const routes = (await registeredRoutes(request))
    .filter(({ path, perm }) => path.includes('/:hallId') && registerPerms.includes(perm));
  // These probes give the scope test a fixed target even on the E8-only branch.
  for (const perm of registerPerms) {
    const path = '/api/test/halls/:hallId/probe/' + perm;
    if (!routes.some(entry => entry.method === 'GET' && entry.path === path)) {
      routes.push({ method: 'GET', path, perm });
    }
  }
  for (const entry of routes) {
    const ownUrl = routeUrl(entry.path);
    const otherUrl = routeUrl(entry.path, otherHall);
    for (const actor of limitedRoles) {
      const options = { method: entry.method, headers: asRole(actor.role, actor) };
      if (isMutation(entry)) options.data = {};
      await expectForbidden(await request.fetch(otherUrl, options), actor.role + ' outside own hall: ' + otherUrl);
      await expectForbidden(await request.fetch(ownUrl, {
        ...options, headers: asRole(actor.role)
      }), actor.role + ' with no hall: ' + ownUrl);
      if (entry.method === 'GET') {
        const response = await request.get(ownUrl, options);
        if (entry.path.startsWith('/api/test/')) expect(response.status(), ownUrl).toBe(200);
        else expect(response.status(), ownUrl).not.toBe(403);
      }
    }
    if (entry.method === 'GET') {
      for (const role of ['santa', 'halls-admin']) {
        for (const url of [ownUrl, otherUrl]) {
          const response = await request.get(url, { headers: asRole(role) });
          if (entry.path.startsWith('/api/test/')) expect(response.status(), url).toBe(200);
          else expect(response.status(), url).not.toBe(403);
        }
      }
    }
  }
});

test('[ORA-802-4] refused actions check permission before input and ignore claimed roles', async ({ request }) => {
  test.setTimeout(90_000);
  const entries = (await registeredRoutes(request)).filter(isMutation);
  for (const entry of entries.filter(({ perm, path }) => perm !== 'public' && !path.startsWith('/api/test/'))) {
    const actor = roles.find(({ permissions }) => !permissions.includes(entry.perm));
    const url = routeUrl(entry.path);
    await expectForbidden(await request.fetch(url, {
      method: entry.method, headers: { ...asRole(actor.role, actor), 'content-type': 'application/json' },
      data: 'not json'
    }), 'malformed ' + entry.method + ' ' + url);
  }

  const targets = entries.filter(({ perm }) => perm === 'PERM-02');
  // If E2/E3 are absent, this GET probe still exercises the same permission guard.
  targets.push({ method: 'GET', path: '/api/test/probe/PERM-02' });
  for (const { method, path } of targets) {
    const url = routeUrl(path);
    for (const role of ['board-changer', 'anyone']) {
      const headers = { 'X-ROLE': role };
      await expectForbidden(await request.fetch(url + '?role=santa', { method, headers }), role + ' query: ' + url);
      await expectForbidden(await request.fetch(url, {
        method, headers, data: { role: 'santa', author: 'oracle-fixture' }
      }), role + ' body: ' + url);
    }
  }
  await expectForbidden(await request.get('/api/test/probe/PERM-02', {
    headers: asRole('hall-responsible')
  }), 'a hall-limited role without a hall cannot edit');
  expect((await request.get('/api/test/probe/PERM-04', { headers: asRole('santa') })).status()).toBe(200);
});

test('[ORA-802-6] fixed permission probes enforce every role row', async ({ request }) => {
  for (const actor of roles) {
    for (const perm of roles[0].permissions) {
      const probe = '/api/test/probe/' + perm;
      const response = await request.get(probe, { headers: asRole(actor.role, actor) });
      const description = actor.role + ' ' + perm;
      if (actor.permissions.includes(perm)) expect(response.status(), description).toBe(200);
      else await expectForbidden(response, description);
    }
  }
});

function expectPrivateHeaders(headers, description) {
  for (const name of ['set-cookie', 'x-request-id', 'request-id', 'x-correlation-id',
    'correlation-id', 'server-timing', 'via']) {
    expect(headers, description).not.toHaveProperty(name);
  }
}

const trackingPattern = /https?:\/\/|(?:src|href)\s*=\s*['"]?\/\/|url\(\s*['"]?\/\/|localStorage|document\.cookie|sendBeacon|XMLHttpRequest|WebSocket|EventSource|indexedDB|navigator\.geolocation|gtag\s*\(|googletagmanager|google-analytics|analytics\.js|matomo|piwik|plausible\.io|hotjar|sentry\.io|@sentry|segment\.(?:com|io)|mixpanel|amplitude\.com|fullstory|clarity\.ms|posthog/i;

function expectPrivateAsset(source, path) {
  const content = source.replaceAll('http://www.w3.org/2000/svg', '')
    .replaceAll('http://www.w3.org/1999/xlink', '');
  expect(content.match(trackingPattern)?.[0], path + ' contains no tracker or storage pattern').toBeUndefined();
}

test('[ORA-804-1] served assets forbid tracking and API responses carry no tracking headers', async ({ request }) => {
  const { modules } = await (await request.get('/api/ui-modules')).json();
  const assets = new Set(['/', '/ui/shell.mjs', '/static/app.css', '/shared/permissions.mjs', '/static/sample.svg', ...modules]);
  for (const path of assets) {
    expect(path).toMatch(/^\/(?!\/)/);
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    const source = await response.text();
    expectPrivateAsset(source, path);
    if (path.endsWith('.mjs')) expect(source, path).not.toMatch(/\bconsole\s*\./);
    const headers = response.headers();
    expectPrivateHeaders(headers, path);
    expect(headers['cache-control'], path).toBe('no-store');
    expect(headers['content-security-policy'], path).toContain("default-src 'self'");
  }
  for (const { method, path } of await registeredRoutes(request)) {
    if (method !== 'GET' || path.includes(':')) continue;
    const response = await request.get(path, { headers: asRole('santa'), maxRedirects: 0 });
    expectPrivateHeaders(response.headers(), path);
  }
});

test('[ORA-804-2] HTTP failures leave the clock unchanged and do not expose identifying data', async ({ request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const before = await request.get('/api/test/clock');
  expect(before.status()).toBe(200);
  const clockBefore = await before.json();
  const identifying = {
    'user-agent': 'OracleAuditFixture/1.0', cookie: 'oracle_audit=fixture',
    'x-forwarded-for': '192.0.2.42', referer: 'https://example.invalid/oracle-audit'
  };
  const errorCases = [
    { path: '/api/not-an-oracle-route', status: 404, error: 'Not found' },
    { path: '/api/test/boom', status: 500, error: 'Internal error' },
    { path: '/api/test/probe/PERM-04', role: 'anyone', status: 403, error: 'Forbidden' },
    { path: '/api/access/me', role: 'invalid-oracle-role', status: 400, error: 'Unknown role' },
    { path: '/api/test/clock', data: 'not json', status: 400 },
    { path: '/api/test/clock', data: JSON.stringify({ fixture: 'x'.repeat(70 * 1024) }), status: 413 }
  ];
  for (const { path, role = 'santa', data, status, error } of errorCases) {
    const headers = { ...asRole(role), ...identifying };
    if (data !== undefined) headers['content-type'] = 'application/json';
    const response = await request.fetch(path, { method: data === undefined ? 'GET' : 'POST', headers, data });
    expect(response.status(), path).toBe(status);
    expectPrivateHeaders(response.headers(), path);
    const body = await response.json();
    expect(body).toEqual({ error: error ?? expect.any(String) });
    for (const value of [...Object.values(identifying), 'invalid-oracle-role']) {
      expect(body.error, path).not.toContain(value);
    }
  }
  await expectJson(await request.get('/api/test/clock'), 200, clockBefore);
});

test('[ORA-804-3] retention record documents application logging and the open IT decision', async () => {
  const record = await readFile(new URL('../../docs/go-live/logging-and-retention.md', import.meta.url), 'utf8');
  for (const statement of ['No request log', 'No analytics', 'No per-user activity log',
    'Retention of application logs: none', 'IT security log: UNKNOWN']) {
    expect(record).toContain(statement);
  }
});

function installTransportGuards() {
  const calls = [];
  Object.defineProperty(window, 'oracleTrackingCalls', { value: calls });
  navigator.sendBeacon = () => {
    calls.push('sendBeacon');
    return false;
  };
  for (const name of ['WebSocket', 'EventSource']) {
    window[name] = class {
      constructor() {
        calls.push(name);
        throw new Error(name + ' is outside the browser contract');
      }
    };
  }
}

for (const [index, actor] of roles.entries()) {
  test('[ORA-804-' + (index + 4) + '] ' + actor.label + ' leaves no browser tracking state', async ({ page, context, baseURL }) => {
    test.setTimeout(90_000);
    const origin = new URL(baseURL).origin;
    const external = [];
    const assets = new Map();
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.protocol === 'data:' || url.origin === origin) return route.continue();
      return route.abort();
    });
    context.on('request', request => {
      const url = new URL(request.url());
      if (url.protocol !== 'data:' && url.origin !== origin) external.push(url.origin);
    });
    page.on('response', response => {
      const url = new URL(response.url());
      const type = response.request().resourceType();
      if (url.origin === origin && (['script', 'stylesheet', 'image'].includes(type) || url.pathname === '/')) {
        assets.set(url.pathname, response);
      }
    });
    await page.addInitScript(installTransportGuards);
    await gotoAs(page, actor.role, '#/', actor);

    const nav = page.getByTestId('nav');
    const links = await nav.locator('a[data-testid^="nav-"]').evaluateAll(items => items.map(link => ({
      hash: link.getAttribute('href'), id: link.getAttribute('data-testid').slice(4)
    })));
    for (const link of [null, ...links]) {
      if (link) {
        expect(link.hash).toMatch(/^#\//);
        // Keep the same document so telemetry and storage cannot disappear between checks.
        await page.evaluate(href => { window.location.hash = href; }, link.hash);
        await expectHash(page, link.hash);
        await expect(page.getByTestId('page-' + link.id)).toBeVisible();
        await page.locator('body[data-ready="true"]').waitFor();
      }
      const state = await page.evaluate(() => ({
        keys: Object.keys(sessionStorage),
        localCount: localStorage.length,
        cookie: document.cookie,
        calls: window.oracleTrackingCalls
      }));
      expect(state.keys.every(key => ['sc.role', 'sc.hall'].includes(key))).toBe(true);
      expect(state.localCount).toBe(0);
      expect(state.cookie).toBe('');
      expect(state.calls).toEqual([]);
      expect(await context.cookies()).toEqual([]);
    }
    for (const [path, response] of assets) {
      const headers = await response.allHeaders();
      expectPrivateHeaders(headers, path);
      if (response.ok() && !/^image\/(?!svg\+xml)/i.test(headers['content-type'] ?? '')) {
        expectPrivateAsset(await response.text(), path);
      }
    }
    expect(external).toEqual([]);
  });
}
