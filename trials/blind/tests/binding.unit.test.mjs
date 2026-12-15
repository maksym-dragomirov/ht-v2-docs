import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../app/binding.mjs';

const cases = [
  [1, false, 10],
  [1, true, 210],
  [12, false, 120],
  [12, true, 320],
  [500, false, 5000],
  [500, true, 5200],
];

for (const [pages, bound, cents] of cases) {
  test(`[AC-21] prices ${pages} pages with bound=${bound} at ${cents} cents`, () => {
    assert.equal(run({ pages, bound }), cents);
  });
}

test('[AC-21] returns null just outside the page bounds', () => {
  assert.equal(run({ pages: 0, bound: false }), null);
  assert.equal(run({ pages: 501, bound: true }), null);
});

test('[AC-21] leaves the order object unchanged', () => {
  const order = { pages: 12, bound: true };
  run(order);
  assert.deepEqual(order, { pages: 12, bound: true });
});
