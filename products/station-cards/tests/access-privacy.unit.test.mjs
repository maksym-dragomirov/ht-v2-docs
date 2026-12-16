import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { forbiddenPatterns } from './access-privacy-support.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(resolve(root, path), 'utf8');

test('[AC-8041] requests and failed requests leave no identifying process output', { timeout: 10_000 }, async () => {
  for (const testApi of [true, false]) {
    const env = { ...process.env, PORT: '0', DB_PATH: ':memory:', SEED: '1' };
    delete env.ENABLE_TEST_API;
    if (testApi) env.ENABLE_TEST_API = '1';
    const server = spawn(process.execPath, ['app/server.mjs'], { cwd: root, env });
    let stdout = '', stderr = '';
    const ready = new Promise(resolve => {
      server.stdout.setEncoding('utf8').on('data', chunk => {
        stdout += chunk;
        const line = stdout.match(/Station Cards on (http:\/\/127\.0\.0\.1:\d+) \(6 roles; no request logging\)/);
        if (line) resolve(line);
      });
    });
    server.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    const closed = once(server, 'close');
    try {
      const match = await Promise.race([ready, closed.then(() => null), delay(3000, null, { ref: false })]);
      assert.ok(match, stdout + stderr);
      const [, url] = match;
      const headers = { 'x-role': 'santa', 'x-hall': '3', 'user-agent': 'AuditProbe/1', cookie: 'a=b',
        'x-forwarded-for': '10.1.2.3', referer: url + '/audit-probe' };
      const cases = testApi ? [
        ['/api/health', 200], ['/', 200], ['/ui/shell.mjs', 200], ['/static/app.css', 200],
        ['/api/nope', 404], ['/api/test/boom', 500], ['/api/test/probe/PERM-04', 403, { 'x-role': 'anyone' }],
        ['/api/health', 400, { 'x-role': 'bogus' }], ['/api/test/clock', 400, {}, 'invalid json'],
        ['/api/test/clock', 413, {}, 'x'.repeat(70 * 1024)]
      ] : [['/api/test/routes', 404]];
      for (const [path, status, extra, body] of cases) {
        const response = await fetch(url + path, {
          headers: { ...headers, ...extra, ...(body ? { 'content-type': 'application/json' } : {}) },
          method: body ? 'POST' : 'GET', body
        });
        assert.equal(response.status, status, path);
        await response.arrayBuffer();
      }
      await delay(300);
      assert.deepEqual((stdout + stderr).split(/\r?\n/).filter(Boolean), [match[0]]);
      assert.doesNotMatch(stdout + stderr, /AuditProbe|10\.1\.2\.3|\/api\/|boom|\b(?:GET|POST)\b|x-role/i);
    } finally {
      server.kill();
      await closed;
    }
  }
});

test('[AC-8042] app source exposes no logging or tracking interfaces', () => {
  const violations = [];
  for (const entry of readdirSync(resolve(root, 'app'), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = resolve(entry.parentPath, entry.name).slice(root.length).replaceAll('\\', '/');
    const content = read(path);
    const check = pattern => { if (pattern.test(content)) violations.push(`${path}: ${pattern}`); };
    if (/^app\/(index\.html$|ui\/|shared\/|static\/)/.test(path)) {
      violations.push(...forbiddenPatterns(content).map(pattern => `${path}: ${pattern}`));
    }
    if (/^app\/(ui\/|shared\/)/.test(path)) check(/\bconsole\s*\./i);
    if (/^app\/(modules\/)?[^/]+\.mjs$/.test(path)) {
      check(/process\.(?:stdout|stderr)/i);
      const calls = content.match(/\bconsole\s*\.\s*\w+/gi) ?? [];
      const expected = path === 'app/server.mjs' ? ['console.log'] : [];
      if (calls.join(',') !== expected.join(',')) violations.push(`${path}: unexpected console calls ${calls}`);
    }
    if (path !== 'app/db.mjs') check(/writeFile|appendFile|createWriteStream|writeSync|syslog/i);
    if (path.startsWith('app/modules/')) check(/remoteAddress|x-forwarded-for|user-agent|rawHeaders|\breq\.headers\b|\bctx\.req\b/i);
  }
  assert.deepEqual(violations, []);
});

test('[AC-8043] the schema and retention record contain no activity log', () => {
  const tableName = /(^|_)(log|logs|audit|visit|visits|session|sessions|analytics|activity|event|events|login|logins|user|users|account|accounts|pageview|pageviews|reads?)(_|$)/i;
  const columnName = /^(user|username|user_id|author|actor|ip|ip_address|session|session_id|user_agent|agent|shift|who|email|created_by|updated_by|read_at|viewed_at|seen_at|accessed_at|last_login)$/i;
  const db = openDb(':memory:');
  try {
    db.migrate(resolve(root, 'migrations'));
    db.seed(resolve(root, 'seed'));
    for (const { name, type } of db.all("SELECT name, type FROM sqlite_schema WHERE type IN ('table', 'view')")) {
      if (!['card_history', 'schema_migrations'].includes(name)) assert.doesNotMatch(name, tableName);
      if (type !== 'table') continue;
      for (const column of db.all('SELECT name FROM pragma_table_xinfo(?)', name)) {
        assert.doesNotMatch(column.name, columnName, `${name}.${column.name}`);
      }
    }
  } finally { db.close(); }
  const record = read('docs/go-live/logging-and-retention.md');
  for (const statement of ['No request log', 'No analytics', 'No per-user activity log',
    'Retention of application logs: none', 'IT security log: UNKNOWN']) assert.ok(record.includes(statement), statement);
});
