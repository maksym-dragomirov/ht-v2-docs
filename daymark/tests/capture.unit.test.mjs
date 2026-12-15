import { test } from 'node:test'
import assert from 'node:assert/strict'
import { capture } from '../app/capture.mjs'

test('[AC-01] trims a padded title and keeps the Home area', () => {
  assert.deepEqual(capture({ title: '  Milk  ', area: 'Home' }), { title: 'Milk', area: 'Home' })
})

test('[AC-01] accepts each allowed area exactly', () => {
  for (const area of ['Studio', 'Home', 'Errands']) {
    assert.deepEqual(capture({ title: 'Task', area }), { title: 'Task', area })
  }
})

test('[AC-02] accepts one- and 80-character titles at the boundaries', () => {
  const max = 'a'.repeat(80)
  assert.deepEqual(capture({ title: 'a', area: 'Home' }), { title: 'a', area: 'Home' })
  assert.deepEqual(capture({ title: max, area: 'Home' }), { title: max, area: 'Home' })
})

test('[AC-02] rejects an 81-character title', () => {
  assert.equal(capture({ title: 'a'.repeat(81), area: 'Home' }), null)
})

test('[AC-02] measures length after trimming padded input', () => {
  const max = 'a'.repeat(80)
  assert.deepEqual(capture({ title: `   ${max}   `, area: 'Home' }), { title: max, area: 'Home' })
})

test('[AC-02] rejects padded input whose trimmed title is 81 characters', () => {
  assert.equal(capture({ title: `  ${'a'.repeat(81)}  `, area: 'Home' }), null)
})

test('[AC-02] rejects blank or whitespace-only titles', () => {
  for (const title of ['', ' ', '   ']) {
    assert.equal(capture({ title, area: 'Home' }), null)
  }
})

test('[AC-02] rejects unknown, differently cased or untrimmed areas', () => {
  for (const area of ['home', ' Home ', 'Office', undefined]) {
    assert.equal(capture({ title: 'Milk', area }), null)
  }
})

test('[AC-02] rejects non-objects, non-string titles and wrong keys', () => {
  for (const input of [null, undefined, 'Milk', ['Milk', 'Home']]) {
    assert.equal(capture(input), null)
  }
  assert.equal(capture({ title: 42, area: 'Home' }), null)
  assert.equal(capture({ title: 'Milk', area: 'Home', done: false }), null)
  assert.equal(capture({ title: 'Milk' }), null)
  assert.equal(capture(Object.assign(Object.create({ title: 'Milk' }), { area: 'Home' })), null)
})

test('[AC-02] title limit counts UTF-16 code units after trimming', () => {
  const title = '🎨'.repeat(40)
  assert.equal(title.length, 80)
  assert.deepEqual(capture({title: ' ' + title + ' ', area: 'Home'}), {title, area: 'Home'})
  assert.equal(capture({title: title + '🎨', area: 'Home'}), null)
})

test('[AC-02] inherited title with two unrelated own keys is rejected', () => {
  const input = Object.assign(Object.create({ title: 'Milk' }), { area: 'Home', done: false })
  assert.equal(capture(input), null)
})
