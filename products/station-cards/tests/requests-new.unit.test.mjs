import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardLabel, checkShape, parseId } from '../app/modules/requests-new.api.mjs';

const valid = { hallId: 1, stationId: 3, boardId: 2, reason: 'Sensor board rev C, new connector', stopCardTicked: true };
const TICK = 'Tick that a STOP card hangs in place of the old card at every position.';

test('[AC-3012] boardLabel gives plural and singular card counts', () => {
  assert.equal(boardLabel('EL-05', 'Sensor board', 3), 'EL-05 · Sensor board (3 cards)');
  assert.equal(boardLabel('EL-02', 'Power', 1), 'EL-02 · Power (1 card)');
});

test('[AC-3041] parseId accepts positive integers and digit strings only', () => {
  for (const [input, want] of [[7, 7], ['7', 7], ['1', 1], ['0', null], ['-1', null], ['1.5', null], ['x', null], [null, null]]) {
    assert.equal(parseId(input), want, String(input));
  }
});

test('[AC-3041] checkShape reports the first failing check in contract order', () => {
  const steps = ['Choose a hall.', 'Choose a station.', 'Choose a board.', 'Describe what changed (a few words at least).', TICK];
  const fixes = [{ hallId: 1 }, { stationId: 3 }, { boardId: 2 }, { reason: 'abcde' }, { stopCardTicked: true }];
  let body = { hallId: null, stationId: null, boardId: null, reason: 'ab', stopCardTicked: false };
  for (const [i, want] of steps.entries()) {
    assert.equal(checkShape(body).error, want);
    body = { ...body, ...fixes[i] };
  }
  assert.deepEqual(checkShape(body).value, { hallId: 1, stationId: 3, boardId: 2, reason: 'abcde' });
});

test('[AC-3041] reason is trimmed and must be 5 to 500 characters', () => {
  assert.equal(checkShape({ ...valid, reason: '  abcd  ' }).error, 'Describe what changed (a few words at least).');
  assert.equal(checkShape({ ...valid, reason: '  abcde  ' }).value.reason, 'abcde');
  assert.equal(checkShape({ ...valid, reason: 'a'.repeat(500) }).error, undefined);
  assert.equal(checkShape({ ...valid, reason: 'a'.repeat(501) }).error, 'Describe what changed in 500 characters or fewer.');
});

test('[AC-3032] checkShape accepts only boolean true for the STOP tick', () => {
  for (const stopCardTicked of [false, 'true', 1, undefined]) {
    assert.equal(checkShape({ ...valid, stopCardTicked }).error, TICK);
  }
});

test('[AC-3032] checkShape rejects an unexpected key before any other check', () => {
  assert.equal(checkShape({ ...valid, filedBy: 'x' }).error, 'Unexpected field.');
  assert.equal(checkShape({ ...valid, hallId: null, filedBy: 'x' }).error, 'Unexpected field.');
});
