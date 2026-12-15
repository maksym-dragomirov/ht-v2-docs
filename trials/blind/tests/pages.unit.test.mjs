import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../app/pages.mjs';

test('[AC-11] 12 pages quote 120 cents', () => {
  assert.equal(run({ pages: 12 }), 120);
});

test('[AC-11] lower boundary of 1 page quotes 10 cents', () => {
  assert.equal(run({ pages: 1 }), 10);
});

test('[AC-11] upper boundary of 500 pages quotes 5000 cents', () => {
  assert.equal(run({ pages: 500 }), 5000);
});
