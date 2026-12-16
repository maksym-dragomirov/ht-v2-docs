import { test, expect } from '@playwright/test'
import { resetDb, freezeClock, asRole } from './helpers.mjs'

test.beforeEach(async ({ request }) => {
  await resetDb(request)
  await freezeClock(request, '2026-12-15T10:00:00Z')
})

test('[AC-2071] K-021 returns needs_update with its request, board and sample', async ({ request }) => {
  const response = await request.get('/api/cards/K-021/status', { headers: asRole('santa') })
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({
    code: 'K-021',
    status: 'needs_update',
    revision: 1,
    board: { code: 'EL-02', name: 'Power' },
    request: { id: 2, code: 'R-2', reason: 'Different power terminal from the supplier, fixed from the top.' },
    sampleImage: '/static/sample.svg',
  })
})

test('[AC-2072] K-015 is needs_replacement with request R-1 and K-014 has no request', async ({ request }) => {
  const replacing = await request.get('/api/cards/K-015/status', { headers: asRole('santa') })
  expect(await replacing.json()).toMatchObject({ code: 'K-015', status: 'needs_replacement', request: { id: 1, code: 'R-1' } })
  const current = await request.get('/api/cards/K-014/status', { headers: asRole('santa') })
  expect(await current.json()).toMatchObject({ code: 'K-014', status: 'current', request: null })
})

test('[AC-2081] K-014 returns its sample path and K-105 returns null', async ({ request }) => {
  const withSample = await request.get('/api/cards/K-014/status', { headers: asRole('santa') })
  expect((await withSample.json()).sampleImage).toBe('/static/sample.svg')
  const withoutSample = await request.get('/api/cards/K-105/status', { headers: asRole('santa') })
  expect((await withoutSample.json()).sampleImage).toBeNull()
})
