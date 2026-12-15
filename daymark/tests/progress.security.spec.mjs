import { test, expect, request as apiRequest } from '@playwright/test'

async function createTask(request, title) {
  const response = await request.post('/api/tasks', { data: { title, area: 'Home' } })
  expect(response.status()).toBe(201)
  return response.json()
}

test('[AC-13] rejects invalid done input and leaves the task unchanged', async ({ request }) => {
  const milk = await createTask(request, 'milk')
  const invalid = [{ done: 'true' }, { done: 1 }, { done: null }, {}, { done: true, title: 'hacked' }]
  for (const data of invalid) {
    const response = await request.patch(`/api/tasks/${milk.id}`, { data })
    expect(response.status(), JSON.stringify(data)).toBe(400)
    expect(await response.text()).not.toContain('hacked')
  }
  const list = await (await request.get('/api/tasks')).json()
  expect(list).toEqual([{ id: milk.id, title: 'milk', area: 'Home', done: false, starred: false }])
})

test('[AC-13] another session cannot change my task', async ({ request, baseURL }) => {
  const milk = await createTask(request, 'milk')
  const other = await apiRequest.newContext({ baseURL })
  try {
    expect(await (await other.get('/api/tasks')).json()).toEqual([])
    const response = await other.patch(`/api/tasks/${milk.id}`, { data: { done: true } })
    expect(response.status()).toBe(404)
    expect(await response.text()).not.toContain('milk')
  } finally {
    await other.dispose()
  }
  const list = await (await request.get('/api/tasks')).json()
  expect(list).toEqual([{ id: milk.id, title: 'milk', area: 'Home', done: false, starred: false }])
})

test('[AC-13] missing and other-session tasks get the same generic 404', async ({ request, baseURL }) => {
  const milk = await createTask(request, 'milk')
  const other = await apiRequest.newContext({ baseURL })
  let foreignBody
  try {
    const foreign = await other.patch(`/api/tasks/${milk.id}`, { data: { done: true } })
    expect(foreign.status()).toBe(404)
    foreignBody = await foreign.text()
  } finally {
    await other.dispose()
  }
  const missing = await request.patch('/api/tasks/00000000-0000-4000-8000-000000000000', { data: { done: true } })
  expect(missing.status()).toBe(404)
  expect(await missing.text()).toBe(foreignBody)
})
