import { test, expect } from '@playwright/test'
import { seed, patch, button } from './helpers.mjs'

const rows = page => page.getByRole('list', { name: 'Tasks' }).getByRole('listitem')

test('[AC-21] star survives reload and keeps completion', async ({ page }) => {
  const milk = await seed(page.request, 'Milk')
  await patch(page.request, milk.id, { done: true })
  await seed(page.request, 'Bread')
  await page.goto('/')
  await button(page, 'Star Bread').click()
  await expect(button(page, 'Unstar Bread')).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(button(page, 'Unstar Bread')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Reopen Milk')).toHaveAttribute('aria-pressed', 'true')
})

test('[AC-22] focus hides unstarred rows and empty state links back', async ({ page }) => {
  const milk = await seed(page.request, 'Milk')
  await seed(page.request, 'Bread')
  await patch(page.request, milk.id, { starred: true })
  await page.goto('/')
  await button(page, 'Focus').click()
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText('Milk')
  await button(page, 'Unstar Milk').click()
  await expect(page.getByRole('status')).toHaveText('Star a task to see it here.')
  await expect(rows(page)).toHaveCount(0)
  await button(page, 'All').click()
  await expect(rows(page)).toHaveCount(2)
  await expect(button(page, 'Star Milk')).toBeVisible()
  await expect(button(page, 'Star Bread')).toBeVisible()
})

const widths = [['AC-24', 390], ['AC-25', 1120]]
for (const [id, width] of widths) {
  test(`[${id}] ${width}px keeps progress and shows one priority in Focus`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 })
    await seed(page.request, 'Milk', 'Home')
    await seed(page.request, 'Desk', 'Studio')
    await seed(page.request, 'Bread', 'Errands')
    await seed(page.request, 'Tea', 'Home')
    await page.goto('/')
    await button(page, 'Complete Milk').click()
    await expect(button(page, 'Reopen Milk')).toHaveAttribute('aria-pressed', 'true')
    await button(page, 'Star Bread').click()
    await expect(button(page, 'Unstar Bread')).toHaveAttribute('aria-pressed', 'true')
    await page.reload()
    await expect(button(page, 'Reopen Milk')).toHaveAttribute('aria-pressed', 'true')
    await expect(button(page, 'Unstar Bread')).toHaveAttribute('aria-pressed', 'true')
    await button(page, 'Focus').click()
    await expect(rows(page)).toHaveCount(1)
    await expect(rows(page)).toContainText('Bread')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

const progressCases = [['AC-24', 390], ['AC-25', 1120]]
for (const [id, width] of progressCases) {
  test(`[${id}] ${width}px keeps count and meter after reload`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 })
    await seed(page.request, 'Milk', 'Home')
    await seed(page.request, 'Desk', 'Studio')
    await seed(page.request, 'Bread', 'Errands')
    await seed(page.request, 'Tea', 'Home')
    await page.goto('/')
    await button(page, 'Complete Milk').click()
    await expect(button(page, 'Reopen Milk')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#count')).toHaveText('1 of 4 complete')
    await button(page, 'Star Bread').click()
    await expect(button(page, 'Unstar Bread')).toHaveAttribute('aria-pressed', 'true')
    await page.reload()
    await expect(page.locator('#count')).toHaveText('1 of 4 complete')
    await expect(page.locator('#meter')).toHaveAttribute('value', '25')
    await button(page, 'Focus').click()
    await expect(rows(page)).toHaveCount(1)
    await expect(rows(page)).toContainText('Bread')
  })
}
