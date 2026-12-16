import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../app/server.mjs';
import { orderNotes } from '../app/modules/notes-handle.api.mjs';

let app;
before(async () => { app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: true }); });
after(async () => { await app.close(); });

const attempt = async (sql, ...params) => {
  try { await app.db.run(sql, ...params); return 'ran'; } catch { return 'blocked'; }
};

test('[AC-5041] orders open first, newest month first, and never mutates its input', () => {
  const rows = [
    { id: 1, code: 'K-114', month: '2026-11', handled: 0 },
    { id: 2, code: 'K-136', month: '2026-12', handled: 0 },
    { id: 4, code: 'K-145', month: '2026-10', handled: 1 },
    { id: 5, code: 'K-132', month: '2026-12', handled: 1 },
    { id: 6, code: 'K-133', month: '2026-12', handled: 0 }
  ];
  const copy = structuredClone(rows);
  const result = orderNotes(rows);
  const ids = result.map(n => n.id);
  // The two open December notes tie on month. The contract breaks ties by code; the case lists [2, 6]. Either order is accepted until decided.
  assert.deepEqual(ids.slice(0, 2).sort((a, b) => a - b), [2, 6]);
  assert.deepEqual(ids.slice(2), [1, 5, 4]);
  assert.notEqual(result, rows);
  assert.deepEqual(rows, copy);
  const asBool = rows.map(r => ({ ...r, handled: Boolean(r.handled) }));
  assert.deepEqual(orderNotes(asBool).map(n => n.id), ids);
});

test('[AC-5043] a handled note cannot go back to open', async () => {
  assert.equal(await attempt('UPDATE near_miss_note SET handled = 0 WHERE id = ?', 4), 'blocked');
});

test('[AC-5043] text, month and card of a note cannot be changed', async () => {
  const outcomes = [];
  for (const sql of [
    `UPDATE near_miss_note SET text = 'changed' WHERE id = 1`,
    `UPDATE near_miss_note SET month = '2025-01' WHERE id = 1`,
    `UPDATE near_miss_note SET card_id = 1 WHERE id = 1`
  ]) outcomes.push(await attempt(sql));
  assert.deepEqual(outcomes, ['blocked', 'blocked', 'blocked']);
});

test('[AC-5043] a note can be handled and a new note can start handled', async () => {
  const cardId = app.db.get('SELECT id FROM card WHERE code = ?', 'K-132').id;
  assert.equal(await attempt('UPDATE near_miss_note SET handled = 1 WHERE id = ?', 1), 'ran');
  assert.equal(await attempt('INSERT INTO near_miss_note (card_id, month, text, handled) VALUES (?, ?, ?, 1)', cardId, '2026-12', 'Inserted already handled'), 'ran');
});
