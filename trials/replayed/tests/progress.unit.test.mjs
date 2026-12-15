import { test } from 'node:test'
import assert from 'node:assert/strict'
import { progress } from '../app/progress.mjs'

const task = { id: 'a', title: 'Milk', area: 'Home', done: false }

test('[AC-11] done true completes a copy', () => {
  const next = progress(task, { done: true })
  assert.deepEqual(next, { id: 'a', title: 'Milk', area: 'Home', done: true })
  assert.notEqual(next, task)
  assert.equal(task.done, false)
})

test('[AC-11] repeated done true stays complete', () => {
  const once = progress(task, { done: true })
  assert.equal(progress(once, { done: true }).done, true)
})

test('[AC-12] done false reopens a finished task', () => {
  const done = { ...task, done: true }
  assert.deepEqual(progress(done, { done: false }), { ...task, done: false })
})

const invalid = [
  ['string flag', { done: 'true' }],
  ['numeric flag', { done: 1 }],
  ['undefined flag', { done: undefined }],
  ['missing flag', {}],
  ['extra key', { done: true, title: 'x' }],
  ['array', [true]],
  ['null', null],
  ['inherited flag', Object.create({ done: true })],
]

for (const [name, input] of invalid) {
  test(`[AC-13] rejects ${name} without mutation`, () => {
    const before = structuredClone(task)
    assert.equal(progress(task, input), null)
    assert.deepEqual(task, before)
  })
}
