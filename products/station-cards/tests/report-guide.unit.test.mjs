import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolve } from 'node:path';
import { openDb } from '../app/db.mjs';
import { start } from '../app/server.mjs';
import { buildGuideReport } from '../app/modules/report-guide.api.mjs';

const hidden = { count: null, suppressed: true };
const shown = count => ({ count, suppressed: false });
const month = '2026-12';

function freshDb(t) {
  const db = openDb(':memory:');
  t.after(() => db.close());
  db.migrate(resolve(import.meta.dirname, '../migrations'));
  db.seed(resolve(import.meta.dirname, '../seed'));
  return db;
}

test('[AC-7021] [AC-7022] suppresses each event count independently at k 2, 5 and 10', t => {
  const db = freshDb(t);
  for (const [k, source, expected] of [
    [2, 'config', [[shown(14), shown(5)], [shown(7), shown(16)], [shown(2), shown(9)]]],
    [5, 'default', [[shown(14), shown(5)], [shown(7), shown(16)], [hidden, shown(9)]]],
    [10, 'config', [[shown(14), hidden], [hidden, shown(16)], [hidden, hidden]]]
  ]) {
    const report = buildGuideReport(db, 1, { k, source, month });
    assert.equal(report.min_group_size, k);
    assert.equal(report.min_group_size_source, source);
    assert.deepEqual(report.months, expected.map(([newAsks, alreadyThere], index) =>
      ({ month: `2026-${10 + index}`, new: newAsks, already_there: alreadyThere })));
    assert.equal(report.sheets_in_binders, 17);
    assert.equal(report.open_questions, 4);
  }
});

test('[AC-7021] [AC-7022] leaves zero visible in months with or without a row', t => {
  const db = freshDb(t);
  db.run("INSERT INTO guide_ask_count (hall_id, month, new, repeat) VALUES (3, '2026-10', 0, 3)");
  const report = buildGuideReport(db, 3, { k: 5, source: 'default', month });
  assert.deepEqual(report.months, [hidden, shown(0), shown(0)].map((alreadyThere, index) =>
    ({ month: `2026-${10 + index}`, new: shown(0), already_there: alreadyThere })));
  assert.equal(report.sheets_in_binders, 0);
  assert.equal(report.open_questions, 0);
});

test('[AC-7021] counts printed and open questions at retired stations too', t => {
  const db = freshDb(t);
  db.run('UPDATE station SET retired = 1 WHERE hall_id = 1');
  const report = buildGuideReport(db, 1, { k: 5, source: 'default', month });
  assert.equal(report.sheets_in_binders, 17);
  assert.equal(report.open_questions, 4);
});

test('[AC-7022] the HTTP route reads the configured threshold', async t => {
  const app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: true });
  t.after(() => app.close());
  const clock = await fetch(app.url + '/api/test/clock', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ now: '2026-12-15T10:00:00Z' })
  });
  assert.equal(clock.status, 200);
  app.db.run("UPDATE config SET value = '10' WHERE key = 'min_group_size'");
  const response = await fetch(app.url + '/api/report/halls/1/guide', { headers: { 'x-role': 'santa' } });
  assert.equal(response.status, 200);
  const report = await response.json();
  assert.equal(report.min_group_size, 10);
  assert.equal(report.min_group_size_source, 'config');
  assert.deepEqual(report.months[0], { month: '2026-10', new: shown(14), already_there: hidden });
  assert.equal(report.sheets_in_binders, 17);
  assert.equal(report.open_questions, 4);
});
