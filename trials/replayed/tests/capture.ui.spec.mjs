import { test, expect } from '@playwright/test'

const list = page => page.getByRole('list', { name: 'Tasks' })
const submit = page => page.getByRole('button', { name: 'Add task', exact: true })
const title = page => page.getByLabel('Task', { exact: true })

test('[AC-01] saves a padded Home task and restores it after reload', async ({ page }) => {
  await page.goto('/')
  await expect(submit(page)).toBeEnabled()
  await title(page).fill('  Milk  ')
  await page.getByLabel('Area', { exact: true }).selectOption('Home')
  await submit(page).click()
  await expect(list(page).getByText('Milk', { exact: true })).toBeVisible()
  await expect(list(page).getByText('Home', { exact: true })).toBeVisible()
  await page.reload()
  await expect(list(page).getByText('Milk', { exact: true })).toBeVisible()
})

test('[AC-02] shows the blank-title error then recovers with a valid task', async ({ page }) => {
  await page.goto('/')
  await expect(submit(page)).toBeEnabled()
  await submit(page).click()
  await expect(page.getByRole('alert')).toHaveText('Enter 1–80 characters.')
  await expect(list(page).getByRole('listitem')).toHaveCount(0)
  await title(page).fill('Milk')
  await submit(page).click()
  await expect(page.getByRole('alert')).toBeEmpty()
  await expect(list(page).getByText('Milk', { exact: true })).toBeVisible()
})

test('[AC-02] rejects an 81-character title without adding a row', async ({ page }) => {
  await page.goto('/')
  await expect(submit(page)).toBeEnabled()
  await title(page).fill('a'.repeat(81))
  await submit(page).click()
  await expect(page.getByRole('alert')).toHaveText('Enter 1–80 characters.')
  await expect(list(page).getByRole('listitem')).toHaveCount(0)
})

test('[AC-03] renders HTML-like text literally and keeps it out of another browser', async ({ page, browser }) => {
  await page.goto('/')
  await expect(submit(page)).toBeEnabled()
  await title(page).fill('<b>milk</b>')
  await submit(page).click()
  await expect(list(page).getByText('<b>milk</b>', { exact: true })).toBeVisible()
  await expect(list(page).locator('b')).toHaveCount(0)
  const other = await browser.newContext()
  try {
    const second = await other.newPage()
    await second.goto('/')
    await expect(submit(second)).toBeEnabled()
    await expect(list(second).getByRole('listitem')).toHaveCount(0)
    await expect(second.getByRole('status')).toHaveText('A clear page. Add your first task above.')
  } finally {
    await other.close()
  }
})
