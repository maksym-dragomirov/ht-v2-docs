import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { nextCardCode } from '../app/modules/cards-lifecycle.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function freshDb() {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  db.seed(resolve(root, 'seed'));
  return db;
}

const rows = [
  [['K-014', 'K-161'], 'K-162'],
  [[], 'K-001'],
  [['K-999'], 'K-1000'],
  [['X-5', 'K-7'], 'K-008'],
];
for (const [codes, expected] of rows) {
  test(`[AC-2091] nextCardCode(${JSON.stringify(codes)}) is ${expected}`, () => {
    assert.equal(nextCardCode(codes), expected);
  });
}

test('[AC-2091] the seeded card codes give K-162 as the next code', () => {
  const codes = freshDb().all('SELECT code FROM card').map(row => row.code);
  assert.ok(codes.includes('K-161'));
  assert.equal(nextCardCode(codes), 'K-162');
});
