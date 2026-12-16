import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonOf } from '../app/modules/guide-review.api.mjs';

test('[AC-6101] December dates belong to their own calendar year', () => {
  assert.equal(seasonOf('2026-12-15', 9), '2026');
  assert.equal(seasonOf('2026-12-31', 12), '2026');
});

test('[AC-6101] January dates belong to the season that started last year', () => {
  assert.equal(seasonOf('2027-01-10', 9), '2026');
  assert.equal(seasonOf('2027-01-10', 1), '2027');
});

test('[AC-6101] September 1 starts the season, August 31 does not', () => {
  assert.equal(seasonOf('2026-09-01', 9), '2026');
  assert.equal(seasonOf('2026-08-31', 9), '2025');
});

test('[AC-6101] the default start month is 9', () => {
  assert.equal(seasonOf('2026-08-31'), '2025');
  assert.equal(seasonOf('2026-09-01'), '2026');
});

test('[AC-6101] start month 12 keeps November in the previous season', () => {
  assert.equal(seasonOf('2026-11-30', 12), '2025');
  assert.equal(seasonOf('2026-12-01', 12), '2026');
});

import { openDb } from '../app/db.mjs';
import { routes as reviewRoutes } from '../app/modules/guide-review.api.mjs';
import { fileURLToPath } from 'node:url';

test('[AC-6112] confirmed delete removes the translations of question 3 and no others', async () => {
  const db = openDb(':memory:');
  db.migrate(fileURLToPath(new URL('../migrations', import.meta.url)));
  db.seed(fileURLToPath(new URL('../seed', import.meta.url)));
  assert.equal(db.get('PRAGMA foreign_keys').foreign_keys, 1);
  const own = () => db.all('SELECT * FROM guide_question_text WHERE question_id = 3');
  const others = () => db.all('SELECT * FROM guide_question_text WHERE question_id <> 3 ORDER BY question_id, language');
  assert.ok(own().length > 0);
  const untouched = others();
  const route = reviewRoutes.find(r => r.method === 'DELETE' && r.path === '/api/stations/:stationId/guide/questions/:questionId');
  const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
  const result = await route.handler({ db, fail, requireScope() {}, params: { stationId: '4', questionId: '3' }, query: { confirm: 'yes' }, body: {} });
  assert.equal(result.removed, 3);
  assert.equal(db.get('SELECT id FROM guide_question WHERE id = 3'), undefined);
  assert.deepEqual(own(), []);
  assert.deepEqual(others(), untouched);
});
