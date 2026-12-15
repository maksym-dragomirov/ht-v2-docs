import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { start } from '../app/server.mjs';
import { identify } from '../app/identity.mjs';
import { can, pagesFor, canOpenPage, permissionAudit, ROLES, ROUTE_PERMS } from '../app/permissions.mjs';
import { SEED } from './helpers.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fresh = ({ seed = true } = {}) => {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  if (seed) db.seed(resolve(root, 'seed'));
  return db;
};
const card = (db, code) => db.get('SELECT * FROM card WHERE code = ?', code);
const statusOf = (db, code) => card(db, code).status;
const hallBell = (db, id) => db.get('SELECT bell, yellow_bell FROM hall_tile WHERE hall_id = ?', id);

test('[P-1] migrations apply once, in order, and are tracked', () => {
  const db = fresh({ seed: false });
  const applied = db.all('SELECT name FROM schema_migrations').map(r => r.name);
  assert.equal(applied[0], '001_core.sql');
  assert.deepEqual(applied, [...applied].sort());
  assert.deepEqual(db.migrate(resolve(root, 'migrations')), []);
  const tables = db.all("SELECT name FROM sqlite_master WHERE type = 'table'").map(r => r.name);
  for (const t of ['hall', 'station', 'card', 'card_text', 'card_revision_text', 'change_request', 'card_history',
    'near_miss_note', 'guide_question', 'guide_question_text', 'guide_ask_count', 'guide_review_talk',
    'station_language_setting', 'config', 'worker', 'board', 'responsible', 'language']) assert.ok(tables.includes(t), t);
  assert.equal(db.get("SELECT value FROM config WHERE key = 'season_start_month'").value, '9');
  assert.equal(db.get("SELECT value FROM config WHERE key = 'min_group_size'").value, null);
  assert.equal(db.get('PRAGMA foreign_keys').foreign_keys, 1);
});

test('[P-2] the demo seed matches the prototype and loads only into an empty database', () => {
  const db = fresh();
  const n = t => db.get(`SELECT COUNT(*) AS n FROM ${t}`).n;
  assert.equal(n('hall'), SEED.counts.halls);
  assert.equal(n('station'), SEED.counts.stations);
  assert.equal(n('card'), SEED.counts.cards);
  assert.equal(n('change_request'), SEED.counts.requests);
  assert.equal(n('near_miss_note'), SEED.notes);
  assert.equal(n('guide_question'), SEED.guideQuestions);
  assert.equal(db.seed(resolve(root, 'seed')), false);
  // The seed file itself is idempotent.
  db.exec(readFileSync(resolve(root, 'seed/001_demo.sql'), 'utf8'));
  assert.equal(n('card_history'), 78);
  assert.equal(n('card'), SEED.counts.cards);
  assert.equal(db.all("SELECT name FROM station WHERE responsible_id IS NULL ORDER BY name").map(r => r.name).join(), 'Lathe,Ribbons and bows,Stuffing');
  assert.equal(db.all('SELECT 1 FROM card WHERE sample_image IS NULL').length > 0, true);
});

test('[P-3] starting bells match the prototype', () => {
  const db = fresh();
  assert.deepEqual(hallBell(db, SEED.halls.electronics), { bell: SEED.bells.electronicsRed, yellow_bell: SEED.bells.electronicsYellow });
  for (const id of [2, 3, 4, 5, 6]) assert.equal(hallBell(db, id).bell, 0);
  const bell = id => db.get('SELECT bell FROM station_tile WHERE station_id = ?', id).bell;
  assert.equal(bell(SEED.stations.soldering), SEED.bells.stationsRed.soldering);
  assert.equal(bell(SEED.stations.flashing), SEED.bells.stationsRed.flashing);
  assert.equal(bell(SEED.stations.boardRepair), SEED.bells.stationsRed.boardRepair);
  assert.equal(statusOf(db, 'K-014'), 'current');
  assert.equal(statusOf(db, 'K-015'), 'needs_replacement');
  assert.equal(statusOf(db, 'K-021'), 'needs_update');
  // R-4 is closed: 2.1 days from request to replaced paper.
  const closed = db.get(`SELECT cr.created_at AS a, MAX(h.at) AS b FROM change_request cr
    JOIN card_history h ON h.change_request_id = cr.id AND h.status = 'current' WHERE cr.id = ?`, SEED.requests.closed);
  assert.equal(((Date.parse(closed.b) - Date.parse(closed.a)) / 864e5).toFixed(1), String(SEED.requests.closedDays));
});

