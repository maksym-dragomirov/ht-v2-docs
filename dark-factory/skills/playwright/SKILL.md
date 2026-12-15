---
name: playwright
description: Write or repair Playwright UI and HTTP acceptance tests with isolated fixtures and case-level JUnit and HTML evidence.
---

# Playwright UI and API

Use the project's binding, base URL, fixtures and runner. Adapt the examples to the approved contract and existing selectors. Keep browser and HTTP specs separately selectable.

## Browser

Start from an isolated context per test. Seed only its prerequisites with a unique record and clean it up even on failure. Prefer label and role with accessible name. Scope duplicate controls to a named region or row. Use a test ID when semantics cannot identify the control. Avoid CSS chains, position indexes, forced clicks and fixed sleeps.

```js
test('[AC-02] recover after an invalid quantity', async ({ page }) => {
  await page.goto('/estimate')
  const quantity = page.getByLabel('Quantity')
  const submit = page.getByRole('button', { name: 'Estimate' })
  await quantity.fill('0')
  await submit.click()
  await expect(page.getByRole('alert')).toHaveText('Minimum is 1')
  await quantity.fill('1')
  await submit.click()
  await expect(page.getByRole('status')).toHaveText('1 item')
  await expect(page.getByRole('alert')).toBeHidden()
})
```

Await actions and retrying locator assertions. Assert the intermediate failure before recovery to catch stale success. For a required network event register the wait before triggering it. Keep the final assertion user-visible.

## HTTP

Use the request fixture with a test identity per permission level. Assert exact status and response shape. For mutations read back the effect through a public operation when available. If absent, name the unverified side effect. For denials check unchanged state using the authorized fixture. Keep first-party behavior real in acceptance tests.

```js
test('[AC-01] minimum quantity is accepted', async ({ request }) => {
  const response = await request.post('/estimate', { data: { quantity: 1 } })
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ items: 1 })
})
```

## Debug and report

Run one failing case by title in isolation. Inspect the first mismatched state, fixture and local trace. Correct readiness or isolation problems before running all suites. Never mask a race with retries. Check the trusted configuration writes JUnit to `$PROOF_DIR/$PROOF_SUITE.xml` and UI HTML to `$PROOF_DIR/ui-html/index.html`. For case proof after an assertion use `await test.info().attach("AC-02 recovered", { body: await page.screenshot(), contentType: "image/png" })` with synthetic data or use configured automatic screenshots. Keep private traces local. Flag missing configuration outside your ownership.

[Locators and isolation](https://playwright.dev/docs/best-practices) · [HTTP fixtures](https://playwright.dev/docs/api-testing) · [Reporters](https://playwright.dev/docs/test-reporters)
