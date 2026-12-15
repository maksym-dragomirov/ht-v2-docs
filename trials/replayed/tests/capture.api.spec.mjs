import { test, expect } from '@playwright/test'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

test('[AC-01] POST returns a created task with trimmed fields', async ({ request }) => {
  const response = await request.post('/api/tasks', { data: { title: '  Milk  ', area: 'Home' } })
  expect(response.status()).toBe(201)
  const task = await response.json()
  expect(task.id).toMatch(uuid)
  expect(task.title).toBe('Milk')
  expect(task.area).toBe('Home')
  expect(task.done).toBe(false)
})

test('[AC-01] GET returns saved tasks newest first in the same session', async ({ request }) => {
  await request.post('/api/tasks', { data: { title: 'Old', area: 'Studio' } })
  await request.post('/api/tasks', { data: { title: 'New', area: 'Errands' } })
  const tasks = await (await request.get('/api/tasks')).json()
  expect(tasks.map(task => task.title)).toEqual(['New', 'Old'])
  expect(tasks[0].area).toBe('Errands')
})

test('[AC-02] invalid bodies return 400 and leave the list unchanged', async ({ request }) => {
  const invalid = [{ title: '   ', area: 'Home' }, { title: 'a'.repeat(81), area: 'Home' }, { title: 'x', area: 'home' }]
  for (const data of invalid) {
    const response = await request.post('/api/tasks', { data })
    expect(response.status()).toBe(400)
    expect(await response.json()).toEqual({ error: 'Invalid task' })
  }
  expect(await (await request.get('/api/tasks')).json()).toEqual([])
})

test('[AC-02] recovers with a valid task after a rejected one', async ({ request }) => {
  expect((await request.post('/api/tasks', { data: { title: '', area: 'Home' } })).status()).toBe(400)
  expect((await request.post('/api/tasks', { data: { title: 'Milk', area: 'Home' } })).status()).toBe(201)
  const tasks = await (await request.get('/api/tasks')).json()
  expect(tasks.map(task => task.title)).toEqual(['Milk'])
})
