import { test, expect } from '@playwright/test'
import { seed, patch, list, withOther } from './helpers.mjs'

const missing = '00000000-0000-4000-8000-000000000000'

test('[AC-13] other session cannot change a task', async ({ request, playwright, baseURL }) => {
  const task = await seed(request, 'Milk', 'Home')
  await withOther(playwright, baseURL, async other => {
    const response = await patch(other, task.id, { done: true })
    expect(response.status()).toBe(404)
    expect(await response.json()).toEqual({ error: 'Not found' })
  })
  const [saved] = await list(request)
  expect(saved.done).toBe(false)
})

test('[AC-13] missing task is rejected and nothing changes', async ({ request }) => {
  const task = await seed(request, 'Milk', 'Home')
  const response = await patch(request, missing, { done: true })
  expect(response.status()).toBe(404)
  expect(await response.json()).toEqual({ error: 'Not found' })
  const [saved] = await list(request)
  expect(saved.title).toBe(task.title)
  expect(saved.done).toBe(false)
})

for (const [name, data] of [
  ['string flag', { done: 'true' }],
  ['numeric flag', { done: 1 }],
  ['empty body', {}],
  ['extra key', { done: true, title: 'Bread' }],
]) {
  test(`[AC-13] rejects ${name} and keeps owner state`, async ({ request }) => {
    await seed(request, 'Milk', 'Home')
    const [task] = await list(request)
    const response = await patch(request, task.id, data)
    expect(response.status()).toBe(400)
    expect(await response.json()).toEqual({ error: 'Invalid task' })
    const [saved] = await list(request)
    expect(saved.title).toBe('Milk')
    expect(saved.done).toBe(false)
  })
}
