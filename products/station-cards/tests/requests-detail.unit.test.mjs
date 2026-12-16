import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventLabel } from '../app/modules/requests-detail.api.mjs';

test('[AC-3021] needs_update reads as the STOP history text', () => {
  assert.equal(eventLabel('needs_update'), 'Board changed, STOP card hangs');
});

test('[AC-3021] current and needs_replacement read as their own labels', () => {
  assert.equal(eventLabel('current'), 'Current (paper in place)');
  assert.equal(eventLabel('needs_replacement'), 'New revision, paper waiting to be replaced');
});

test('[AC-3021] unknown statuses return undefined, including inherited names', () => {
  for (const status of ['Needs_update', 'needs_update ', '', 'toString', 'constructor', '__proto__']) {
    assert.equal(eventLabel(status), undefined, status);
  }
});
