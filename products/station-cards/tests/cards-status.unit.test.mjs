import { test } from 'node:test'
import assert from 'node:assert/strict'
import { safeSampleUrl, requestCode } from '../app/modules/cards-status.api.mjs'

test('[AC-2071] requestCode prefixes R- to the request id', () => {
  assert.equal(requestCode(1), 'R-1')
  assert.equal(requestCode(2), 'R-2')
  assert.equal(requestCode(10), 'R-10')
})

test('[AC-2081] safeSampleUrl keeps valid static paths unchanged', () => {
  for (const path of ['/static/sample.svg', '/static/a/b-c_d.v1.svg', '/static/x.y.svg']) {
    assert.equal(safeSampleUrl(path), path)
  }
})

test('[AC-2081] safeSampleUrl rejects null, non-strings and unsafe paths', () => {
  const rejected = [null, '', 42, '/static/', 'https://x/y.svg', 'javascript:alert(1)', '/static/../x', '/static/x..y.svg', '//evil/x', '/static/a b.svg']
  for (const value of rejected) {
    assert.equal(safeSampleUrl(value), null, `${String(value)} must be rejected`)
  }
})
