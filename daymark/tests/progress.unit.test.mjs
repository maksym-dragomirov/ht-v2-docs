import { test } from 'node:test'
import assert from 'node:assert/strict'
import { progress } from '../app/progress.mjs'

test('[AC-11] marks an active task done without mutating the input', () => {
  const task = { id: 1, title: 'milk', area: 'Home', done: false }
  const next = progress(task, { done: true })
  assert.deepEqual(next, { id: 1, title: 'milk', area: 'Home', done: true })
  assert.notEqual(next, task)
  assert.equal(task.done, false)
})

test('[AC-11] a repeated done true keeps the task complete', () => {
  const task = { id: 1, title: 'milk', area: 'Home', done: false }
  const once = progress(task, { done: true })
  const twice = progress(once, { done: true })
  assert.deepEqual(twice, { id: 1, title: 'milk', area: 'Home', done: true })
})

test('[AC-12] reopens a finished task without mutating the input', () => {
  const task = { id: 1, title: 'milk', area: 'Home', done: true }
  const next = progress(task, { done: false })
  assert.deepEqual(next, { id: 1, title: 'milk', area: 'Home', done: false })
  assert.equal(task.done, true)
})

test('[AC-12] a repeated done false keeps the task active', () => {
  const task = { id: 1, title: 'milk', area: 'Home', done: true }
  const once = progress(task, { done: false })
  const twice = progress(once, { done: false })
  assert.equal(twice.done, false)
})

test('[AC-13] rejects non-boolean done values', () => {
  const task = { id: 1, title: 'milk', area: 'Home', done: false }
  for (const input of [{ done: 'true' }, { done: 1 }, { done: 0 }, { done: null }, { done: undefined }]) {
    assert.equal(progress(task, input), null)
  }
  assert.equal(task.done, false)
})

test('[AC-13] rejects inputs without exactly one own done key', () => {
  const task = { id: 1, title: 'milk', area: 'Home', done: false }
  for (const input of [{}, { done: true, title: 'x' }, { done: true, extra: 1 }]) {
    assert.equal(progress(task, input), null)
  }
})

test('[AC-13] rejects non-plain-object inputs including inherited done', () => {
  const task = { id: 1, title: 'milk', area: 'Home', done: false }
  for (const input of [null, undefined, [], 'done', true, Object.create({ done: true })]) {
    assert.equal(progress(task, input), null)
  }
})
