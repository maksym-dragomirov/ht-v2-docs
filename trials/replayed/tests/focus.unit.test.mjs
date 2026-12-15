import { test } from 'node:test'
import assert from 'node:assert/strict'
import { focus } from '../app/focus.mjs'
import { visible } from '../app/stars.mjs'

const milk = { id: 'a', title: 'Milk', area: 'Home', done: true, starred: false }
const invalid = [null, [], 'true', 1, {}, { starred: 'true' }, { starred: 1 }, { starred: true, done: true }, { done: true }, Object.create({ starred: true })]

test('[AC-21] starring keeps completed state', () => {
  assert.deepEqual(focus(milk, { starred: true }), { ...milk, starred: true })
  assert.deepEqual(focus(milk, { starred: false }), { ...milk, starred: false })
})

test('[AC-22] focus keeps only starred rows in order', () => {
  const rows = [
    { id: 'a', starred: true, done: false },
    { id: 'b', starred: false, done: true },
    { id: 'c', starred: true, done: true }
  ]
  assert.deepEqual(visible(rows, true).map(task => task.id), ['a', 'c'])
  assert.deepEqual(visible(rows, false).map(task => task.id), ['a', 'b', 'c'])
  assert.deepEqual(visible([rows[1]], true), [])
})

test('[AC-23] rejects invalid flags without changing input', () => {
  const before = structuredClone(milk)
  for (const input of invalid) assert.equal(focus(milk, input), null)
  assert.deepEqual(milk, before)
})
