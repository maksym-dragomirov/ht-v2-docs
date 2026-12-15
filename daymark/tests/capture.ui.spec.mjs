import { test, expect } from '@playwright/test'

test('[AC-01] saves a padded Home task and restores it after reload', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Task', { exact: true }).fill('  Milk  ')
  await page.getByLabel('Area', { exact: true }).selectOption('Home')
  const saved = page.waitForResponse(r => r.url().endsWith('/api/tasks') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Add task' }).click()
  expect((await saved).status()).toBe(201)

  const row = page.getByRole('listitem').filter({ hasText: 'Milk' })
  await expect(row).toContainText('Home')
  await page.reload()
  await expect(row).toContainText('Home')
  await expect(page.getByRole('listitem')).toHaveCount(1)
})

test('[AC-02] recovers after blank and overlong titles', async ({ page }) => {
  await page.goto('/')
  const title = page.getByLabel('Task', { exact: true })
  const submit = page.getByRole('button', { name: 'Add task' })

  await title.fill('   ')
  await submit.click()
  await expect(page.getByRole('alert')).toHaveText('Enter 1–80 characters.')
  await expect(page.getByRole('listitem')).toHaveCount(0)

  await page.reload()
  await expect(submit).toBeEnabled()
  await expect(page.locator('#error')).toHaveText('')
  await title.fill('a'.repeat(81))
  await submit.click()
  await expect(page.getByRole('alert')).toHaveText('Enter 1–80 characters.')

  await expect(page.getByRole('listitem')).toHaveCount(0)
  await title.fill('Milk')
  await submit.click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Milk' })).toBeVisible()
  await expect(page.locator('#error')).toHaveText('')
  await expect(title).toHaveValue('')
  await expect(title).toBeFocused()
})

test('[AC-03] renders HTML-like text literally and keeps it out of another browser', async ({ page, browser, baseURL }) => {
  await page.goto('/')
  await page.getByLabel('Task', { exact: true }).fill('<b>milk</b>')
  await page.getByLabel('Area', { exact: true }).selectOption('Home')
  await page.getByRole('button', { name: 'Add task' }).click()
  await expect(page.getByRole('listitem')).toContainText('<b>milk</b>')
  await expect(page.locator('#tasks b')).toHaveCount(0)

  const other = await browser.newContext({ baseURL })
  try {
    const otherPage = await other.newPage()
    await otherPage.goto('/')
    await expect(otherPage.getByRole('button', { name: 'Add task' })).toBeEnabled()
    await expect(otherPage.getByRole('listitem')).toHaveCount(0)
  } finally {
    await other.close()
  }
})
