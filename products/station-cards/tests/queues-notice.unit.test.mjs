import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { openRequests } from '../app/modules/queues-notice.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const freshDb = () => {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  db.seed(resolve(root, 'seed'));
  return db;
};
const ids = rows => rows.map(r => r.id);
const setStatus = (db, code, status) => db.run('UPDATE card SET status = ? WHERE code = ?', status, code);
const makeCurrent = (db, code) => {
  setStatus(db, code, 'needs_replacement');
  setStatus(db, code, 'current');
};
const R3 = {
  id: 3, code: 'R-3', hallId: 1, hall: 'Electronics', stationId: 8, station: 'Board repair',
  responsible: 'repair technician', board: 'EL-04', boardName: 'Radio module',
  reason: 'New radio module RM-2: different antenna and test point.', filedOn: '2026-12-13', openCards: 3
};

test('[AC-4031] lists R-3, R-2, R-5, R-1 newest first and R-3 detail exactly', () => {
  const rows = openRequests(freshDb(), null);
  assert.deepEqual(ids(rows), [3, 2, 5, 1]);
  assert.deepEqual(rows[0], R3);
});

test('[AC-4032] hall 2 gets no request and hall 1 gets four', () => {
  const db = freshDb();
  assert.deepEqual(openRequests(db, 2), []);
  assert.equal(openRequests(db, 1).length, 4);
});

test('[AC-4032] R-2 leaves once K-021 is current and R-3 stays', () => {
  const db = freshDb();
  makeCurrent(db, 'K-021');
  assert.deepEqual(ids(openRequests(db, null)), [3, 5, 1]);
});

test('[AC-4032] R-3 leaves once its cards K-137, K-138, K-139 are retired', () => {
  const db = freshDb();
  db.run('UPDATE card SET retired = 1 WHERE code IN (?, ?, ?)', 'K-137', 'K-138', 'K-139');
  assert.deepEqual(ids(openRequests(db, null)), [2, 5, 1]);
});

test('[AC-4032] R-3 has responsible null when its station has none', () => {
  const db = freshDb();
  db.run('UPDATE station SET responsible_id = NULL WHERE id = 8');
  assert.equal(openRequests(db, null).find(r => r.id === 3).responsible, null);
});
