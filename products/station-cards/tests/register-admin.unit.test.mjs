import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { listAdminHalls, listAdminStations } from '../app/modules/register-admin.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function freshDb() {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  db.seed(resolve(root, 'seed'));
  return db;
}

test('[AC-1056] lists every seeded hall with Electronics at 9 stations', () => {
  const db = freshDb();
  const halls = listAdminHalls(db);
  assert.equal(halls.length, 6);
  const electronics = halls.find(h => h.id === 1);
  assert.equal(electronics.stations, db.get('SELECT COUNT(*) AS n FROM station WHERE hall_id = 1 AND retired = 0').n);
  assert.equal(electronics.stations, 9);
});

test('[AC-1056] a new hall is listed as active with 0 stations', () => {
  const db = freshDb();
  db.run("INSERT INTO hall (name, icon, retired) VALUES ('Test hall', 'gear', 0)");
  const hall = listAdminHalls(db).find(h => h.name === 'Test hall');
  assert.equal(hall.icon, 'gear');
  assert.equal(hall.retired, false);
  assert.equal(hall.stations, 0);
});

test('[AC-1057] Soldering shows 7 cards, 3 workers and the responsible role from the table', () => {
  const db = freshDb();
  const rows = listAdminStations(db, 1);
  assert.equal(rows.length, 9);
  const row = rows.find(s => s.id === 3);
  assert.equal(row.cards, 7);
  assert.equal(row.workers, 3);
  const role = db.get('SELECT r.role AS role FROM station s LEFT JOIN responsible r ON r.id = s.responsible_id WHERE s.id = 3').role;
  assert.equal(row.responsible, role);
});

test('[AC-1057] Lathe has no responsible and a new station starts empty', () => {
  const db = freshDb();
  assert.equal(listAdminStations(db, 2).find(s => s.id === 11).responsible, null);
  db.run("INSERT INTO station (hall_id, name, responsible_id, retired) VALUES (1, 'Test bench', NULL, 0)");
  const row = listAdminStations(db, 1).find(s => s.name === 'Test bench');
  assert.deepEqual([row.hall, row.cards, row.workers, row.responsible, row.retired], ['Electronics', 0, 0, null, false]);
});

test('[AC-1058] a retired station leaves the hall count but stays in the admin list', () => {
  const db = freshDb();
  db.run('UPDATE station SET retired = 1 WHERE id = 1');
  assert.equal(listAdminHalls(db).find(h => h.id === 1).stations, 8);
  const rows = listAdminStations(db, 1);
  assert.equal(rows.length, 9);
  assert.equal(rows.find(s => s.id === 1).retired, true);
});
