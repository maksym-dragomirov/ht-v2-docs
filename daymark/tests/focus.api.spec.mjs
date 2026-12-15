import { test, expect } from '@playwright/test'

test('[AC-21] starring a completed task keeps done and persists', async ({ request }) => {
  const created = await request.post('/api/tasks', { data: { title: 'Bread', area: 'Home' } })
  expect(created.status()).toBe(201)
  const task = await created.json()

  const completed = await request.patch(`/api/tasks/${task.id}`, { data: { done: true } })
  expect(completed.status()).toBe(200)

  const starred = await request.patch(`/api/tasks/${task.id}`, { data: { starred: true } })
  expect(starred.status()).toBe(200)
  expect(await starred.json()).toEqual({ id: task.id, title: 'Bread', area: 'Home', done: true, starred: true })

  const list = await (await request.get('/api/tasks')).json()
  expect(list).toEqual([{ id: task.id, title: 'Bread', area: 'Home', done: true, starred: true }])
})

test('[AC-22] unstarring the last star keeps both tasks in the list', async ({ request }) => {
  await request.post('/api/tasks', { data: { title: 'Milk', area: 'Home' } })
  const bread = await (await request.post('/api/tasks', { data: { title: 'Bread', area: 'Home' } })).json()

  await request.patch(`/api/tasks/${bread.id}`, { data: { starred: true } })
  const off = await request.patch(`/api/tasks/${bread.id}`, { data: { starred: false } })
  expect(off.status()).toBe(200)
  expect((await off.json()).starred).toBe(false)

  const list = await (await request.get('/api/tasks')).json()
  expect(list.map(({ title, starred }) => ({ title, starred }))).toEqual([
    { title: 'Bread', starred: false },
    { title: 'Milk', starred: false },
  ])
})
