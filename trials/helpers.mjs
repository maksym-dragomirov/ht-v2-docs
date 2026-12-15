// Generic setup helpers. Keep task-specific expectations in each spec.
import { expect } from '@playwright/test'

export async function seed(request, title = 'Milk', area = 'Home') {
  const response = await request.post('/api/tasks', { data: { title, area } })
  expect(response.status()).toBe(201)
  return response.json()
}

export const patch = (request, id, data) => request.patch('/api/tasks/' + id, { data })
export const list = async request => {
  const response = await request.get('/api/tasks')
  expect(response.status()).toBe(200)
  return response.json()
}
export const button = (page, name) => page.getByRole('button', { name, exact: true })
export async function withOther(playwright, baseURL, run) {
  const other = await playwright.request.newContext({ baseURL })
  try { await run(other) } finally { await other.dispose() }
}
