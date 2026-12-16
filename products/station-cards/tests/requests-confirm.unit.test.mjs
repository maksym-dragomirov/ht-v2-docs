import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confirmDecision } from '../app/modules/requests-confirm.api.mjs';

const TICK = 'Tick that the STOP card is taken down at every position and the new card hangs.';

test('[AC-3081] a needs_replacement card is confirmed only with the boolean tick', () => {
  assert.deepEqual(confirmDecision({ status: 'needs_replacement', stopCardDown: true }), { ok: true });
  for (const stopCardDown of [false, 'true', undefined]) {
    assert.deepEqual(confirmDecision({ status: 'needs_replacement', stopCardDown }), { status: 400, error: TICK });
  }
});

test('[AC-3091] a needs_update card is refused even with the tick set', () => {
  assert.deepEqual(confirmDecision({ status: 'needs_update', stopCardDown: true }), {
    status: 409,
    error: 'update the digital card before confirming the paper replacement'
  });
});
