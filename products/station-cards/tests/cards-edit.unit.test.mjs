import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateSteps } from '../app/modules/cards-edit.api.mjs';

const LANGS = ['en', 'pl', 'uk'];
const ENG4 = 'one\ntwo\nthree\nfour';
const lines = (n) => Array.from({ length: n }, (_, i) => `s${i + 1}`).join('\n');

test('[AC-2032] valid steps are trimmed and blank lines dropped', () => {
  const r = validateSteps({ en: ENG4, pl: '  jeden \n\n dwa\n trzy \ncztery\n  \n', uk: 'a\nb\nc\nd' }, LANGS);
  assert.deepEqual(r, { steps: { en: ['one', 'two', 'three', 'four'], pl: ['jeden', 'dwa', 'trzy', 'cztery'], uk: ['a', 'b', 'c', 'd'] } });
});

test('[AC-2041] empty English is refused', () => {
  const err = { error: 'The English instruction cannot be empty.' };
  assert.deepEqual(validateSteps({ en: '', pl: 'x', uk: 'y' }, LANGS), err);
  assert.deepEqual(validateSteps({ en: ' \n  \n', pl: 'x', uk: 'y' }, LANGS), err);
  assert.deepEqual(validateSteps({ pl: 'x', uk: 'y' }, LANGS), err);
});

test('[AC-2041] a language with fewer steps than the English is refused', () => {
  const err = { error: 'Every language must have as many steps as the English (4).' };
  assert.deepEqual(validateSteps({ en: ENG4, pl: 'a\nb\nc', uk: ENG4 }, LANGS), err);
  assert.deepEqual(validateSteps({ en: ENG4, uk: ENG4 }, LANGS), err);
});

test('[AC-2041] a language that is not a station language is refused', () => {
  assert.deepEqual(validateSteps({ en: 'a', pl: 'a', uk: 'a', de: 'a' }, LANGS), { error: 'de is not a language of this station.' });
});

test('[AC-2041] a 300-character step passes and a 301-character step is refused', () => {
  const ok = 'x'.repeat(300);
  assert.deepEqual(validateSteps({ en: ok, pl: ok, uk: ok }, LANGS), { steps: { en: [ok], pl: [ok], uk: [ok] } });
  const long = 'x'.repeat(301);
  assert.deepEqual(validateSteps({ en: long, pl: long, uk: long }, LANGS), { error: 'A step can have at most 300 characters.' });
});

test('[AC-2041] 30 English steps pass and 31 are refused', () => {
  const r = validateSteps({ en: lines(30), pl: lines(30), uk: lines(30) }, LANGS);
  assert.equal(r.steps.en.length, 30);
  assert.deepEqual(validateSteps({ en: lines(31), pl: lines(31), uk: lines(31) }, LANGS), { error: 'A card can have at most 30 steps.' });
});
