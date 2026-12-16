import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { getStation, languageOptions, parseLanguages, setLanguages } from '../app/modules/register-stations.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function freshDb() {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  db.seed(resolve(root, 'seed'));
  return db;
}
const codes = list => list.map(item => item.code);

test('[AC-1031] responsible is the role name, or null when none is assigned', () => {
  const db = freshDb();
  assert.equal(getStation(db, 3).station.responsible, 'setup technician');
  assert.equal(getStation(db, 11).station.responsible, null);
});

test('[AC-1041] setLanguages replaces station languages and keeps card translations', () => {
  const db = freshDb();
  assert.deepEqual(codes(getStation(db, 3).station.languages), ['en', 'pl', 'uk']);
  assert.deepEqual(codes(languageOptions(db)), ['fr', 'pl', 'uk']);
  const before = db.get('SELECT COUNT(*) AS n FROM card_text').n;
  assert.ok(before > 0);
  assert.deepEqual(codes(setLanguages(db, 3, ['fr'])), ['en', 'fr']);
  assert.deepEqual(codes(getStation(db, 3).station.languages), ['en', 'fr']);
  assert.equal(db.get('SELECT COUNT(*) AS n FROM card_text').n, before);
});

test('[AC-1041] parseLanguages drops duplicates, accepts an empty list', () => {
  const known = ['fr', 'pl', 'uk'];
  assert.deepEqual(parseLanguages(['pl', 'pl', 'uk'], known), { ok: true, languages: ['pl', 'uk'] });
  assert.deepEqual(parseLanguages([], known), { ok: true, languages: [] });
});

test('[AC-1041] parseLanguages refuses en, unknown codes and non-lists with exact messages', () => {
  const known = ['fr', 'pl', 'uk'];
  const refused = [
    [['en'], 'English is always included'],
    [['xx'], 'Unknown language: xx'],
    [['pl', 'en'], 'English is always included'],
    ['pl', 'languages must be a list of language codes'],
    [[1], 'languages must be a list of language codes']
  ];
  for (const [input, error] of refused) {
    assert.deepEqual(parseLanguages(input, known), { ok: false, error });
  }
});
