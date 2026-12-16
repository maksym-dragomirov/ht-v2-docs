import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { eventLabel, requestCode } from '../app/modules/cards-history.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function freshDb() {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  db.seed(resolve(root, 'seed'));
  return db;
}
const historyRows = db => db.all('SELECT id, card_id, revision, status, change_request_id, at FROM card_history ORDER BY id').map(r => ({ ...r }));
const k021Count = db => db.get(`SELECT COUNT(*) AS n FROM card_history WHERE card_id = (SELECT id FROM card WHERE code = 'K-021')`).n;

test('[AC-2111] eventLabel maps each status and passes unknown ones through', () => {
  assert.equal(eventLabel('current'), 'Current (paper in place)');
  assert.equal(eventLabel('needs_update'), 'Board changed, STOP card hangs');
  assert.equal(eventLabel('needs_replacement'), 'New revision, paper waiting to be replaced');
  assert.equal(eventLabel('archived'), 'archived');
});

test('[AC-2101] requestCode prefixes R- and keeps 0 apart from null', () => {
  assert.equal(requestCode(1), 'R-1');
  assert.equal(requestCode(0), 'R-0');
  assert.equal(requestCode(null), null);
  assert.equal(requestCode(undefined), null);
});

test('[AC-2101] raising K-021 appends exactly one needs_replacement row', () => {
  const db = freshDb();
  const before = k021Count(db);
  db.run(`UPDATE card SET revision = revision + 1 WHERE code = 'K-021'`);
  assert.equal(k021Count(db), before + 1);
  const last = db.get(`SELECT revision, status, change_request_id FROM card_history WHERE card_id = (SELECT id FROM card WHERE code = 'K-021') ORDER BY id DESC LIMIT 1`);
  assert.deepEqual({ ...last }, { revision: 2, status: 'needs_replacement', change_request_id: 2 });
  assert.equal(db.get(`SELECT status FROM card WHERE code = 'K-021'`).status, 'needs_replacement');
});

test('[AC-2102] UPDATE on card_history aborts and changes no row', () => {
  const db = freshDb();
  const before = historyRows(db);
  assert.throws(() => db.run('UPDATE card_history SET revision = 9 WHERE id = 1'), /append-only/);
  assert.deepEqual(historyRows(db), before);
});

test('[AC-2102] DELETE on card_history aborts and changes no row', () => {
  const db = freshDb();
  const before = historyRows(db);
  assert.throws(() => db.run('DELETE FROM card_history WHERE id = 1'), /append-only/);
  assert.deepEqual(historyRows(db), before);
});
