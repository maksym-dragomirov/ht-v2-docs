// NFR-04 / US-807: a printed card is one card per sheet, at most 15 cm wide, title at least 22 pt,
// steps at least 16 pt, a border of at least 3 pt. Measured in print emulation. The card print
// view belongs to epic E2; until it is merged this test is SKIPPED (reported, never green).
// Adjust SELECTORS in one place if E2 names its print elements differently.
import { test, expect } from '@playwright/test';
import { resetDb, gotoAs } from '../helpers.mjs';

const LIMITS = { maxWidthCm: 15, titlePt: 22, stepsPt: 16, borderPt: 3 };
const SELECTORS = { area: '.print-area', title: 'h1, h2', step: 'ol li', trigger: '[data-testid="print-card"]' };
const CARDS = ['K-014', 'K-100'];
const PX_PER_CM = 96 / 2.54;
const PX_PER_PT = 96 / 72;

test.beforeEach(({ request }) => resetDb(request));

for (const code of CARDS) {
  test(`[GL-PRINT] card ${code} prints as one sheet within the NFR-04 sizes`, async ({ page, browserName }) => {
    await page.addInitScript(() => { window.print = () => {}; });
    await gotoAs(page, 'santa', `#/cards/${code}`);
    const trigger = page.locator(SELECTORS.trigger);
    if (await trigger.count()) await trigger.first().click();
    test.skip(await page.locator(SELECTORS.area).count() === 0, 'no .print-area on the card page: epic E2 is not merged yet');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator(SELECTORS.area)).toHaveCount(1);
    const m = await page.evaluate(({ sel }) => {
      const px = el => parseFloat(getComputedStyle(el).fontSize);
      const area = document.querySelector(sel.area);
      const title = area.querySelector(sel.title);
      const steps = [...area.querySelectorAll(sel.step)].map(px);
      const bordered = [area, ...area.children].map(el => parseFloat(getComputedStyle(el).borderTopWidth)).filter(w => w > 0);
      return { width: area.getBoundingClientRect().width, title: title ? px(title) : null, steps, border: bordered.length ? Math.max(...bordered) : 0 };
    }, { sel: SELECTORS });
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
