import { test, expect } from '@playwright/test'
import { resetDb, freezeClock, asRole } from './helpers.mjs'

const REFUSAL = 'Remove the name, shift or time: the guide must not point at anyone.'

test.beforeEach(async ({ request }) => {
  await resetDb(request)
  await freezeClock(request, '2026-12-15T10:00:00Z')
})

async function december(request) {
  const body = await (await request.get('/api/guide/ask-counts', { headers: asRole('santa') })).json()
  return body.counts.find(r => r.hallId === 1 && r.month === '2026-12')
}
function post(request, texts, topic = 'How the work goes') {
  return request.post('/api/stations/4/guide/questions', { headers: asRole('hall-responsible', { hall: 1 }), data: { topic, texts } })
}

test('[AC-6011] meta lists the three topics in binder order', async ({ request }) => {
  const res = await request.get('/api/stations/4/guide/meta', { headers: asRole('santa') })
  expect(res.status()).toBe(200)
  const body = await res.json()
  expect(body.topics).toEqual(['Places and materials', 'How the work goes', 'When something is wrong'])
  expect(body.station).toMatchObject({ id: 4, hallId: 1, responsible: 'setup technician' })
  expect(body.defaultRole).toBe('setup technician')
  expect(body.languages.map(l => l.code)).toEqual(['en', 'pl', 'uk'])
})

test('[AC-6011] refuses topic Other with 400 and stores nothing', async ({ request }) => {
  const res = await post(request, { en: 'Where is the cable kept?' }, 'Other')
  expect(res.status()).toBe(400)
  expect(await res.json()).toEqual({ error: 'Pick a topic.' })
  expect(await december(request)).toMatchObject({ new: 2, repeat: 9 })
})

test('[AC-6011] a recorded question is open with no answer and no checker', async ({ request }) => {
  const res = await post(request, { en: 'Where do I find the fuse?' }, 'Places and materials')
  expect(res.status()).toBe(201)
  expect((await res.json()).question).toMatchObject({ state: 'open', answer: null, checkedByRole: null, checkedAt: null })
})

const REFUSED = ['Check at 14:30 please', 'Check the 6.15 batch', 'Ask on the night shift', 'Ask me on my shift', 'Asked it yesterday', 'Come back tonight', 'Came in this morning', 'Ask veteran Halvard about this', 'Tell the new elf Pip']
for (const en of REFUSED) {
  test(`[AC-6041] refuses ${en} with 400 and records nothing`, async ({ request }) => {
    const res = await post(request, { en })
    expect(res.status()).toBe(400)
    expect(await res.json()).toEqual({ error: REFUSAL })
    expect(await december(request)).toMatchObject({ new: 2 })
  })
}

test('[AC-6041] accepts a bare name and a veteran without a name', async ({ request }) => {
  expect((await post(request, { en: 'Ask Halvard' })).status()).toBe(201)
  expect((await post(request, { en: 'A veteran shows this at the station. Call them.' })).status()).toBe(201)
  expect(await december(request)).toMatchObject({ new: 4 })
})

test('[AC-6081] a hall responsible records an English question and the hall new count rises by 1', async ({ request }) => {
  expect(await december(request)).toMatchObject({ new: 2, repeat: 9 })
  const res = await post(request, { en: 'Where do I put the board after flashing?' })
  expect(res.status()).toBe(201)
  const body = await res.json()
  expect(body.counted).toBe('new')
  expect(body.question).toMatchObject({ stationId: 4, topic: 'How the work goes', state: 'open', answer: null, question: 'Where do I put the board after flashing?' })
  expect(body.question.translations.pl).toEqual({ question: 'Where do I put the board after flashing?', answer: null, kind: 'machine' })
  expect(await december(request)).toMatchObject({ new: 3, repeat: 9 })
})

const REFUSED_TEXT = [
  { name: 'no text', texts: {}, message: 'Write the question in at least one language.' },
  { name: 'blank text', texts: { en: '   ', pl: '' }, message: 'Write the question in at least one language.' },
  { name: 'a 7-character English text', texts: { en: 'Cabinet' }, message: 'Describe the question (a few words at least).' },
  { name: 'Polish only', texts: { pl: 'Gdzie kładziemy płytkę?' }, message: 'Write the question in English too.' },
  { name: 'a language the station lacks', texts: { en: 'Where is the drill?', de: 'Wo ist der Bohrer?' }, message: 'Unknown language for this station.' },
]
for (const c of REFUSED_TEXT) {
  test(`[AC-6082] refuses ${c.name} with 400 and stores nothing`, async ({ request }) => {
    const res = await post(request, c.texts)
    expect(res.status()).toBe(400)
    expect(await res.json()).toEqual({ error: c.message })
    expect(await december(request)).toMatchObject({ new: 2 })
  })
}

test('[AC-6082] refuses a duplicate English question with 409', async ({ request }) => {
  const res = await post(request, { en: '  WHERE are the SPARE programmer cables?  ' })
  expect(res.status()).toBe(409)
  expect(await res.json()).toEqual({ error: 'This question is already in the binder. Find it with the search.' })
  expect(await december(request)).toMatchObject({ new: 2 })
})

test('[AC-6082] accepts exactly 8 English characters', async ({ request }) => {
  expect((await post(request, { en: 'Cabinets' })).status()).toBe(201)
  expect(await december(request)).toMatchObject({ new: 3 })
})
