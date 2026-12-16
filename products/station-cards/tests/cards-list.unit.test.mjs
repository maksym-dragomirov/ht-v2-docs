import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitSteps, resolveLanguage, orderLanguages, groupByBoard, MACHINE_LABEL } from '../app/modules/cards-list.api.mjs';

const CR = String.fromCharCode(13);
const LF = String.fromCharCode(10);

test('[AC-2011] splitSteps trims lines, drops empty ones and accepts CRLF', () => {
  assert.deepEqual(splitSteps('a' + CR + LF + '  b ' + LF + LF + ' c '), ['a', 'b', 'c']);
  assert.deepEqual(splitSteps(''), []);
  assert.deepEqual(splitSteps(' ' + CR + LF + ' ' + LF), []);
});

test('[AC-2011] groupByBoard keeps first-appearance board order and exact card fields', () => {
  const rows = [
    { board_id: 2, board_code: 'EL-02', board_name: 'Power', code: 'K-021', title: 'Fit the terminal', revision: 1, status: 'needs_update' },
    { board_id: 1, board_code: 'EL-01', board_name: 'Controller', code: 'K-014', title: 'Solder the connector', revision: 2, status: 'current' },
    { board_id: 2, board_code: 'EL-02', board_name: 'Power', code: 'K-022', title: 'Test card', revision: 1, status: 'current' },
  ];
  assert.deepEqual(groupByBoard(rows), [
    { id: 2, code: 'EL-02', name: 'Power', cards: [
      { code: 'K-021', title: 'Fit the terminal', revision: 1, status: 'needs_update' },
      { code: 'K-022', title: 'Test card', revision: 1, status: 'current' },
    ] },
    { id: 1, code: 'EL-01', name: 'Controller', cards: [
      { code: 'K-014', title: 'Solder the connector', revision: 2, status: 'current' },
    ] },
  ]);
});

test('[AC-2021] resolveLanguage keeps an offered code and falls back to en', () => {
  const offered = ['en', 'pl', 'uk'];
  assert.equal(resolveLanguage('uk', offered), 'uk');
  assert.equal(resolveLanguage('fr', offered), 'en');
  assert.equal(resolveLanguage('../../x', offered), 'en');
  assert.equal(resolveLanguage(undefined, offered), 'en');
});

test('[AC-2021] orderLanguages puts en, pl, uk, fr first and sorts the rest', () => {
  assert.deepEqual(orderLanguages(['uk', 'fr', 'en', 'pl', 'de']), ['en', 'pl', 'uk', 'fr', 'de']);
  assert.deepEqual(orderLanguages(['sv', 'de']), ['de', 'sv']);
});

test('[AC-2022] MACHINE_LABEL is the exact machine translation notice', () => {
  assert.equal(MACHINE_LABEL, 'Machine translation of the English. Not checked by a person.');
});
