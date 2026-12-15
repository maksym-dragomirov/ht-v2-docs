import { test, expect, request as playwrightRequest } from '@playwright/test'

const negative = [
  ['extra key', { title: 'Milk', area: 'Home', done: true }],
  ['missing area', { title: 'Milk' }],
  ['non-string title', { title: 42, area: 'Home' }],
  ['array body', []],
  ['uppercase area', { title: 'Milk', area: 'HOME' }],
]

for (const [label, data] of negative) {
  test(`[AC-02] rejects ${label} and saves nothing`, async ({ request }) => {
    const response = await request.post('/api/tasks', { data })
    expect(response.status()).toBe(400)
    expect(await response.json()).toEqual({ error: 'Invalid task' })
    const list = await request.get('/api/tasks')
    expect(list.status()).toBe(200)
    expect(await list.json()).toEqual([])
  })
}

test('[AC-03] stores HTML-like text literally and keeps it out of another session', async ({ request, baseURL }) => {
  const created = await request.post('/api/tasks', { data: { title: '<b>milk</b>', area: 'Home' } })
  expect(created.status()).toBe(201)
  expect(await created.json()).toMatchObject({ title: '<b>milk</b>', area: 'Home' })

  const mine = await request.get('/api/tasks')
  expect(await mine.json()).toEqual([expect.objectContaining({ title: '<b>milk</b>' })])

  const other = await playwrightRequest.newContext({ baseURL })
  try {
    const response = await other.get('/api/tasks')
    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual([])
  } finally {
    await other.dispose()
  }
})
