import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openDb } from '../app/db.mjs'
import { TOPICS, refuses } from '../app/modules/guide-ask.api.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
function freshDb() {
  const db = openDb(':memory:')
  db.migrate(resolve(root, 'migrations'))
  db.seed(resolve(root, 'seed'))
  return db
}
function insert(db, { topic = 'How the work goes', state = 'open', answer = null }) {
  db.run('INSERT INTO guide_question (station_id, topic, question, answer, state) VALUES (4, ?, ?, ?, ?)', topic, 'Where is the cable?', answer, state)
}

test('[AC-6011] TOPICS are exactly the three binder topics in order', () => {
  assert.deepEqual(TOPICS, ['Places and materials', 'How the work goes', 'When something is wrong'])
})

test('[AC-6011] the database refuses a topic outside the three', () => {
  const db = freshDb()
  assert.throws(() => insert(db, { topic: 'Other' }), /CHECK constraint failed/)
  insert(db, { topic: 'Places and materials' })
  assert.equal(db.get(`SELECT COUNT(*) AS n FROM guide_question WHERE question = 'Where is the cable?'`).n, 1)
})

test('[AC-6011] the database refuses an open question with an answer', () => {
  assert.throws(() => insert(freshDb(), { state: 'open', answer: 'An answer' }), /CHECK constraint failed/)
})

test('[AC-6011] the database refuses a closed or printed question without an answer', () => {
  const db = freshDb()
  assert.throws(() => insert(db, { state: 'closed' }), /CHECK constraint failed/)
  assert.throws(() => insert(db, { state: 'printed' }), /CHECK constraint failed/)
  insert(db, { state: 'closed', answer: 'An answer' })
  assert.equal(db.get(`SELECT COUNT(*) AS n FROM guide_question WHERE question = 'Where is the cable?'`).n, 1)
})

test('[AC-6011] a recorded open question has no answer and no checker', () => {
  const db = freshDb()
  insert(db, {})
  const row = db.get(`SELECT state, answer, checked_by_role AS role, checked_at AS at FROM guide_question WHERE question = 'Where is the cable?'`)
  assert.deepEqual(row, { state: 'open', answer: null, role: null, at: null })
})

test('[AC-6011] no guide table has a name, author, asker, shift, user or time-of-day column', () => {
  const db = freshDb()
  const banned = /name|author|asker|shift|user|time/i
  for (const table of ['guide_question', 'guide_question_text', 'guide_ask_count', 'guide_review_talk']) {
    const cols = db.all(`PRAGMA table_info(${table})`).map(c => c.name)
    assert.ok(cols.length > 0, `${table} exists`)
    assert.deepEqual(cols.filter(c => banned.test(c)), [], table)
  }
})

test('[AC-6041] refuses flags a time, a shift, a day word or a named veteran or elf', () => {
  for (const text of ['14:30', '6.15', 'night shift', 'on my shift', 'yesterday', 'tonight', 'this morning', 'the new elf Pip', 'Version 2.10 of the tool', 'Ask veteran Halvard about this', 'at 14:30 on the night shift the guard']) {
    assert.equal(refuses(text), true, text)
  }
})

test('[AC-6041] refuses passes a bare name, a veteran without a name and an ordinary question', () => {
  for (const text of ['Where are the spare programmer cables?', 'A veteran shows this at the station. Call them.', 'Ask Halvard']) {
    assert.equal(refuses(text), false, text)
  }
  assert.equal(refuses(undefined), false)
  assert.equal(refuses(1430), false)
})
