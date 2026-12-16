import { test, expect } from '@playwright/test'
import { resetDb, freezeClock, asRole } from './helpers.mjs'

const FORBIDDEN = { error: 'Forbidden' }
const PERSONAL = /author|asker|shift|user|time/i

test.beforeEach(async ({ request }) => {
  await resetDb(request)
  await freezeClock(request, '2026-12-15T10:00:00Z')
})

async function list(request) {
  return (await (await request.get('/api/guide/ask-counts', { headers: asRole('santa') })).json()).counts
}
async function december(request) {
  return (await list(request)).find(r => r.hallId === 1 && r.month === '2026-12')
}
function keysOf(value, out = []) {
  if (Array.isArray(value)) value.forEach(v => keysOf(v, out))
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { out.push(k); keysOf(v, out) }
  return out
}

test('[AC-6083] refuses recording for board-changer, anyone and a hall responsible of hall 2', async ({ request }) => {
  for (const headers of [asRole('board-changer'), asRole('anyone'), asRole('hall-responsible', { hall: 2 })]) {
    const res = await request.post('/api/stations/4/guide/questions', { headers, data: { topic: 'How the work goes', texts: { en: 'Where is the drill kept?' } } })
    expect(res.status()).toBe(403)
    expect(await res.json()).toEqual(FORBIDDEN)
  }
  expect(await december(request)).toMatchObject({ new: 2 })
})

test('[AC-6083] answers 403 to every role except santa on ask-counts', async ({ request }) => {
  for (const headers of [asRole('halls-admin'), asRole('hall-responsible', { hall: 1 }), asRole('board-changer'), asRole('anyone')]) {
    const res = await request.get('/api/guide/ask-counts', { headers })
    expect(res.status()).toBe(403)
    expect(await res.json()).toEqual(FORBIDDEN)
  }
})

test('[AC-6083] answers 404 Station not found for an unknown station', async ({ request }) => {
  for (const id of ['999', '0']) {
    const res = await request.get(`/api/stations/${id}/guide/meta`, { headers: asRole('santa') })
    expect(res.status()).toBe(404)
    expect(await res.json()).toEqual({ error: 'Station not found' })
  }
  const res = await request.post('/api/stations/999/guide/questions', { headers: asRole('santa'), data: { topic: 'How the work goes', texts: { en: 'Where is the drill kept?' } } })
  expect(res.status()).toBe(404)
  expect(await res.json()).toEqual({ error: 'Station not found' })
})

const REFUSED = [
  { texts: { en: 'abc' }, status: 400 },
  { texts: { en: 'Ask veteran Halvard about this' }, status: 400 },
  { texts: { pl: 'Gdzie kładziemy płytkę?' }, status: 400 },
  { texts: { en: 'Where are the spare programmer cables?' }, status: 409 },
]
test('[AC-6083] refused questions leave the ask counts unchanged and a valid one still counts', async ({ request }) => {
  for (const c of REFUSED) {
    const res = await request.post('/api/stations/4/guide/questions', { headers: asRole('santa'), data: { topic: 'How the work goes', texts: c.texts } })
    expect(res.status()).toBe(c.status)
  }
  expect(await december(request)).toMatchObject({ new: 2, repeat: 9 })
  const ok = await request.post('/api/stations/4/guide/questions', { headers: asRole('santa'), data: { topic: 'How the work goes', texts: { en: 'Where do I put the board after flashing?' } } })
  expect(ok.status()).toBe(201)
  expect(await december(request)).toMatchObject({ new: 3 })
})

test('[AC-6083] ask-count rows carry only hallId, hall, month, new and repeat', async ({ request }) => {
  const rows = await list(request)
  expect(rows.length).toBeGreaterThan(0)
  for (const row of rows) expect(Object.keys(row).sort()).toEqual(['hall', 'hallId', 'month', 'new', 'repeat'])
})

test('[AC-6083] responses carry no author, asker, shift or time field', async ({ request }) => {
  const post = await request.post('/api/stations/4/guide/questions', { headers: asRole('santa'), data: { topic: 'How the work goes', texts: { en: 'Where do I put the board after flashing?' } } })
  expect(post.status()).toBe(201)
  const keys = [...keysOf(await post.json()), ...keysOf(await list(request))]
  expect(keys.filter(k => PERSONAL.test(k))).toEqual([])
})
