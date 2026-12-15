import { test, expect } from '@playwright/test'
import { seed, patch, list, withOther } from './helpers.mjs'

const badFlags = [{ starred: 'true' }, { starred: 1 }, { starred: null }, { starred: true, done: true }, [true], {}]

test('[AC-23] bad flags are rejected and state is unchanged', async ({ request }) => {
  const task = await seed(request, 'Milk')
  for (const data of badFlags) {
    const response = await patch(request, task.id, data)
    expect(response.status()).toBe(400)
  }
  const saved = (await list(request)).find(item => item.id === task.id)
  expect(saved.starred).toBe(false)
  expect(saved.done).toBe(false)
})

test('[AC-23] other session cannot star and owner state is unchanged', async ({ request, playwright, baseURL }) => {
  const task = await seed(request, 'Milk')
  await withOther(playwright, baseURL, async other => {
    const response = await patch(other, task.id, { starred: true })
    expect(response.status()).toBe(404)
  })
  const saved = (await list(request)).find(item => item.id === task.id)
  expect(saved.starred).toBe(false)
  expect(saved.done).toBe(false)
})

test('[AC-23] missing task star is rejected', async ({ request }) => {
  const response = await patch(request, '00000000-0000-0000-0000-000000000000', { starred: true })
  expect(response.status()).toBe(404)
})

test('[AC-23] other session denial leaks no task fields', async ({ request, playwright, baseURL }) => {
  const task = await seed(request, 'Milk')
  await withOther(playwright, baseURL, async other => {
    const response = await patch(other, task.id, { starred: true })
    expect(response.status()).toBe(404)
    const text = await response.text()
    expect(text).not.toContain('Milk')
    expect(text).not.toContain(task.id)
  })
})
