import { test } from 'node:test';
import assert from 'node:assert/strict';
import { printRefusal } from '../app/modules/cards-print.api.mjs';

const NEEDS = 'Printing is not available: first update the card for the new board.';
const NO_TEXT = 'Printing is not available: this language has no stored translation of the card.';

test('[AC-2061] needs_update is refused before the translation check', () => {
  assert.equal(printRefusal('needs_update', true), NEEDS);
  assert.equal(printRefusal('needs_update', false), NEEDS);
});

test('[AC-2061] missing stored text is refused for printable statuses', () => {
  assert.equal(printRefusal('current', false), NO_TEXT);
  assert.equal(printRefusal('needs_replacement', false), NO_TEXT);
});

test('[AC-2061] printable statuses with stored text give null', () => {
  assert.equal(printRefusal('current', true), null);
  assert.equal(printRefusal('needs_replacement', true), null);
});
