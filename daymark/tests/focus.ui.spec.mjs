import { test, expect } from '@playwright/test'

test('[AC-21] a starred completed task keeps its state after reload', async ({ page }) => {
  await page.request.post('/api/tasks', { data: { title: 'Milk', area: 'Home' } })
  const bread = await (await page.request.post('/api/tasks', { data: { title: 'Bread', area: 'Home' } })).json()
  await page.request.patch(`/api/tasks/${bread.id}`, { data: { done: true } })

  await page.goto('/')
  const row = page.locator('#tasks li', { hasText: 'Bread' })
  const star = page.getByRole('button', { name: 'Star Bread', exact: true })
  await expect(row.getByRole('button', { name: 'Reopen Bread', exact: true })).toBeVisible()
  await expect(star).toHaveAttribute('aria-pressed', 'false')

  const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.url().endsWith(`/api/tasks/${bread.id}`))
  await star.click()
  await saved
  await expect(page.getByRole('button', { name: 'Unstar Bread', exact: true })).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  await page.getByRole('button', {name:'Focus', exact:true}).click()
  await expect(page.locator('#tasks li')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Unstar Bread', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(row.getByRole('button', { name: 'Reopen Bread', exact: true })).toBeVisible()
})

test('[AC-22] Focus shows only starred rows and All restores both tasks', async ({ page }) => {
  await page.request.post('/api/tasks', { data: { title: 'Milk', area: 'Home' } })
  const bread = await (await page.request.post('/api/tasks', { data: { title: 'Bread', area: 'Home' } })).json()
  await page.request.patch(`/api/tasks/${bread.id}`, { data: { starred: true } })

  await page.goto('/')
  await page.getByRole('button', { name: 'Focus', exact: true }).click()
  const rows = page.locator('#tasks li')
  await expect(rows).toHaveCount(1)
  await expect(page.locator('#tasks li', { hasText: 'Bread' })).toBeVisible()
  await expect(page.locator('#tasks li', { hasText: 'Milk' })).toHaveCount(0)

  const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.url().endsWith(`/api/tasks/${bread.id}`))
  await page.getByRole('button', { name: 'Unstar Bread', exact: true }).click()
  await saved
  await expect(page.getByText('Star a task to see it here.', { exact: true })).toBeVisible()
  await expect(rows).toHaveCount(0)

  await page.getByRole('button', { name: 'All', exact: true }).click()
  await expect(rows).toHaveCount(2)
  await expect(page.locator('#tasks li', { hasText: 'Milk' })).toBeVisible()
  await expect(page.locator('#tasks li', { hasText: 'Bread' })).toBeVisible()
})
