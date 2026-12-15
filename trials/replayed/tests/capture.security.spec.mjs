import { test, expect, request as newRequest } from '@playwright/test'

test('[AC-02] rejects non-JSON, extra-key and prototype-key bodies', async ({ request }) => {
  const plain = await request.post('/api/tasks', { headers: { 'Content-Type': 'text/plain' }, data: JSON.stringify({ title: 'Milk', area: 'Home' }) })
  const extra = await request.post('/api/tasks', { data: { title: 'Milk', area: 'Home', done: true } })
  const proto = await request.post('/api/tasks', { headers: { 'Content-Type': 'application/json' }, data: '{"__proto__":{"title":"x"},"area":"Home"}' })
  for (const response of [plain, extra, proto]) {
    expect(response.status()).toBe(400)
    expect(await response.json()).toEqual({ error: 'Invalid task' })
  }
  expect(await (await request.get('/api/tasks')).json()).toEqual([])
})

test('[AC-02] rejects oversized bodies and keeps the list empty', async ({ request }) => {
  const response = await request.post('/api/tasks', { data: { title: 'a'.repeat(5000), area: 'Home' } })
  expect(response.status()).toBe(400)
  expect(await (await request.get('/api/tasks')).json()).toEqual([])
})

test('[AC-03] stores HTML-like text literally and hides it from another session', async ({ request, baseURL }) => {
  const created = await request.post('/api/tasks', { data: { title: '<b>milk</b>', area: 'Home' } })
  expect((await created.json()).title).toBe('<b>milk</b>')
  const tasks = await (await request.get('/api/tasks')).json()
  expect(tasks[0].title).toBe('<b>milk</b>')
  const other = await newRequest.newContext({ baseURL })
  try {
    expect(await (await other.get('/api/tasks')).json()).toEqual([])
  } finally {
    await other.dispose()
  }
})
