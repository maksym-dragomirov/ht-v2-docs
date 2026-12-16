import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { listHalls, getHall, stationTiles } from '../app/modules/register-halls.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function freshDb() {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  db.seed(resolve(root, 'seed'));
  return db;
}

test('[AC-1011] lists six seeded halls with their station counts', () => {
  const halls = listHalls(freshDb(), null);
  assert.deepEqual(halls.map(h => h.id), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(halls.map(h => h.stations), [9, 3, 3, 3, 3, 3]);
  assert.equal(halls[1].name, 'Woodcraft');
  assert.equal(halls[1].icon, 'saw');
  assert.deepEqual(Object.keys(halls[0]).sort(), ['icon', 'id', 'name', 'redBell', 'stations', 'yellowBell']);
});

test('[AC-1011] omits a retired station from counts and a retired hall from the list', () => {
  const db = freshDb();
  db.run('UPDATE station SET retired=1 WHERE id=1');
  assert.equal(listHalls(db, null)[0].stations, 8);
  assert.deepEqual(stationTiles(db, { hallId: 1 }).map(t => t.id), [2, 3, 4, 5, 6, 7, 8, 9]);
  db.run('UPDATE hall SET retired=1 WHERE id=6');
  assert.equal(listHalls(db, null).length, 5);
  assert.equal(getHall(db, 6), null);
});

test('[AC-1012] gives Electronics 4 red and 4 yellow bells and every other hall none', () => {
  const halls = listHalls(freshDb(), null);
  assert.deepEqual([halls[0].redBell, halls[0].yellowBell], [4, 4]);
  for (const hall of halls.slice(1)) assert.deepEqual([hall.redBell, hall.yellowBell], [0, 0]);
});

test('[AC-1012] counts one open request and three open questions, and an empty hall as zero', () => {
  const db = freshDb();
  db.run(`INSERT INTO hall(id,name) VALUES (7,'Test hall')`);
  db.run(`INSERT INTO station(id,hall_id,name) VALUES (25,7,'S1')`);
  db.run(`INSERT INTO board(id,code,name) VALUES (15,'TT-01','T')`);
  db.run(`INSERT INTO card(id,code,station_id,board_id,title) VALUES (900,'K-900',25,15,'T')`);
  db.run(`INSERT INTO change_request(id,station_id,board_id,reason,created_at) VALUES (10,25,15,'x','2026-12-15T10:00:00Z')`);
  for (const q of ['Q1', 'Q2', 'Q3']) db.run(`INSERT INTO guide_question(station_id,topic,question,state) VALUES (25,'How the work goes',?,'open')`, q);
  db.run(`INSERT INTO hall(id,name) VALUES (8,'Empty hall')`);
  db.run(`INSERT INTO station(id,hall_id,name) VALUES (26,8,'S2')`);
  const busy = getHall(db, 7);
  assert.deepEqual([busy.stations, busy.redBell, busy.yellowBell], [1, 1, 3]);
  const empty = getHall(db, 8);
  assert.deepEqual([empty.redBell, empty.yellowBell], [0, 0]);
});

test('[AC-1021] gives the Soldering tile its counts, responsible role, notes, guide and bells', () => {
  const db = freshDb();
  const [soldering] = stationTiles(db, { stationId: 3 });
  assert.deepEqual(soldering, { id: 3, hallId: 1, name: 'Soldering', responsible: 'setup technician', workers: 3, cards: 7, redBell: 2, yellowBell: 1, openNotes: 1, guideSheets: 3 });
  assert.deepEqual(stationTiles(db, { hallId: 1 }).find(t => t.id === 3), soldering);
});

test('[AC-1022] leaves Lathe responsible null and gives Component fitting no notes or bells', () => {
  const db = freshDb();
  const [lathe] = stationTiles(db, { stationId: 11 });
  assert.equal(lathe.responsible, null);
  assert.equal(lathe.hallId, 2);
  assert.equal(lathe.openNotes, 1);
  const [fitting] = stationTiles(db, { stationId: 2 });
  assert.deepEqual([fitting.openNotes, fitting.yellowBell, fitting.redBell, fitting.guideSheets], [0, 0, 0, 2]);
  assert.equal(fitting.responsible, 'setup technician');
});

test('[AC-1021] omits a retired station from the Electronics hall tiles and keeps Soldering', () => {
  const db = freshDb();
  assert.ok(stationTiles(db, { hallId: 1 }).some(t => t.id === 2));
  db.run('UPDATE station SET retired=1 WHERE id=2');
  assert.deepEqual(stationTiles(db, { hallId: 1 }).map(t => t.id), [1, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(stationTiles(db, { stationId: 2 }), []);
});
