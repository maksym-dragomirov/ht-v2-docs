import { test, expect } from '@playwright/test'
import { resetDb, freezeClock, gotoAs } from './helpers.mjs'

const Q6 = '#/stations/4/guide/questions/6'
const Q1 = '#/stations/4/guide/questions/1'
const YES = 'Yes. Switch it off at the wall socket during every break.'
const NEW = 'In the blue drawer under the programmer table.'
const HANDS = 'A veteran shows this at the station. Call them.'
const PL = 'To pokazuje weteran przy stanowisku. Zawołaj go.'
const UK = 'Це показує ветеран біля станції. Покличте його.'
const REFUSAL = 'Remove the name, shift or time: the guide must not point at anyone.'
const READ = 'Tick that the answer was read back to the veteran and the veteran confirmed it.'

test.beforeEach(async ({ request }) => {
  await resetDb(request)
  await freezeClock(request, '2026-12-15T10:00:00Z')
})

test('[AC-6021] saving through the form closes the question with the default role', async ({ page }) => {
  await gotoAs(page, 'santa', Q6)
  await expect(page.getByTestId('answer-state')).toHaveText('Open')
  await expect(page.getByTestId('field-role')).toHaveValue('setup technician')
  await page.getByTestId('field-answer-en').fill(YES)
  await page.getByTestId('field-readback').check()
  await page.getByTestId('save-answer').click()
  await expect(page.getByTestId('banner-saved')).toContainText('is closed: print the sheet and the new contents page.')
  await expect(page.getByTestId('answer-state')).toHaveText('Closed')
})

test('[AC-6022] a refused answer keeps the text and recovers after a fix', async ({ page }) => {
  await gotoAs(page, 'santa', Q6)
  await page.getByTestId('field-answer-en').fill('Ask veteran Halvard about it.')
  await page.getByTestId('field-readback').check()
  await page.getByTestId('save-answer').click()
  await expect(page.getByTestId('form-error-answer')).toHaveText(REFUSAL)
  await expect(page.getByTestId('field-answer-en')).toHaveValue('Ask veteran Halvard about it.')
  await expect(page.getByTestId('answer-state')).toHaveText('Open')
  await page.getByTestId('field-answer-en').fill(YES)
  await page.getByTestId('save-answer').click()
  await expect(page.getByTestId('banner-saved')).toBeVisible()
  await expect(page.getByTestId('answer-state')).toHaveText('Closed')
})

test('[AC-6022] a save without the tick shows the read-back message and keeps the text', async ({ page }) => {
  await gotoAs(page, 'santa', Q6)
  await page.getByTestId('field-answer-en').fill(YES)
  await page.getByTestId('save-answer').click()
  await expect(page.getByTestId('form-error-answer')).toHaveText(READ)
  await expect(page.getByTestId('field-answer-en')).toHaveValue(YES)
})

test('[AC-6023] a printed answer shows the printed note, then the reprint banner after saving', async ({ page }) => {
  await gotoAs(page, 'santa', Q1)
  await expect(page.getByTestId('answer-state')).toHaveText('Printed')
  await expect(page.getByTestId('note-printed')).toContainText('The sheet is already in the binder.')
  await page.getByTestId('field-answer-en').fill(NEW)
  await page.getByTestId('field-readback').check()
  await page.getByTestId('save-answer').click()
  await expect(page.getByTestId('banner-reprint')).toHaveText('The sheet is already in the binder. Print it again and replace it.')
  await expect(page.getByTestId('answer-state')).toHaveText('Closed')
  await expect(page.getByTestId('field-answer-pl')).toHaveValue(NEW)
})

test('[AC-6031] the veteran shows this fills every language with the fixed texts', async ({ page }) => {
  await gotoAs(page, 'santa', Q6)
  await page.getByTestId('answer-hands').click()
  await expect(page.getByTestId('field-answer-en')).toHaveValue(HANDS)
  await expect(page.getByTestId('field-answer-pl')).toHaveValue(PL)
  await expect(page.getByTestId('field-answer-pl')).toHaveAttribute('data-following', 'true')
  await expect(page.getByTestId('field-answer-uk')).toHaveValue(UK)
})

test('[AC-6031] French on Board intake copies the English hands sentence', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/1/guide/questions/9')
  await page.getByTestId('answer-hands').click()
  await expect(page.getByTestId('field-answer-fr')).toHaveValue(HANDS)
})

test('[AC-6051] an edited translation keeps its text while the English changes', async ({ page }) => {
  await gotoAs(page, 'santa', Q6)
  const en = page.getByTestId('field-answer-en')
  const pl = page.getByTestId('field-answer-pl')
  const uk = page.getByTestId('field-answer-uk')
  await en.fill('Typed English.')
  await expect(pl).toHaveValue('Typed English.')
  await expect(pl).toHaveAttribute('data-following', 'true')
  await expect(uk).toHaveValue('Typed English.')
  await pl.fill('Reczna wersja.')
  await expect(pl).toHaveAttribute('data-following', 'false')
  await en.fill('Changed English.')
  await expect(pl).toHaveValue('Reczna wersja.')
  await expect(uk).toHaveValue('Changed English.')
  await page.getByTestId('field-readback').check()
  await page.getByTestId('save-answer').click()
  await expect(page.getByTestId('banner-saved')).toBeVisible()
  await expect(page.getByTestId('kind-pl')).toHaveText('Corrected translation')
  await expect(page.getByTestId('kind-uk')).toHaveText('Machine translation')
  await expect(uk).toHaveValue('Changed English.')
})
