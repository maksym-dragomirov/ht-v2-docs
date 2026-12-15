// Station Cards harness: HTTP server, module discovery, permission check, static files, test API.
// Platform-owned (locked): epics add files under app/modules and app/ui, never edit this one.
// Privacy (NFR-03): nothing here logs requests, reads or users, and there is no analytics.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { env } from 'node:process';
import { openDb, removeDbFiles } from './db.mjs';
import { identify } from './identity.mjs';
import { can, PERMS, ROUTE_PERMS, ROLES, registerRoutes } from './permissions.mjs';

const appDir = dirname(fileURLToPath(import.meta.url));
const migrationsDir = resolve(appDir, '../migrations');
const seedDir = resolve(appDir, '../seed');
const BODY_LIMIT = 64 * 1024;
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const TYPES = {
  '.html': 'text/html', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json', '.txt': 'text/plain'
};

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function compile(route) {
  const names = [];
  const pattern = route.path.split('/').map(seg => {
    if (!seg.startsWith(':')) return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    names.push(seg.slice(1));
    return '([^/]+)';
  }).join('/');
  return { ...route, names, regex: new RegExp('^' + pattern + '$') };
}

async function discoverModules() {
  const routes = [];
  const dir = resolve(appDir, 'modules');
  const files = (await readdir(dir)).filter(f => f.endsWith('.api.mjs')).sort();
  for (const file of files) {
    const mod = await import(pathToFileURL(resolve(dir, file)).href);
    if (!Array.isArray(mod.routes)) throw new Error(`${file}: must export routes`);
    for (const r of mod.routes) {
      const where = `${file}: ${r?.method} ${r?.path}`;
      if (!METHODS.includes(r?.method)) throw new Error(`${where}: bad method`);
      if (typeof r.path !== 'string' || !r.path.startsWith('/api/')) throw new Error(`${where}: path must start with /api/`);
      if (r.path === '/api/ui-modules' || r.path.startsWith('/api/test/')) throw new Error(`${where}: reserved path`);
      if (!ROUTE_PERMS.includes(r.perm)) throw new Error(`${where}: perm must be one of ${ROUTE_PERMS.join(', ')}`);
      if (typeof r.handler !== 'function') throw new Error(`${where}: handler must be a function`);
      routes.push(r);
    }
  }
  return routes;
}

async function readBody(req) {
  if (Number(req.headers['content-length']) > BODY_LIMIT) return { tooBig: true };
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= BODY_LIMIT) chunks.push(chunk);
  }
  return size > BODY_LIMIT ? { tooBig: true } : { buf: Buffer.concat(chunks) };
}

const isoOf = date => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

