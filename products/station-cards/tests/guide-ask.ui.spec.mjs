import { test, expect } from '@playwright/test'
import { resetDb, freezeClock, asRole, gotoAs } from './helpers.mjs'

const FORM = '#/stations/4/guide/new'
const RECORDED = 'Recorded. The question waits for the veteran: take it in the batch at the end of the shift, or at once together with the newcomer if they are standing without work.'

test.beforeEach(async ({ request }) => {
  await resetDb(request)
  await freezeClock(request, '2026-12-15T10:00:00Z')
})

async function december(request) {
  const body = await (await request.get('/api/guide/ask-counts', { headers: asRole('santa') })).json()
  return body.counts.find(r => r.hallId === 1 && r.month === '2026-12')
}
async function openForm(page) {
  await gotoAs(page, 'hall-responsible', FORM, { hall: 1 })
  await expect(page.getByTestId('guide-new-title')).toHaveText('New question')
}

test('[AC-6081] records a question from the form and the hall new count rises by 1', async ({ page, request }) => {
  await openForm(page)
  await expect(page.getByLabel(/Question in/)).toHaveCount(3)
  expect(await december(request)).toMatchObject({ new: 2, repeat: 9 })
  await page.getByLabel('Topic', { exact: true }).selectOption('How the work goes')
  await page.getByLabel('Question in English').fill('Where do I put the board after flashing?')
  await page.getByRole('button', { name: 'Record the question' }).click()
  await expect(page.getByTestId('banner-recorded')).toContainText(RECORDED)
  await expect(page.getByLabel('Question in English')).toHaveValue('')
  expect(await december(request)).toMatchObject({ new: 3, repeat: 9 })
})

test('[AC-6081] prefills the English question from the text parameter', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', '#/stations/4/guide/new?text=after%20flashing', { hall: 1 })
  await expect(page.getByLabel('Question in English')).toHaveValue('after flashing')
})

test('[AC-6082] disables submit until a language is filled and keeps typed text on refusal', async ({ page, request }) => {
  await openForm(page)
  const submit = page.getByRole('button', { name: 'Record the question' })
  await expect(submit).toBeDisabled()
  await page.getByLabel('Question in English').fill('   ')
  await expect(submit).toBeDisabled()
  await page.getByLabel('Question in Polish').fill('Gdzie kładziemy płytkę?')
  await expect(submit).toBeEnabled()
  await submit.click()
  await expect(page.getByTestId('form-error-question')).toHaveText('Write the question in English too.')
  await expect(page.getByLabel('Question in Polish')).toHaveValue('Gdzie kładziemy płytkę?')
  await page.getByLabel('Question in English').fill('Cabinet')
  await submit.click()
  await expect(page.getByTestId('form-error-question')).toHaveText('Describe the question (a few words at least).')
  await expect(page.getByLabel('Question in English')).toHaveValue('Cabinet')
  expect(await december(request)).toMatchObject({ new: 2 })
})

test('[AC-6082] shows the duplicate refusal and keeps the English text', async ({ page, request }) => {
  await openForm(page)
  await page.getByLabel('Question in English').fill('Where are the spare programmer cables?')
  await page.getByRole('button', { name: 'Record the question' }).click()
  await expect(page.getByTestId('form-error-question')).toHaveText('This question is already in the binder. Find it with the search.')
  await expect(page.getByLabel('Question in English')).toHaveValue('Where are the spare programmer cables?')
  expect(await december(request)).toMatchObject({ new: 2 })
})
