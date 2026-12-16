import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { start } from '../app/server.mjs';
import { readMinGroupSize, cell, totalCell } from '../app/modules/report-privacy.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const freshDb = () => { const db = openDb(':memory:'); db.migrate(resolve(root, 'migrations')); db.seed(resolve(root, 'seed')); return db; };
const setK = (db, value) => db.run(`UPDATE config SET value = ? WHERE key = 'min_group_size'`, value);

test('[AC-7031] NULL, missing and valid config values give the expected k and source', () => {
  const db = freshDb();
  assert.deepEqual(readMinGroupSize(db), { k: 5, source: 'default' });
  setK(db, '3');
  assert.deepEqual(readMinGroupSize(db), { k: 3, source: 'config' });
  assert.equal(db.get(`SELECT value FROM config WHERE key = 'min_group_size'`).value, '3');
  setK(db, '999999');
  assert.deepEqual(readMinGroupSize(db), { k: 999999, source: 'config' });
  db.run(`DELETE FROM config WHERE key = 'min_group_size'`);
  assert.deepEqual(readMinGroupSize(db), { k: 5, source: 'default' });
});

test('[AC-7031] every malformed config value falls back to the default k', () => {
  for (const bad of ['0', '-2', '2.5', 'ten', ' 7 ', '', '1000000']) {
    const db = freshDb();
    setK(db, bad);
    assert.deepEqual(readMinGroupSize(db), { k: 5, source: 'default' }, `value '${bad}'`);
  }
});

test('[AC-7031] the route reports config 3 with examples 0, 1, 2 and 3', async () => {
  const app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: true });
  try {
    await app.db.run(`UPDATE config SET value = '3' WHERE key = 'min_group_size'`);
    const response = await fetch(app.url + '/api/report/privacy', { headers: { 'x-role': 'santa' } });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.min_group_size, 3);
    assert.equal(body.source, 'config');
    assert.deepEqual(body.examples.map(e => e.actual), [0, 1, 2, 3]);
    assert.deepEqual(body.examples.map(e => e.cell.suppressed), [false, true, true, false]);
  } finally {
    await app.close();
  }
});

test('[AC-7032] with k 5 counts 1 and 4 are hidden while 0, 5 and 6 are shown', () => {
  const rows = [
    [0, { suppressed: false, count: 0 }],
    [1, { suppressed: true, count: null }],
    [4, { suppressed: true, count: null }],
    [5, { suppressed: false, count: 5 }],
    [6, { suppressed: false, count: 6 }]
  ];
  for (const [count, want] of rows) assert.deepEqual(cell(count, 5), want, `count ${count}`);
});

test('[AC-7032] the boundary moves with k and invalid arguments throw TypeError', () => {
  assert.deepEqual(cell(1, 1), { suppressed: false, count: 1 });
  assert.deepEqual(cell(2, 3), { suppressed: true, count: null });
  assert.deepEqual(cell(3, 3), { suppressed: false, count: 3 });
  for (const [count, k] of [[-1, 5], [1.5, 5], ['2', 5], [1, 0], [1, 1.5]]) {
    assert.throws(() => cell(count, k), TypeError, `${count} with k ${k}`);
  }
});

test('[AC-7033] a total is hidden when any of its cells is hidden, otherwise it is the sum', () => {
  const rows = [
    [[14, 7, 2], { suppressed: true, count: null }],
    [[14, 7, 9], { suppressed: false, count: 30 }],
    [[0, 0], { suppressed: false, count: 0 }],
    [[3], { suppressed: true, count: null }],
    [[], { suppressed: false, count: 0 }]
  ];
  for (const [counts, want] of rows) assert.deepEqual(totalCell(counts, 5), want, JSON.stringify(counts));
});

test('[AC-7031] the route falls back to the default for each malformed config value', async () => {
  const app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: true });
  try {
    for (const bad of ['0', '-2', '2.5', 'ten', ' 7 ', '', '1000000']) {
      await app.db.run(`UPDATE config SET value = ? WHERE key = 'min_group_size'`, bad);
      const response = await fetch(app.url + '/api/report/privacy', { headers: { 'x-role': 'santa' } });
      assert.equal(response.status, 200, `value '${bad}'`);
      const body = await response.json();
      assert.equal(body.min_group_size, 5, `value '${bad}'`);
      assert.equal(body.source, 'default', `value '${bad}'`);
      assert.deepEqual(body.examples.map(e => e.actual), [0, 1, 4, 5], `value '${bad}'`);
    }
  } finally {
    await app.close();
  }
});

test('[AC-7031] reading the route with NULL config leaves the config row NULL', async () => {
  const app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: true });
  try {
    for (let i = 0; i < 2; i++) {
      const response = await fetch(app.url + '/api/report/privacy', { headers: { 'x-role': 'santa' } });
      assert.equal((await response.json()).source, 'default');
    }
    assert.equal(app.db.get(`SELECT value FROM config WHERE key = 'min_group_size'`).value, null);
  } finally {
    await app.close();
  }
});

test('[AC-7031] the route keeps mark * for each malformed config value', async () => {
  const app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: true });
  try {
    for (const bad of ['0', '-2', '2.5', 'ten', ' 7 ', '', '1000000']) {
      await app.db.run(`UPDATE config SET value = ? WHERE key = 'min_group_size'`, bad);
      const response = await fetch(app.url + '/api/report/privacy', { headers: { 'x-role': 'santa' } });
      assert.equal(response.status, 200, `value '${bad}'`);
      const body = await response.json();
      assert.equal(body.mark, '*', `value '${bad}'`);
    }
  } finally {
    await app.close();
  }
});
