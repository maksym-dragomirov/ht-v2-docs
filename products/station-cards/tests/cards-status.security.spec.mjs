import { test, expect } from '@playwright/test'
import { resetDb, freezeClock, asRole } from './helpers.mjs'

const url = '/api/cards/K-021/status'

test.beforeEach(async ({ request }) => {
  await resetDb(request)
  await freezeClock(request, '2026-12-15T10:00:00Z')
})

test('[AC-2082] board-changer is denied and K-021 stays unchanged', async ({ request }) => {
  const denied = await request.get(url, { headers: asRole('board-changer') })
  expect(denied.status()).toBe(403)
  expect(await denied.json()).toEqual({ error: 'Forbidden' })
  const after = await request.get(url, { headers: asRole('santa') })
  expect(await after.json()).toMatchObject({ status: 'needs_update', revision: 1 })
})

test('[AC-2082] anyone is denied K-021 status', async ({ request }) => {
  const denied = await request.get(url, { headers: asRole('anyone') })
  expect(denied.status()).toBe(403)
  expect(await denied.json()).toEqual({ error: 'Forbidden' })
})

test('[AC-2082] hall-responsible of hall 2 is denied an Electronics card', async ({ request }) => {
  const denied = await request.get(url, { headers: asRole('hall-responsible', { hall: 2 }) })
  expect(denied.status()).toBe(403)
  expect(await denied.json()).toEqual({ error: 'Forbidden' })
})

test('[AC-2082] hall-responsible of hall 1 gets exactly the six keys', async ({ request }) => {
  const response = await request.get(url, { headers: asRole('hall-responsible', { hall: 1 }) })
  expect(response.status()).toBe(200)
  const body = await response.json()
  expect(Object.keys(body).sort()).toEqual(['board', 'code', 'request', 'revision', 'sampleImage', 'status'])
})

test('[AC-2082] unknown card answers 404 before the hall check', async ({ request }) => {
  const missing = await request.get('/api/cards/K-999/status', { headers: asRole('hall-responsible', { hall: 2 }) })
  expect(missing.status()).toBe(404)
  expect(await missing.json()).toEqual({ error: 'Card not found' })
})
