// NFR-04 / US-807: a printed card is one card per sheet, at most 15 cm wide, title at least 22 pt,
// steps at least 16 pt, a border of at least 3 pt. Measured in print emulation. The card print
// view belongs to epic E2. Measure the rendered sheet inside the print area.
import { test, expect } from '@playwright/test';
import { resetDb, gotoAs } from '../helpers.mjs';

const LIMITS = { maxWidthCm: 15, titlePt: 22, stepsPt: 16, borderPt: 3 };
const SELECTORS = { area: '.print-area', sheet: '[data-testid="print-sheet"]',
  title: '[data-testid="print-title"]', step: '[data-testid="print-steps"] li' };
const CARDS = ['K-014', 'K-100'];
const PX_PER_CM = 96 / 2.54;
const PX_PER_PT = 96 / 72;

test.beforeEach(({ request }) => resetDb(request));

for (const code of CARDS) {
  test(`[GL-PRINT] card ${code} prints as one sheet within the NFR-04 sizes`, async ({ page, browserName }) => {
    await page.addInitScript(() => { window.print = () => {}; });
    await gotoAs(page, 'santa', `#/cards/${code}`);
    await page.getByTestId('print-card').click();
    const sheet = page.locator(SELECTORS.area).locator(SELECTORS.sheet);
    await expect(sheet).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator(SELECTORS.area)).toHaveCount(1);
    const m = await sheet.evaluate((area, selectors) => {
      const px = el => parseFloat(getComputedStyle(el).fontSize);
      const title = area.querySelector(selectors.title);
      const steps = [...area.querySelectorAll(selectors.step)].map(px);
      const style = getComputedStyle(area);
      const border = Math.min(...['Top', 'Right', 'Bottom', 'Left'].map(side => parseFloat(style[`border${side}Width`])));
      return { width: area.getBoundingClientRect().width, title: title ? px(title) : null, steps, border };
    }, SELECTORS);
    expect(m.width / PX_PER_CM, 'width in cm').toBeLessThanOrEqual(LIMITS.maxWidthCm + 0.05);
    expect(m.title, 'title found').not.toBeNull();
    expect(m.title / PX_PER_PT, 'title pt').toBeGreaterThanOrEqual(LIMITS.titlePt - 0.1);
    expect(m.steps.length, 'steps found').toBeGreaterThan(0);
    for (const s of m.steps) expect(s / PX_PER_PT, 'step pt').toBeGreaterThanOrEqual(LIMITS.stepsPt - 0.1);
    expect(m.border / PX_PER_PT, 'border pt').toBeGreaterThanOrEqual(LIMITS.borderPt - 0.1);
    if (browserName === 'chromium') {
      const pdf = await page.pdf({ format: 'A4' });
      const sheets = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
      expect(sheets, 'sheets of paper').toBe(1);
    }
  });
}
