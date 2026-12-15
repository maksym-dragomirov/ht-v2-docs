import { test, expect } from '@playwright/test'
import { seed, patch, list } from './helpers.mjs'

test('[AC-11] completed task persists and repeated true stays done', async ({ request }) => {
  const task = await seed(request, 'Milk', 'Home')
  await seed(request, 'Bread', 'Home')
  const first = await patch(request, task.id, { done: true })
  expect(first.status()).toBe(200)
  const changed = await first.json()
  expect(changed.id).toBe(task.id)
  expect(changed.title).toBe('Milk')
  expect(changed.area).toBe('Home')
  expect(changed.done).toBe(true)
  const repeated = await patch(request, task.id, { done: true })
  expect(repeated.status()).toBe(200)
  expect((await repeated.json()).done).toBe(true)
  const tasks = await list(request)
  expect(tasks.find(item => item.id === task.id).done).toBe(true)
  expect(tasks.filter(item => item.done)).toHaveLength(1)
})

test('[AC-12] reopened task is active again', async ({ request }) => {
  const task = await seed(request, 'Milk', 'Home')
  expect((await patch(request, task.id, { done: true })).status()).toBe(200)
  const reopened = await patch(request, task.id, { done: false })
  expect(reopened.status()).toBe(200)
  const changed = await reopened.json()
  expect(changed.title).toBe('Milk')
  expect(changed.done).toBe(false)
  const tasks = await list(request)
  expect(tasks.find(item => item.id === task.id).done).toBe(false)
  expect(tasks.filter(item => item.done)).toHaveLength(0)
})
