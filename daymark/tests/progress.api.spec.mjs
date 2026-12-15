import { test, expect } from '@playwright/test'

async function createTask(request, title) {
  const response = await request.post('/api/tasks', { data: { title, area: 'Home' } })
  expect(response.status()).toBe(201)
  return response.json()
}

async function setDone(request, id, done) {
  return request.patch(`/api/tasks/${id}`, { data: { done } })
}

test('[AC-11] completed task stays complete on a repeated true', async ({ request }) => {
  const milk = await createTask(request, 'milk')
  const bread = await createTask(request, 'bread')
  const first = await setDone(request, milk.id, true)
  expect(first.status()).toBe(200)
  expect(await first.json()).toEqual({ id: milk.id, title: 'milk', area: 'Home', done: true, starred: false })
  const repeat = await setDone(request, milk.id, true)
  expect(repeat.status()).toBe(200)
  expect(await repeat.json()).toEqual({ id: milk.id, title: 'milk', area: 'Home', done: true, starred: false })
  const list = await (await request.get('/api/tasks')).json()
  expect(list).toHaveLength(2)
  expect(list).toEqual(expect.arrayContaining([
    { id: milk.id, title: 'milk', area: 'Home', done: true, starred: false },
    { id: bread.id, title: 'bread', area: 'Home', done: false, starred: false }
  ]))
  expect(list.filter((task) => task.done)).toHaveLength(1)
})

test('[AC-12] reopened task is active and no task remains done', async ({ request }) => {
  const milk = await createTask(request, 'milk')
  const finish = await setDone(request, milk.id, true)
  expect(finish.status()).toBe(200)
  expect((await (await request.get('/api/tasks')).json()).filter((task) => task.done)).toHaveLength(1)
  const reopen = await setDone(request, milk.id, false)
  expect(reopen.status()).toBe(200)
  expect(await reopen.json()).toEqual({ id: milk.id, title: 'milk', area: 'Home', done: false, starred: false })
  const list = await (await request.get('/api/tasks')).json()
  expect(list).toEqual([{ id: milk.id, title: 'milk', area: 'Home', done: false, starred: false }])
  expect(list.filter((task) => task.done)).toHaveLength(0)
})
