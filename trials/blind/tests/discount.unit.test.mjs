import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../app/discount.mjs';

const rows = [
  ['[AC-31] member at 1000 cents with binding gets 100 off', { pages: 80, bound: true, member: true }, 900],
  ['[AC-31] member at 990 cents with binding is full price', { pages: 79, bound: true, member: true }, 990],
  ['[AC-31] nonmember at 1000 cents with binding is full price', { pages: 80, bound: true, member: false }, 1000],
  ['[AC-31] member without binding under 1000 cents is full price', { pages: 80, bound: false, member: true }, 800],
  ['[AC-31] member discount is subtracted once above threshold', { pages: 100, bound: true, member: true }, 1100],
];

for (const [name, input, cents] of rows) {
  test(name, () => {
    assert.equal(run(input), cents);
  });
}
