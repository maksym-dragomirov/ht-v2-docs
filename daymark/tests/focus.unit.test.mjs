import { test } from 'node:test'
import assert from 'node:assert/strict'
import { focus } from '../app/focus.mjs'
import { visible } from '../app/stars.mjs'

const base = { id: 1, title: 'Milk', area: 'Home', done: false, starred: false }
const tasks = [
  { id: 1, title: 'Milk', area: 'Home', done: false, starred: false },
  { id: 2, title: 'Bread', area: 'Home', done: true, starred: true },
  { id: 3, title: 'Eggs', area: 'Home', done: false, starred: true },
]

test('[AC-21] starring returns a new task and keeps done unchanged', () => {
  const done = { ...base, done: true }
  const next = focus(done, { starred: true })
  assert.deepEqual(next, { ...done, starred: true })
  assert.notEqual(next, done)
  assert.equal(done.starred, false)
})

test('[AC-21] unstarring a starred task sets starred to false', () => {
  assert.equal(focus({ ...base, starred: true }, { starred: false }).starred, false)
})

test('[AC-22] focused view keeps only starred tasks in original order', () => {
  assert.deepEqual(visible(tasks, true).map((t) => t.id), [2, 3])
})

test('[AC-22] all view returns every task in original order', () => {
  assert.deepEqual(visible(tasks, false).map((t) => t.id), [1, 2, 3])
})

test('[AC-22] focused view keeps completed starred tasks', () => {
  assert.equal(visible(tasks, true)[0].done, true)
})

test('[AC-22] focused view is empty when nothing is starred', () => {
  const none = tasks.map((t) => ({ ...t, starred: false }))
  assert.deepEqual(visible(none, true), [])
  assert.equal(visible(none, false).length, 3)
})

test('[AC-23] rejects non-boolean starred values', () => {
  for (const starred of ['true', 1, 0, null, undefined]) {
    assert.equal(focus(base, { starred }), null)
  }
})

test('[AC-23] rejects input with missing or extra keys', () => {
  assert.equal(focus(base, {}), null)
  assert.equal(focus(base, { starred: true, done: true }), null)
})

test('[AC-23] rejects non-object and inherited flags', () => {
  const inherited = Object.create({ starred: true })
  for (const input of [null, true, 'starred', [], inherited]) {
    assert.equal(focus(base, input), null)
  }
})
