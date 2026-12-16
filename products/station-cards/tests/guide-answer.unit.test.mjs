import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyEdit } from '../app/modules/guide-answer.api.mjs'
import { translationOf } from '../app/modules/guide-ask.api.mjs'

const EN = { question: 'Q', answer: 'Yes.' }
const row = (answer, corrected) => ({ question: 'Q', answer, corrected })

const edits = [
  ['a blank edit returns the row to the copy', row('Hand', 1), { answer: '  ' }, row(null, 1)],
  ['the English text returns the row to the copy', row('Hand', 1), { answer: 'Yes.' }, row(null, 1)],
  ['a retyped machine text is unchanged', row('Tak.', 0), { answer: 'Tak.' }, row('Tak.', 0)],
  ['a changed machine text becomes a correction', row('Stary', 0), { answer: '  Nowy  ' }, row('Nowy', 1)],
  ['a retyped correction stays a correction', row('Tak.', 1), { answer: 'Tak.' }, row('Tak.', 1)],
]

for (const [name, before, edit, after] of edits) {
  test(`[AC-6051] applyEdit: ${name}`, () => assert.deepEqual(applyEdit(before, EN, edit), after))
}

test('[AC-6051] applyEdit: a blank edit on no row stores nothing', () => {
  assert.equal(applyEdit(null, EN, { answer: '' }), null)
})

test('[AC-6051] applyEdit: a row left with no question and no answer is deleted', () => {
  assert.equal(applyEdit({ question: null, answer: 'Hand', corrected: 1 }, EN, { answer: 'Yes.' }), null)
})

test('[AC-6051] applyEdit: a new correction on no row is kept', () => {
  const out = applyEdit(null, EN, { answer: 'Nowy' })
  assert.equal(out.answer, 'Nowy')
  assert.equal(out.corrected, 1)
})

test('[AC-6051] translationOf: no stored text is a machine copy of the English', () => {
  assert.deepEqual(translationOf(undefined, EN), { question: 'Q', answer: 'Yes.', kind: 'machine' })
})

test('[AC-6051] translationOf: a stored correction is kind corrected', () => {
  assert.deepEqual(translationOf({ question: 'Pytanie', answer: 'Nowy', corrected: 1 }, EN), { question: 'Pytanie', answer: 'Nowy', kind: 'corrected' })
})

test('[AC-6051] translationOf: a machine row with no answer copies the English', () => {
  assert.deepEqual(translationOf({ question: 'Pytanie', answer: null, corrected: 0 }, EN), { question: 'Pytanie', answer: 'Yes.', kind: 'machine' })
})
