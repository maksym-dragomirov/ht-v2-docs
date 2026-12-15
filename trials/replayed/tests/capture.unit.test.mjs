import { test } from 'node:test'
import assert from 'node:assert/strict'
import { capture } from '../app/capture.mjs'

test('[AC-01] trims padded titles and accepts each allowed area', () => {
  assert.deepEqual(capture({ title: '  Milk  ', area: 'Home' }), { title: 'Milk', area: 'Home' })
  for (const area of ['Studio', 'Home', 'Errands']) {
    assert.deepEqual(capture({ title: 'x', area }), { title: 'x', area })
  }
})

test('[AC-02] rejects blank and whitespace-only titles', () => {
  for (const title of ['', '   ']) assert.equal(capture({ title, area: 'Home' }), null)
})

test('[AC-02] applies the 80-unit limit after trimming', () => {
  const eighty = 'a'.repeat(80)
  assert.deepEqual(capture({ title: `  ${eighty}  `, area: 'Home' }), { title: eighty, area: 'Home' })
  assert.equal(capture({ title: 'a'.repeat(81), area: 'Home' }), null)
})

test('[AC-02] counts UTF-16 code units, not code points', () => {
  assert.deepEqual(capture({ title: '😀'.repeat(40), area: 'Home' }), { title: '😀'.repeat(40), area: 'Home' })
  assert.equal(capture({ title: '😀'.repeat(41), area: 'Home' }), null)
})

test('[AC-02] rejects unknown or near-miss areas', () => {
  for (const area of ['home', 'Studio ', 'Office', '', undefined]) {
    assert.equal(capture({ title: 'x', area }), null)
  }
})

test('[AC-02] rejects extra, missing, inherited or non-object input', () => {
  assert.equal(capture({ title: 'x', area: 'Home', done: true }), null)
  assert.equal(capture({ title: 'x' }), null)
  assert.equal(capture(Object.create({ title: 'x', area: 'Home' })), null)
  for (const input of [null, 'Milk', ['x'], { title: 1, area: 'Home' }]) {
    assert.equal(capture(input), null)
  }
})