export async function start({
  port = env.PORT === undefined ? 43290 : Number(env.PORT),
  host = '127.0.0.1',
  dbPath = env.DB_PATH ?? './data/station-cards.db',
  seed = env.SEED === '1',
  testApi = env.ENABLE_TEST_API === '1'
} = {}) {
  const state = { db: null, clock: null };
  const openFresh = () => {
    const db = openDb(dbPath);
    db.migrate(migrationsDir);
    if (seed) db.seed(seedDir);
    return db;
  };
  state.db = openFresh();
  const now = () => state.clock ? new Date(state.clock) : new Date();

  const builtin = [
    { method: 'GET', path: '/api/ui-modules', perm: 'public', handler: async () => ({
      modules: (await readdir(resolve(appDir, 'ui'))).filter(f => /^[\w-]+\.page\.mjs$/.test(f)).sort().map(f => '/ui/' + f)
    }) }
  ];
  if (testApi) {
    builtin.push(
      { method: 'POST', path: '/api/test/reset', perm: 'public', handler: () => {
        state.db.close();
        if (dbPath !== ':memory:') removeDbFiles(resolve(dbPath));
        state.clock = null;
        state.db = openFresh();
        return { ok: true };
      } },
      { method: 'POST', path: '/api/test/clock', perm: 'public', handler: ctx => {
        const { now: value } = ctx.body;
        if (value !== null && (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(value) || Number.isNaN(Date.parse(value)))) {
          throw new HttpError(400, 'now must be an ISO UTC time or null');
        }
        state.clock = value === null ? null : new Date(value);
        if (value === null) state.db.run("DELETE FROM config WHERE key = '_test_clock'");
        else state.db.run("INSERT OR REPLACE INTO config (key, value) VALUES ('_test_clock', ?)", isoOf(state.clock));
        return { now: value === null ? null : isoOf(state.clock) };
      } },
      { method: 'GET', path: '/api/test/clock', perm: 'public', handler: ctx => ({ now: ctx.iso(), frozen: state.clock !== null }) },
      { method: 'GET', path: '/api/test/routes', perm: 'public', handler: () => ({
        routes: registeredRoutes.map(({ method, path, perm }) => ({ method, path, perm }))
      }) },
      { method: 'GET', path: '/api/test/boom', perm: 'public', handler: () => { throw new Error('boom: internal detail'); } }
    );
    // Probes: one protected route per permission, so the matrix can be tested over HTTP.
    for (const perm of Object.keys(PERMS)) {
      const handler = ctx => ({ ok: true, role: ctx.role, hallScope: ctx.hallScope });
      builtin.push(
        { method: 'GET', path: `/api/test/probe/${perm}`, perm, handler },
        { method: 'GET', path: `/api/test/halls/:hallId/probe/${perm}`, perm, handler }
      );
    }
  }
  const registeredRoutes = [...builtin, ...await discoverModules()];
  const seen = new Set();
  for (const r of registeredRoutes) {
    const key = r.method + ' ' + r.path.replace(/:\w+/g, ':');
    if (seen.has(key)) throw new Error('Duplicate route ' + key);
    seen.add(key);
  }
  registerRoutes(registeredRoutes);
  const compiled = registeredRoutes.map(compile);

  let allowed = [];
  const send = (res, status, value, type = 'application/json') => {
    res.writeHead(status, { 'content-type': type + '; charset=utf-8' });
    res.end(type === 'application/json' ? JSON.stringify(value) : value);
  };

  async function serveStatic(res, pathname) {
    let file = null;
    const parts = pathname.split('/').slice(1);
    if (pathname === '/') file = resolve(appDir, 'index.html');
    else if (/^\/(ui|shared)\/[\w.-]+\.mjs$/.test(pathname)) file = resolve(appDir, pathname.slice(1));
    else if (parts[0] === 'static' && parts.length > 1 && parts.every(p => /^[\w.-]+$/.test(p) && p !== '.' && p !== '..')) {
      file = resolve(appDir, pathname.slice(1));
    }
    if (!file || !file.startsWith(appDir + sep)) return false;
    try {
      const ext = file.slice(file.lastIndexOf('.'));
      send(res, 200, await readFile(file), TYPES[ext] ?? 'application/octet-stream');
      return true;
    } catch { return false; }
  }

  async function handle(req, res) {
    res.setHeader('content-security-policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('x-frame-options', 'DENY');
    res.setHeader('referrer-policy', 'no-referrer');
    res.setHeader('cache-control', 'no-store');
    if (!allowed.includes(req.headers.host) || (req.headers.origin && !allowed.includes(req.headers.origin.replace(/^http:\/\//, '')))) {
      return send(res, 403, { error: 'Forbidden' });
    }
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch { return send(res, 400, { error: 'Bad request' }); }
    const { pathname } = url;
    if (!pathname.startsWith('/api/')) {
      if (req.method === 'GET' && await serveStatic(res, pathname)) return;
      return send(res, 404, { error: 'Not found' });
    }
    let params = null;
    let route = null;
    for (const c of compiled) {
      if (c.method !== req.method) continue;
      const m = c.regex.exec(pathname);
      if (!m) continue;
      try { params = Object.fromEntries(c.names.map((n, i) => [n, decodeURIComponent(m[i + 1])])); } catch { return send(res, 400, { error: 'Bad request' }); }
      route = c;
      break;
    }
    if (!route) return send(res, 404, { error: 'Not found' });

    const who = identify(req.headers);
    if (who.error) return send(res, 400, { error: who.error });
    const { role, hall } = who;
    if (!can(role, route.perm, { hallId: params.hallId, actorHall: hall })) return send(res, 403, { error: 'Forbidden' });

    let body = {};
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      const type = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
      if (type && type !== 'application/json') return send(res, 415, { error: 'Content-Type must be application/json' });
      const read = await readBody(req);
      if (read.tooBig) { res.setHeader('connection', 'close'); return send(res, 413, { error: 'Body too large' }); }
      if (read.buf.length) {
        if (!type) return send(res, 415, { error: 'Content-Type must be application/json' });
        try { body = JSON.parse(read.buf.toString('utf8')); } catch { return send(res, 400, { error: 'Invalid JSON' }); }
        if (body === null || typeof body !== 'object' || Array.isArray(body)) return send(res, 400, { error: 'Body must be a JSON object' });
      }
    }

    const hallScope = role === 'hall-responsible' || role === 'station-responsible' ? hall : null;
    const ctx = {
      db: state.db, params, query: Object.fromEntries(url.searchParams), body, role, hall, hallScope,
      now, iso: () => isoOf(now()), today: () => isoOf(now()).slice(0, 10), month: () => isoOf(now()).slice(0, 7),
      json: (status, value) => ({ status, body: value }),
      fail: (status, message) => { throw new HttpError(status, message); },
      requireScope: hallId => { if (hallScope !== null && Number(hallId) !== hallScope) throw new HttpError(403, 'Forbidden'); }
    };
    try {
      const result = await route.handler(ctx);
      if (result === undefined) { res.writeHead(204); return res.end(); }
      const structured = Number.isInteger(result?.status) && Object.keys(result).every(k => k === 'status' || k === 'body');
      return structured ? send(res, result.status, result.body ?? null) : send(res, 200, result);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message });
      return send(res, 500, { error: 'Internal error' });
    }
  }

  const server = createServer((req, res) => {
    handle(req, res).catch(() => { if (!res.headersSent) send(res, 500, { error: 'Internal error' }); else res.end(); });
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(port, host, ok); });
  const actualPort = server.address().port;
  allowed = [`127.0.0.1:${actualPort}`, `localhost:${actualPort}`];
  return {
    server, port: actualPort, url: `http://127.0.0.1:${actualPort}`, routes: registeredRoutes,
    get db() { return state.db; },
    close: () => new Promise(ok => { server.closeAllConnections(); server.close(() => { state.db.close(); ok(); }); })
  };
}

if (import.meta.main) {
  const app = await start();
  console.log(`Station Cards on ${app.url} (${ROLES.length} roles; no request logging)`);
}
