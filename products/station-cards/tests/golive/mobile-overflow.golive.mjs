// NFR-06 / US-807: no horizontal page overflow at 375 px on the office screens, for every role.
// Each registered route has a seeded representative. Redirects are counted separately.
import { test, expect } from '@playwright/test';
import { resetDb, gotoAs } from '../helpers.mjs';

const ROLES = ['santa', 'halls-admin', 'hall-responsible', 'board-changer', 'anyone'];
const HASHES = [
  '#/', '#/home', '#/halls', '#/halls/1', '#/stations/3',
  '#/stations/3/cards', '#/stations/3/cards/new', '#/cards/K-014', '#/cards/K-014/edit',
  '#/cards/K-014/history', '#/cards/K-014/revisions/2', '#/cards/K-014/note', '#/cards-queue',
  '#/stations/3/notes', '#/stations/3/guide', '#/stations/3/guide/new',
  '#/stations/4/guide/questions/1', '#/stations/3/guide/print', '#/stations/3/guide/review',
  '#/requests', '#/requests/new', '#/requests/1', '#/requests/1/confirm',
  '#/report', '#/report/1', '#/report/1/guide', '#/report/privacy', '#/admin', '#/admin/catalogue'
];

test.beforeEach(({ request }) => resetDb(request));

test('[GL-375] no horizontal overflow at 375 px on any page a role can open', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 375, height: 760 });
  const checked = [];
  const notBuilt = [];
  const overflow = [];
  for (const role of ROLES) {
    for (const hash of HASHES) {
      await gotoAs(page, role, hash, { hall: role === 'hall-responsible' ? 1 : undefined });
      await expect(page.locator('main h1').first()).toBeVisible();
      const state = await page.evaluate(expected => ({
        real: location.hash === expected && Boolean(document.querySelector('main > [data-testid^="page-"]'))
          && !document.querySelector('main [data-testid="page-error"]'),
        over: document.documentElement.scrollWidth - window.innerWidth
      }), hash);
      if (!state.real) { notBuilt.push(`${role} ${hash}`); continue; }
      checked.push(`${role} ${hash}`);
      if (state.over > 0) overflow.push(`${role} ${hash} (+${state.over}px)`);
    }
  }
  test.info().annotations.push({ type: 'pages-checked', description: String(checked.length) });
  test.info().annotations.push({ type: 'not-a-page-for-this-role-or-not-merged', description: String(notBuilt.length) });
  expect(overflow).toEqual([]);
  for (const hash of HASHES.slice(1)) {
    expect(checked.some(entry => entry.endsWith(' ' + hash)), `at least one role measured ${hash}`).toBe(true);
  }
});