test('[P-4] a request outdates that board\'s cards at that station only, and writes history', () => {
  const db = fresh();
  const before = db.get('SELECT COUNT(*) AS n FROM card_history').n;
  const sensor = db.get("SELECT id FROM board WHERE code = 'EL-05'").id;
  db.run("INSERT INTO change_request (station_id, board_id, reason, created_at) VALUES (?, ?, 'New sensor', '2026-12-15T08:00:00Z')", SEED.stations.testing, sensor);
  const flagged = db.all("SELECT code FROM card WHERE status = 'needs_update' AND station_id = ? AND board_id = ?", SEED.stations.testing, sensor);
  assert.equal(flagged.length, 3);
  assert.equal(db.get("SELECT COUNT(*) AS n FROM card WHERE board_id = ? AND station_id <> ? AND status <> 'current'", sensor, SEED.stations.testing).n, 0);
  assert.equal(db.get('SELECT COUNT(*) AS n FROM card_history').n, before + 3);
  assert.equal(hallBell(db, 1).bell, SEED.bells.electronicsRed + 1);
  assert.throws(() => db.run("INSERT INTO change_request (station_id, board_id, reason, stop_card_ticked) VALUES (1, 1, 'x', 0)"), /CHECK/);
});

test('[P-5] the confirm guard, revision flow and history', () => {
  const db = fresh();
  const id = card(db, 'K-021').id;
  assert.throws(() => db.run("UPDATE card SET status = 'current' WHERE id = ?", id),
    /update the digital card before confirming the paper replacement/);
  db.run("INSERT OR REPLACE INTO config (key, value) VALUES ('_test_clock', '2026-12-16T09:30:00Z')");
  db.run('UPDATE card SET revision = revision + 1 WHERE id = ?', id);
  assert.equal(statusOf(db, 'K-021'), 'needs_replacement');
  db.run("UPDATE card SET status = 'current' WHERE id = ?", id);
  const rows = db.all('SELECT revision, status, change_request_id, at FROM card_history WHERE card_id = ? ORDER BY id', id);
  assert.deepEqual(rows.map(r => `${r.revision}:${r.status}`), ['1:current', '1:needs_update', '2:needs_replacement', '2:current']);
  assert.deepEqual(rows.slice(1).map(r => r.change_request_id), [2, 2, 2]);
  assert.equal(rows[3].at, '2026-12-16T09:30:00Z'); // the frozen clock reaches the triggers
  // A revision bump on a current card is linked to no request.
  const other = card(db, 'K-014').id;
  db.run('UPDATE card SET revision = 3 WHERE id = ?', other);
  assert.equal(db.get("SELECT change_request_id AS r FROM card_history WHERE card_id = ? AND status = 'needs_replacement' ORDER BY id DESC", other).r, null);
});

test('[P-6] card history is append-only', () => {
  const db = fresh();
  assert.throws(() => db.run("UPDATE card_history SET status = 'current' WHERE id = 1"), /append-only/);
  assert.throws(() => db.run('DELETE FROM card_history WHERE id = 1'), /append-only/);
  assert.throws(() => db.run("DELETE FROM card WHERE code = 'K-014'"), /append-only/);
});

test('[P-7] station languages are stored per station, English always', () => {
  const db = fresh();
  const langs = id => db.all('SELECT language FROM station_language WHERE station_id = ? ORDER BY language', id).map(r => r.language);
  assert.deepEqual(langs(SEED.stations.boardIntake), ['en', 'fr', 'pl', 'uk']);
  assert.deepEqual(langs(SEED.stations.boardRepair), ['en', 'pl']);
  assert.ok(langs(SEED.stations.soldering).includes('en'));
  db.run("INSERT INTO station_language_setting (station_id, language) VALUES (?, 'fr')", SEED.stations.lathe);
  assert.ok(langs(SEED.stations.lathe).includes('fr'));
  db.run('DELETE FROM worker WHERE station_id = ?', SEED.stations.boardIntake);
  assert.ok(langs(SEED.stations.boardIntake).includes('pl'), 'languages do not depend on workers');
});

