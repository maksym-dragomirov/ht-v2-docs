import { test, expect } from '@playwright/test'
import { seed, patch, list } from './helpers.mjs'

test('[AC-21] star persists and keeps done', async ({ request }) => {
  const task = await seed(request, 'Milk')
  expect(task.starred).toBe(false)
  await patch(request, task.id, { done: true })
  const response = await patch(request, task.id, { starred: true })
  expect(response.status()).toBe(200)
  const body = await response.json()
  expect(body.starred).toBe(true)
  expect(body.done).toBe(true)
  const saved = (await list(request)).find(item => item.id === task.id)
  expect(saved.starred).toBe(true)
  expect(saved.done).toBe(true)
})

test('[AC-22] unstar keeps both tasks in All', async ({ request }) => {
  const first = await seed(request, 'Milk')
  const second = await seed(request, 'Bread')
  await patch(request, first.id, { starred: true })
  const response = await patch(request, first.id, { starred: false })
  expect(response.status()).toBe(200)
  expect((await response.json()).starred).toBe(false)
  const saved = await list(request)
  expect(saved.length).toBe(2)
  expect(saved.find(item => item.id === first.id).starred).toBe(false)
  expect(saved.find(item => item.id === second.id).starred).toBe(false)
})
