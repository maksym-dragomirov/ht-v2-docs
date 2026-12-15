import { test, expect } from '@playwright/test'

async function seedTask(page, title) {
  const response = await page.request.post('/api/tasks', { data: { title, area: 'Home' } })
  expect(response.status()).toBe(201)
  return response.json()
}

test('[AC-11] completed task stays complete after refresh', async ({ page }) => {
  await seedTask(page, '<b>milk</b>')
  await seedTask(page, 'bread')
  await page.goto('/')
  await expect(page.locator('#count')).toHaveText('0 of 2 complete')
  await expect(page.locator('#meter')).toHaveJSProperty('value', 0)

  const saved = page.waitForResponse((response) => response.request().method() === 'PATCH' && response.url().includes('/api/tasks/'))
  await page.getByRole('button', { name: 'Complete <b>milk</b>', exact: true }).click()
  expect((await saved).status()).toBe(200)
  const completed = page.getByRole('button', { name: 'Reopen <b>milk</b>', exact: true })
  await expect(completed).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#count')).toHaveText('1 of 2 complete')
  await expect(page.locator('#meter')).toHaveJSProperty('value', 50)
  await expect(page.locator('b')).toHaveCount(0)

  await page.reload()
  await expect(page.getByRole('button', { name: 'Reopen <b>milk</b>', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#count')).toHaveText('1 of 2 complete')
  await expect(page.locator('#meter')).toHaveJSProperty('value', 50)
})

test('[AC-12] reopened task returns progress to zero', async ({ page }) => {
  const milk = await seedTask(page, 'milk')
  const finish = await page.request.patch(`/api/tasks/${milk.id}`, { data: { done: true } })
  expect(finish.status()).toBe(200)
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Reopen milk', exact: true })).toBeVisible()
  await expect(page.locator('#count')).toHaveText('1 of 1 complete')
  await expect(page.locator('#meter')).toHaveJSProperty('value', 100)

  const saved = page.waitForResponse((response) => response.request().method() === 'PATCH' && response.url().includes('/api/tasks/'))
  await page.getByRole('button', { name: 'Reopen milk', exact: true }).click()
  expect((await saved).status()).toBe(200)
  await expect(page.getByRole('button', { name: 'Complete milk', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('#count')).toHaveText('0 of 1 complete')
  await expect(page.locator('#meter')).toHaveJSProperty('value', 0)

  await page.reload()
  await expect(page.locator('#count')).toHaveText('0 of 1 complete')
  await expect(page.locator('#meter')).toHaveJSProperty('value', 0)
})

test('[AC-14] an empty day has zero progress', async ({page}) => {
  await page.goto('/')
  await expect(page.locator('#count')).toHaveText('0 of 0 complete')
  await expect(page.locator('#meter')).toHaveJSProperty('value', 0)
})

test('[AC-11] repeating a completion keeps one finished task after reload', async ({page}) => {
  const task = await seedTask(page, 'Plan a walk')
  for (let i = 0; i < 2; i++) {
    const response = await page.request.patch('/api/tasks/' + task.id, {data:{done:true}})
    expect(response.status()).toBe(200)
  }
  await page.goto('/')
  await expect(page.locator('#count')).toHaveText('1 of 1 complete')
  await expect(page.locator('#meter')).toHaveJSProperty('value', 100)
})
