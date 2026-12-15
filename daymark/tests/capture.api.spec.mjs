import { test, expect } from '@playwright/test'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const invalid = [
  ['blank title', { title: '   ', area: 'Home' }],
  ['81-character title', { title: 'a'.repeat(81), area: 'Home' }],
  ['unknown area', { title: 'Milk', area: 'home' }],
]

test('[AC-01] creates a trimmed Home task with the contract shape and reads it back', async ({ request }) => {
  const response = await request.post('/api/tasks', { data: { title: '  Milk  ', area: 'Home' } })
  expect(response.status()).toBe(201)
  const task = await response.json()
  expect(Object.keys(task).sort()).toEqual(['area', 'done', 'id', 'starred', 'title'])
  expect(task).toMatchObject({ title: 'Milk', area: 'Home', done: false, starred: false })
  expect(task.id).toMatch(UUID)

  const list = await request.get('/api/tasks')
  expect(list.status()).toBe(200)
  expect(await list.json()).toEqual([task])
})

test('[AC-01] lists tasks newest first', async ({ request }) => {
  const first = await request.post('/api/tasks', { data: { title: 'First', area: 'Home' } })
  expect(first.status()).toBe(201)
  const second = await request.post('/api/tasks', { data: { title: 'Second', area: 'Errands' } })
  expect(second.status()).toBe(201)
  const response = await request.get('/api/tasks')
  expect(response.status()).toBe(200)
  expect((await response.json()).map(({ title }) => title)).toEqual(['Second', 'First'])
})

test('[AC-02] accepts an 80-character title at the boundary', async ({ request }) => {
  const response = await request.post('/api/tasks', { data: { title: 'a'.repeat(80), area: 'Studio' } })
  expect(response.status()).toBe(201)
  expect((await response.json()).title).toHaveLength(80)
})

for (const [label, data] of invalid) {
  test(`[AC-02] rejects ${label} and saves nothing`, async ({ request }) => {
    const response = await request.post('/api/tasks', { data })
    expect(response.status()).toBe(400)
    expect(await response.json()).toEqual({ error: 'Invalid task' })
    const list = await request.get('/api/tasks')
    expect(list.status()).toBe(200)
    expect(await list.json()).toEqual([])
  })
}

test('[AC-02] accepts a corrected task after a rejected one', async ({ request }) => {
  const rejected = await request.post('/api/tasks', { data: { title: '   ', area: 'Home' } })
  expect(rejected.status()).toBe(400)
  const accepted = await request.post('/api/tasks', { data: { title: 'Milk', area: 'Home' } })
  expect(accepted.status()).toBe(201)
  const list = await request.get('/api/tasks')
  expect(await list.json()).toEqual([expect.objectContaining({ title: 'Milk', area: 'Home' })])
})
