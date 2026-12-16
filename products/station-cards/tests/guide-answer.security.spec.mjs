import { test, expect } from '@playwright/test'
import { resetDb, freezeClock, asRole } from './helpers.mjs'

const ANSWER = { answer: 'Yes. Switch it off at the wall socket during every break.', readBack: true }
const Q6 = '/api/stations/4/guide/questions/6'
const DENIED = [['board-changer', undefined], ['anyone', undefined], ['hall-responsible', 2]]

test.beforeEach(async ({ request }) => {
  await resetDb(request)
  await freezeClock(request, '2026-12-15T10:00:00Z')
})

for (const [role, hall] of DENIED) {
  test(`[AC-6022] ${role} is forbidden and the question stays open`, async ({ request }) => {
    const response = await request.post(`${Q6}/answer`, { headers: asRole(role, { hall }), data: ANSWER })
    expect(response.status()).toBe(403)
    const body = await response.json()
    expect(body).toEqual({ error: 'Forbidden' })
    expect(JSON.stringify(body)).not.toContain('wall socket')
    const read = await request.get(Q6, { headers: asRole('santa') })
    expect((await read.json()).question).toMatchObject({ state: 'open', answer: null })
  })
}

test('[AC-6022] a question id from another station is not found and nothing changes', async ({ request }) => {
  const response = await request.post('/api/stations/5/guide/questions/1/answer', { headers: asRole('santa'), data: ANSWER })
  expect(response.status()).toBe(404)
  expect(await response.json()).toEqual({ error: 'Question not found' })
  const read = await request.get('/api/stations/4/guide/questions/1', { headers: asRole('santa') })
  expect((await read.json()).question).toMatchObject({ state: 'printed', answer: 'In the grey drawer under the programmer table, left section.' })
})
