import { test, expect } from '@playwright/test'
import { resetDb, freezeClock, asRole } from './helpers.mjs'

const HANDS = 'A veteran shows this at the station. Call them.'
const PL = 'To pokazuje weteran przy stanowisku. Zawołaj go.'
const UK = 'Це показує ветеран біля станції. Покличте його.'
const REFUSAL = 'Remove the name, shift or time: the guide must not point at anyone.'
const READ = 'Tick that the answer was read back to the veteran and the veteran confirmed it.'
const SHORT = `Enter the veteran's answer (at least 5 characters).`
const ROLE = 'Pick the role of the veteran who checked it.'
const Q6 = '/api/stations/4/guide/questions/6'
const YES = 'Yes. Switch it off at the wall socket during every break.'
const NEW = 'In the blue drawer under the programmer table.'
const MSG = `Answer saved. The question "Should the programmer be switched off during a break?" is closed: print the sheet and the new contents page.`

test.beforeEach(async ({ request }) => {
  await resetDb(request)
  await freezeClock(request, '2026-12-15T10:00:00Z')
})

test('[AC-6021] a save with no role closes the question with the default role', async ({ request }) => {
  const response = await request.post(`${Q6}/answer`, { headers: asRole('santa'), data: { answer: YES, readBack: true } })
  expect(response.status()).toBe(200)
  expect(await response.json()).toMatchObject({ reprintWarning: false, message: MSG, question: { state: 'closed', answer: YES, checkedByRole: 'setup technician', checkedAt: '2026-12-15' } })
  const read = await request.get(Q6, { headers: asRole('santa') })
  expect((await read.json()).question).toMatchObject({ state: 'closed', answer: YES })
})

test('[AC-6021] a station with no responsible role defaults to shift lead', async ({ request }) => {
  const response = await request.get('/api/stations/11/guide/meta', { headers: asRole('santa') })
  expect(response.status()).toBe(200)
  expect((await response.json()).defaultRole).toBe('shift lead')
})

const refusals = [
  ['refuses a save without the tick', { answer: 'Yes, switch it off.' }, READ],
  ['refuses a short answer', { answer: 'Yes.', readBack: true }, SHORT],
  ['refuses a name in the answer', { answer: 'Ask veteran Halvard about it.', readBack: true }, REFUSAL],
  ['refuses a shift in the Polish text', { answer: 'Yes, switch it off.', readBack: true, translations: { pl: { answer: 'Tak, on the night shift.' } } }, REFUSAL],
  ['refuses a name as the role', { answer: 'Yes, switch it off.', readBack: true, role: 'Halvard' }, ROLE],
]

for (const [name, data, message] of refusals) {
  test(`[AC-6022] ${name}`, async ({ request }) => {
    const response = await request.post(`${Q6}/answer`, { headers: asRole('santa'), data })
    expect(response.status()).toBe(400)
    expect(await response.json()).toEqual({ error: message })
    const read = await request.get(Q6, { headers: asRole('santa') })
    expect((await read.json()).question).toMatchObject({ state: 'open', answer: null })
  })
}

test('[AC-6023] changing a printed answer warns and drops the stale machine texts', async ({ request }) => {
  const response = await request.post('/api/stations/4/guide/questions/1/answer', { headers: asRole('santa'), data: { answer: NEW, readBack: true } })
  expect(response.status()).toBe(200)
  expect(await response.json()).toMatchObject({ reprintWarning: true, question: { state: 'closed', printedAt: '2026-10-06', translations: { pl: { answer: NEW, kind: 'machine' }, uk: { answer: NEW, kind: 'machine' } } } })
})

test('[AC-6023] changing a closed answer that was never printed does not warn', async ({ request }) => {
  const response = await request.post('/api/stations/4/guide/questions/5/answer', { headers: asRole('santa'), data: { answer: 'Put it in the red tray on the right.', readBack: true } })
  expect(response.status()).toBe(200)
  expect(await response.json()).toMatchObject({ reprintWarning: false, question: { state: 'closed', printedAt: null } })
})

test('[AC-6031] hands texts are fixed for the Flashing languages', async ({ request }) => {
  const response = await request.get('/api/stations/4/guide/hands', { headers: asRole('santa') })
  expect(await response.json()).toEqual({ en: HANDS, translations: { pl: PL, uk: UK } })
})

test('[AC-6031] French on Board intake has no fixed text and copies the English', async ({ request }) => {
  const response = await request.get('/api/stations/1/guide/hands', { headers: asRole('santa') })
  expect(await response.json()).toEqual({ en: HANDS, translations: { fr: HANDS, pl: PL, uk: UK } })
})

test('[AC-6031] the hands save ignores the typed answer and sets the fixed texts', async ({ request }) => {
  const response = await request.post('/api/stations/1/guide/questions/9/answer', { headers: asRole('santa'), data: { answer: 'Ignored by the server', readBack: true, hands: true, translations: { pl: { answer: 'Ignored' } } } })
  expect(await response.json()).toMatchObject({ question: { state: 'closed', answer: HANDS, translations: { fr: { answer: HANDS, kind: 'machine' }, pl: { answer: PL, kind: 'machine' }, uk: { answer: UK, kind: 'machine' } } } })
})

test('[AC-6051] hand edits survive English changes and blank or English-equal text is not kept', async ({ request }) => {
  const save = data => request.post(`${Q6}/answer`, { headers: asRole('santa'), data: { readBack: true, ...data } })
  const tr = async p => (await (await p).json()).question.translations
  let t = await tr(save({ answer: 'First English.' }))
  expect(t.pl).toMatchObject({ answer: 'First English.', kind: 'machine' })
  t = await tr(save({ answer: 'Second English.', translations: { pl: { answer: 'Reczna wersja.' } } }))
  expect(t.pl).toMatchObject({ answer: 'Reczna wersja.', kind: 'corrected' })
  expect(t.uk).toMatchObject({ answer: 'Second English.', kind: 'machine' })
  t = await tr(save({ answer: 'Third English.' }))
  expect(t.pl).toMatchObject({ answer: 'Reczna wersja.', kind: 'corrected' })
  expect(t.uk).toMatchObject({ answer: 'Third English.', kind: 'machine' })
  t = await tr(save({ answer: 'Third English.', translations: { uk: { answer: '   ' } } }))
  expect(t.uk).toMatchObject({ answer: 'Third English.', kind: 'machine' })
  t = await tr(save({ answer: 'Third English.', translations: { pl: { answer: 'Third English.' } } }))
  expect(t.pl.answer).toBe('Third English.')
})
