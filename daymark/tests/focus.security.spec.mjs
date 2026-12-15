import { test, expect } from '@playwright/test'

test('[AC-23] rejects non-boolean starred flags and leaves the task unchanged', async ({ request }) => {
  const created = await request.post('/api/tasks', { data: { title: 'Milk', area: 'Home' } })
  expect(created.status()).toBe(201)
  const task = await created.json()

  for (const starred of ['yes', 1, null]) {
    const res = await request.patch(`/api/tasks/${task.id}`, { data: { starred } })
    expect(res.status()).toBe(400)
  }

  const list = await (await request.get('/api/tasks')).json()
  expect(list).toEqual([{ id: task.id, title: 'Milk', area: 'Home', done: false, starred: false }])
})

test('[AC-23] rejects starring a missing task', async ({ request }) => {
  const res = await request.patch('/api/tasks/00000000-0000-4000-8000-000000000000', { data: { starred: true } })
  expect(res.status()).toBe(404)
  expect(await (await request.get('/api/tasks')).json()).toEqual([])
})

test('[AC-23] another session cannot star a task and the owner state is unchanged', async ({ request, playwright, baseURL }) => {
  const created = await request.post('/api/tasks', { data: { title: '<b>milk</b>', area: 'Home' } })
  expect(created.status()).toBe(201)
  const owner = await created.json()

  const other = await playwright.request.newContext({ baseURL })
  try {
    const res = await other.patch(`/api/tasks/${owner.id}`, { data: { starred: true } })
    expect(res.status()).toBe(404)
    expect(await res.text()).not.toContain('<b>milk</b>')
    expect(await (await other.get('/api/tasks')).json()).toEqual([])
  } finally {
    await other.dispose()
  }

  const list = await (await request.get('/api/tasks')).json()
  expect(list).toEqual([{ id: owner.id, title: '<b>milk</b>', area: 'Home', done: false, starred: false }])
})

test('[AC-23] one patch cannot change both completion and priority', async ({request}) => {
  const task = await (await request.post('/api/tasks', {data:{title:'Read', area:'Home'}})).json()
  const response = await request.patch('/api/tasks/' + task.id, {data:{done:true, starred:true}})
  expect(response.status()).toBe(400)
  expect(await (await request.get('/api/tasks')).json()).toEqual([task])
})
