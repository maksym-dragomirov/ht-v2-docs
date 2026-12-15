// Held-out expectations. No model-owned modules or generated tests are imported here.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { argv } from 'node:process';
import { chromium, expect } from '@playwright/test';
import { start } from './app/server.mjs';

const cases = {
  pages: {
    valid: [[{ pages: 1 }, 10], [{ pages: 500 }, 5000]],
    invalid: [null, [], {}, { pages: 0 }, { pages: 501 }, { pages: 3.5 },
      { pages: true }, { pages: '1' }, { pages: 2, price: 0 }]
  },
  binding: {
    valid: [[{ pages: 7, bound: true }, 270], [{ pages: 7, bound: false }, 70]],
    invalid: [{ pages: 7 }, { pages: 7, bound: 'false' }, { pages: 7, bound: 1 },
      { pages: -2, bound: true }, { pages: 2, bound: false, price: 0 }]
  },
  discount: {
    valid: [
      [{ pages: 79, bound: true, member: true }, 990],
      [{ pages: 80, bound: true, member: true }, 900],
      [{ pages: 100, bound: false, member: true }, 900],
      [{ pages: 500, bound: true, member: true }, 5100],
      [{ pages: 500, bound: true, member: false }, 5200]
    ],
    invalid: [{ pages: 99, bound: false }, { pages: 10, bound: false, member: 'yes' },
      { pages: 10, bound: null, member: true }, { pages: 501, bound: false, member: true },
      { pages: 101, bound: false, member: true, discount: 999 }]
  }
};
const through = Object.keys(cases).indexOf(argv[2]);
assert(through >= 0, 'Use node oracle.mjs pages|binding|discount');
const base = 'http://127.0.0.1:43284';
async function checkApi(slug, input, cents) {
  const response = await globalThis.fetch(base + '/api/' + slug, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input)
  });
  const context = slug + ' ' + JSON.stringify(input);
  assert.equal(response.status, cents === undefined ? 400 : 200, context);
  assert.deepEqual(await response.json(),
    cents === undefined ? { error: 'Invalid input' } : { value: cents }, context);
}

const server = start();
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 820 } });
  page.setDefaultTimeout(5000);
  for (const [slug, { valid, invalid }] of Object.entries(cases).slice(0, through + 1)) {
    for (const input of invalid) await checkApi(slug, input);
    await page.goto(base + '/' + slug);
    for (const [input, cents] of valid) {
      await checkApi(slug, input, cents);
      await page.getByLabel('Pages', { exact: true }).fill(String(input.pages));
      if ('bound' in input) await page.getByLabel('Binding').setChecked(input.bound);
      if ('member' in input) await page.getByLabel('Member').setChecked(input.member);
      await page.getByRole('button', { name: 'Get quote' }).click();
      const expected = '$' + (cents / 100).toFixed(2);
      await expect(page.locator('output')).toHaveText(expected);
    }
    globalThis.console.log(JSON.stringify({ slug, http: valid.length + invalid.length, browser: valid.length, passed: true }));
  }
} finally {
  server.close();
  await browser?.close();
}