test('[P-8] privacy by structure: no name, author, shift or time columns', () => {
  const db = fresh({ seed: false });
  const cols = t => db.all(`PRAGMA table_info(${t})`).map(c => c.name);
  assert.deepEqual(cols('near_miss_note'), ['id', 'card_id', 'month', 'text', 'handled']);
  assert.deepEqual(cols('guide_ask_count'), ['hall_id', 'month', 'new', 'repeat']);
  assert.ok(!cols('worker').some(c => /name/i.test(c)));
  for (const t of db.all("SELECT name FROM sqlite_master WHERE type = 'table'").map(r => r.name)) {
    assert.ok(!cols(t).some(c => /author|shift|created_by|asked_by|user|elf/i.test(c)), t);
  }
  assert.throws(() => db.run("INSERT INTO near_miss_note (card_id, month, text) VALUES (1, '2026-13x', 'long enough text')"));
});

test('[P-9] db.tx commits, rolls back and nests', () => {
  const db = fresh({ seed: false });
  db.tx(() => db.run("INSERT INTO hall (id, name) VALUES (1, 'A')"));
  assert.throws(() => db.tx(() => { db.run("INSERT INTO hall (id, name) VALUES (2, 'B')"); throw new Error('x'); }), /x/);
  db.tx(() => {
    db.run("INSERT INTO hall (id, name) VALUES (3, 'C')");
    assert.throws(() => db.tx(() => { db.run("INSERT INTO hall (id, name) VALUES (4, 'D')"); throw new Error('y'); }), /y/);
  });
  assert.deepEqual(db.all('SELECT id FROM hall ORDER BY id').map(r => r.id), [1, 3]);
});

test('[P-10] permission matrix', () => {
  const ok = (role, perm, opts) => can(role, perm, opts);
  for (const perm of ['PERM-01', 'PERM-02', 'PERM-05']) {
    assert.equal(ok('santa', perm), true);
    assert.equal(ok('halls-admin', perm, { hallId: 3 }), true);
    assert.equal(ok('hall-responsible', perm, { hallId: 1, actorHall: 1 }), true);
    assert.equal(ok('hall-responsible', perm, { hallId: 2, actorHall: 1 }), false);
    assert.equal(ok('hall-responsible', perm, { hallId: 1 }), false, 'scoped role without a hall');
    assert.equal(ok('station-responsible', perm, { actorHall: 1 }), true, 'no hall in the route: the handler filters by scope');
    assert.equal(ok('board-changer', perm), false);
  }
  assert.equal(ok('anyone', 'PERM-01'), false);
  assert.equal(ok('anyone', 'PERM-02'), false);
  assert.equal(ok('anyone', 'PERM-05'), true);
  assert.deepEqual(ROLES.filter(r => ok(r, 'PERM-03')), ['santa', 'board-changer']);
  assert.deepEqual(ROLES.filter(r => ok(r, 'PERM-04')), ['santa']);
  assert.equal(ok('nobody', 'PERM-01'), false);
  assert.equal(ok('santa', 'PERM-06'), false, 'PERM-06 is not a server permission');
  assert.equal(ok('anyone', 'public'), true);
});

test('[P-11] page-level matrix and landing pages', () => {
  assert.equal(pagesFor('santa').landing, '#/halls');
  assert.equal(pagesFor('board-changer').landing, '#/requests');
  assert.deepEqual(pagesFor('board-changer').sections, ['requests']);
  assert.equal(pagesFor('hall-responsible', 1).landing, '#/halls/1');
  assert.equal(pagesFor('anyone').landing, '#/home');
  assert.ok(!pagesFor('halls-admin').sections.includes('requests'));
  assert.ok(!pagesFor('halls-admin').sections.includes('report'));
  const page = (route, perm, extra) => ({ id: 'x', route, perm, ...extra });
  assert.equal(canOpenPage('santa', null, page('/report', 'PERM-04')), true);
  assert.equal(canOpenPage('halls-admin', null, page('/report', 'PERM-04')), false);
  assert.equal(canOpenPage('hall-responsible', 1, page('/halls/:hallId', 'PERM-01'), 2), false);
  assert.equal(canOpenPage('hall-responsible', 1, page('/halls/:hallId', 'PERM-01'), 1), true);
  assert.equal(canOpenPage('anyone', null, page(['/', '/home'], 'public')), true);
  // A section the platform does not reserve is decided by perm alone.
  assert.equal(canOpenPage('halls-admin', null, page('/mystery', 'PERM-01')), true);
});

