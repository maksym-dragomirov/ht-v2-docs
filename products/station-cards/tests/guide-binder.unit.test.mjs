import test from 'node:test';
import assert from 'node:assert/strict';
import { searchWords, matchesAll } from '../app/modules/guide-binder.api.mjs';

const q1 = ['Where are the spare programmer cables?', 'In the grey drawer under the programmer table, left section.'];
const q2 = ['What do I do if the programmer does not see the board?', 'Unplug the cable, wait five seconds'];

test('[AC-6061] searchWords trims, lowercases and splits', () => {
  assert.deepEqual(searchWords('  Cable  DRAWER '), ['cable', 'drawer']);
  assert.deepEqual(searchWords('   '), []);
  assert.deepEqual(searchWords(42), []);
  assert.deepEqual(searchWords(undefined), []);
});

test('[AC-6061] no words matches every question', () => {
  assert.equal(matchesAll([], q1), true);
  assert.equal(matchesAll(searchWords(undefined), q2), true);
});

test('[AC-6061] cable matches both questions', () => {
  assert.equal(matchesAll(['cable'], q1), true);
  assert.equal(matchesAll(['cable'], q2), true);
});

test('[AC-6061] every word must match, not just one', () => {
  const words = searchWords('CABLE drawer');
  assert.equal(matchesAll(words, q1), true);
  assert.equal(matchesAll(words, q2), false);
});

test('[AC-6061] case is ignored and missing texts are skipped', () => {
  assert.equal(matchesAll(searchWords('Kable'), ['Gdzie leżą zapasowe kable programatora?']), true);
  assert.equal(matchesAll(['cable'], ['A CABLE', undefined]), true);
  assert.equal(matchesAll(['cable'], [null, undefined, '']), false);
});
