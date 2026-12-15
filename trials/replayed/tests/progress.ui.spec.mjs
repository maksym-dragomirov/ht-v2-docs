import { test, expect } from '@playwright/test'
import { seed, button } from './helpers.mjs'

test('[AC-11] completed task stays complete after refresh', async ({ page }) => {
  await seed(page.request, 'Milk', 'Home')
  await seed(page.request, 'Bread', 'Home')
  await page.goto('/')
  await expect(page.locator('#count')).toHaveText('0 of 2 complete')
  await button(page, 'Complete Milk').click()
  await expect(button(page, 'Reopen Milk')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#count')).toHaveText('1 of 2 complete')
  await page.reload()
  await expect(button(page, 'Reopen Milk')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#count')).toHaveText('1 of 2 complete')
  await expect(page.getByRole('progressbar', { name: 'Daily progress' })).toHaveJSProperty('value', 50)
})

test('[AC-12] reopened task returns progress to zero', async ({ page }) => {
  await seed(page.request, 'Milk', 'Home')
  await page.goto('/')
  await button(page, 'Complete Milk').click()
  await expect(page.locator('#count')).toHaveText('1 of 1 complete')
  await button(page, 'Reopen Milk').click()
  await expect(button(page, 'Complete Milk')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('#count')).toHaveText('0 of 1 complete')
  await expect(page.getByRole('progressbar', { name: 'Daily progress' })).toHaveJSProperty('value', 0)
})

test('[AC-14] empty list shows zero of zero', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#count')).toHaveText('0 of 0 complete')
  await expect(page.getByRole('progressbar', { name: 'Daily progress' })).toHaveJSProperty('value', 0)
})
