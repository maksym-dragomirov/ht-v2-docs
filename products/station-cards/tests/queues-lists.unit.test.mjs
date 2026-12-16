import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { listQueues, cardsCount } from '../app/modules/queues-lists.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const codes = list => list.rows.map(r => r.code);

function freshDb() {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  db.seed(resolve(root, 'seed'));
  return db;
}

function makeAllCurrent(db) {
  db.run(`UPDATE card SET status='needs_replacement' WHERE status='needs_update'`);
  db.run(`UPDATE card SET status='current' WHERE status='needs_replacement'`);
}

test('[AC-4011] update lists five needs_update cards, replace lists K-015', () => {
  const q = listQueues(freshDb(), null);
  assert.deepEqual(codes(q.update), ['K-021', 'K-116', 'K-137', 'K-138', 'K-139']);
  assert.deepEqual(codes(q.replace), ['K-015']);
  assert.equal(q.update.count, 5);
  assert.deepEqual(q.update.rows[0], {
    code: 'K-021', title: 'Fit the terminal', board: 'EL-02', hall: 'Electronics', hallId: 1,
    station: 'Soldering', stationId: 3, responsible: 'setup technician', revision: 1
  });
});

test('[AC-4011] retired cards are left out and the count follows', () => {
  const db = freshDb();
  db.run(`UPDATE card SET retired=1 WHERE code='K-116'`);
  const q = listQueues(db, null);
  assert.deepEqual(codes(q.update), ['K-021', 'K-137', 'K-138', 'K-139']);
  assert.equal(q.update.count, 4);
  assert.equal(cardsCount(db, null), 5);
});

test('[AC-4012] a station without responsible gives responsible null', () => {
  const db = freshDb();
  db.run('UPDATE station SET responsible_id=NULL WHERE id=3');
  const q = listQueues(db, null);
  assert.equal(q.update.rows.find(r => r.code === 'K-021').responsible, null);
  assert.equal(q.replace.rows.find(r => r.code === 'K-015').responsible, null);
});

test('[AC-4012] all current gives empty lists and zero count', () => {
  const db = freshDb();
  db.run('UPDATE station SET responsible_id=NULL WHERE id=3');
  makeAllCurrent(db);
  const q = listQueues(db, null);
  assert.deepEqual(q.update, { count: 0, rows: [] });
  assert.deepEqual(q.replace, { count: 0, rows: [] });
  assert.equal(cardsCount(db, null), 0);
});

test('[AC-4012] hall 2 is empty while hall 1 keeps its lists', () => {
  const db = freshDb();
  assert.deepEqual(codes(listQueues(db, 2).update), []);
  assert.deepEqual(codes(listQueues(db, 2).replace), []);
  assert.equal(listQueues(db, 1).update.count, 5);
  assert.equal(listQueues(db, 1).replace.count, 1);
});

test('[AC-4021] count is six for all halls and for hall 1', () => {
  const db = freshDb();
  assert.equal(cardsCount(db, null), 6);
  assert.equal(cardsCount(db, 1), 6);
});

test('[AC-4022] hall 2 count is zero', () => {
  assert.equal(cardsCount(freshDb(), 2), 0);
});

test('[AC-4013] hall scope includes only the actor hall rows', () => {
  const db = freshDb();
  db.run(`UPDATE card SET station_id=(SELECT id FROM station WHERE hall_id=2 AND retired=0 ORDER BY id LIMIT 1) WHERE code IN ('K-021','K-015')`);
  const own = listQueues(db, 1);
  const other = listQueues(db, 2);
  assert.deepEqual(codes(own.update), ['K-116', 'K-137', 'K-138', 'K-139']);
  assert.deepEqual(codes(own.replace), []);
  assert.deepEqual(codes(other.update), ['K-021']);
  assert.deepEqual(codes(other.replace), ['K-015']);
  assert.equal(other.update.rows[0].hallId, 2);
  assert.equal(cardsCount(db, 1), 4);
  assert.equal(cardsCount(db, 2), 2);
});