test('[P-12] identity: header parsing', () => {
  assert.deepEqual(identify({}), { role: 'anyone', hall: null });
  assert.deepEqual(identify({ 'x-role': 'santa', 'x-hall': '3' }), { role: 'santa', hall: null });
  assert.deepEqual(identify({ 'x-role': 'hall-responsible', 'x-hall': '3' }), { role: 'hall-responsible', hall: 3 });
  assert.ok(identify({ 'x-role': 'root' }).error);
  assert.ok(identify({ 'x-role': 'hall-responsible', 'x-hall': 'abc' }).error);
  assert.ok(identify({ 'x-role': 'station-responsible', 'x-hall': '0' }).error);
});

test('[P-13] every registered route declares a valid perm; the test API is off by default', async () => {
  const app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: false });
  try {
    const audit = permissionAudit();
    assert.ok(audit.length >= 3);
    for (const r of audit) assert.ok(ROUTE_PERMS.includes(r.perm), `${r.method} ${r.path}`);
    assert.ok(audit.some(r => r.path === '/api/health'));
    assert.ok(!audit.some(r => r.path.startsWith('/api/test/')));
    for (const [method, path] of [['POST', '/api/test/reset'], ['POST', '/api/test/clock'], ['GET', '/api/test/routes']]) {
      const r = await fetch(app.url + path, { method, headers: { 'content-type': 'application/json' }, body: method === 'POST' ? '{}' : undefined });
      assert.equal(r.status, 404, path);
    }
    const health = await fetch(app.url + '/api/health');
    assert.deepEqual(await health.json(), { ok: true });
  } finally { await app.close(); }
});

test('[P-14] the test API (when enabled) resets the database and freezes the clock', async () => {
  const app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: true });
  const call = (method, path, body) => fetch(app.url + path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  try {
    app.db.run('DELETE FROM guide_ask_count');
    assert.equal((await call('POST', '/api/test/clock', { now: '2026-12-15T10:00:00Z' })).status, 200);
    const clock = await (await call('GET', '/api/test/clock')).json();
    assert.deepEqual(clock, { now: '2026-12-15T10:00:00Z', frozen: true });
    assert.equal((await call('POST', '/api/test/clock', { now: 'tomorrow' })).status, 400);
    assert.equal((await call('POST', '/api/test/reset')).status, 200);
    assert.equal(app.db.get('SELECT COUNT(*) AS n FROM guide_ask_count').n, 3);
    assert.equal((await (await call('GET', '/api/test/clock')).json()).frozen, false);
  } finally { await app.close(); }
});

test('[P-15] no request log: the server prints only its start line', async () => {
  const child = spawn(process.execPath, ['app/server.mjs'], {
    cwd: root, env: { ...process.env, PORT: '0', DB_PATH: ':memory:', SEED: '1', ENABLE_TEST_API: '' }
  });
  let out = '';
  child.stdout.on('data', d => { out += d; });
  child.stderr.on('data', d => { out += d; });
  const url = await new Promise((ok, fail) => {
    child.once('error', fail);
    child.stdout.on('data', d => { const m = /(http:\/\/127\.0\.0\.1:\d+)/.exec(String(d)); if (m) ok(m[1]); });
  });
  try {
    for (const path of ['/api/health', '/api/nope', '/', '/ui/shell.mjs']) await fetch(url + path, { headers: { 'x-role': 'santa' } });
    await fetch(url + '/api/health', { headers: { 'x-role': 'bogus' } });
    await new Promise(r => setTimeout(r, 200));
    assert.equal(out.trim().split('\n').length, 1, out);
  } finally { child.kill(); }
});

test('[P-16] no analytics or external URLs in the browser code', () => {
  const dirs = ['app/ui', 'app/shared'];
  const files = dirs.flatMap(d => readdirSync(resolve(root, d)).map(f => resolve(root, d, f)));
  files.push(resolve(root, 'app/index.html'), resolve(root, 'app/static/app.css'));
  for (const f of files) assert.ok(!/https?:\/\//.test(readFileSync(f, 'utf8')), f);
});
