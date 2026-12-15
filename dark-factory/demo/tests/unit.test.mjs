import test from 'node:test';
import assert from 'node:assert/strict';
import { quote } from '../app/rule.mjs';

test('[AC-01] exact capacity', () => assert.equal(quote({ size: 4 }).fits, true));
test('[AC-02] decline over-capacity and accept smaller groups', () => {
  assert.equal(quote({ size: 5 }).fits, false);
  assert.equal(quote({ size: 2 }).fits, true);
});
test('[AC-03] validate shape and bounds', () => {
  for (const data of [null, {}, { size: 0 }, { size: 100 }, { size: 1.5 }, { size: '4' }, { size: 5, capacity: 7 }]) {
    assert.deepEqual(quote(data), { error: 'Invalid group' });
  }
});
