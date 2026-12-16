import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { buildProgress, loadRequests, requestCode, roundDays } from '../app/modules/requests-list.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function freshDb() {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  db.seed(resolve(root, 'seed'));
  return db;
}

test('[AC-3051] buildProgress counts R-1 cards as 2/2 updated and 1/2 replaced', () => {
  const p = buildProgress([{ status: 'current' }, { status: 'needs_replacement' }]);
  assert.equal(p.total, 2);
  assert.equal(p.steps[1].count, 2);
  assert.equal(p.steps[1].done, true);
  assert.equal(p.steps[2].count, 1);
  assert.equal(p.steps[2].done, false);
});

test('[AC-3051] buildProgress excludes needs_update from step 2 and step 1 has no count', () => {
  const p = buildProgress([{ status: 'needs_update' }, { status: 'current' }]);
  assert.equal(p.steps[1].count, 1);
  assert.equal(p.steps[1].done, false);
  assert.equal(p.steps[2].count, 1);
  assert.equal('count' in p.steps[0], false);
  assert.equal(p.steps[0].informational, true);
});

test('[AC-3051] buildProgress with no cards is done at 0 of 0', () => {
  const p = buildProgress([]);
  assert.equal(p.total, 0);
  assert.equal(p.steps[1].done, true);
  assert.equal(p.steps[2].done, true);
});

test('[AC-3051] loadRequests gives R-1 open with progress 2/2 and 1/2', () => {
  const r1 = loadRequests(freshDb(), { id: 1 })[0];
  assert.equal(r1.state, 'open');
  assert.equal(r1.closedAt, null);
  assert.equal(r1.daysToReplace, null);
  assert.equal(r1.progress.steps[1].count, 2);
  assert.equal(r1.progress.steps[2].count, 1);
});

test('[AC-3052] loadRequests returns the seed requests newest first', () => {
  assert.deepEqual(loadRequests(freshDb()).map(r => r.id), [3, 2, 5, 1, 4]);
  assert.equal(requestCode(3), 'R-3');
});

test('[AC-3061] loadRequests marks R-4 closed in 2.1 days and four open requests', () => {
  const all = loadRequests(freshDb());
  assert.deepEqual(all.find(r => r.id === 4), all.find(r => r.id === 4));
  const r4 = all.find(r => r.id === 4);
  assert.equal(r4.state, 'closed');
  assert.equal(r4.closedAt, '2026-11-19T10:30:00Z');
  assert.equal(r4.daysToReplace, 2.1);
  assert.deepEqual(all.filter(r => r.state === 'open').map(r => r.id), [3, 2, 5, 1]);
});

test('[AC-3061] roundDays rounds to one decimal and keeps null', () => {
  assert.equal(roundDays(2.1041666), 2.1);
  assert.equal(roundDays(2.16), 2.2);
  assert.equal(roundDays(null), null);
  assert.equal(roundDays(undefined), null);
});

test('[AC-3061] loadRequests by id returns only R-4 with its closing facts and completed progress', () => {
  const found = loadRequests(freshDb(), { id: 4 });
  assert.equal(found.length, 1);
  const [r4] = found;
  assert.deepEqual(
    [r4.code, r4.state, r4.closedAt, r4.daysToReplace, r4.cards.map(c => [c.code, c.status])],
    ['R-4', 'closed', '2026-11-19T10:30:00Z', 2.1, [['K-145', 'current']]]
  );
  assert.deepEqual(r4.progress.steps.slice(1).map(s => [s.count, s.total, s.done]), [[1, 1, true], [1, 1, true]]);
});
