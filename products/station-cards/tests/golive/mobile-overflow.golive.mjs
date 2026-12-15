// NFR-06 / US-807: no horizontal page overflow at 375 px on the office screens, for every role.
// Pages that are not merged yet show the shell's "Not found" and are reported, not counted as checked.
import { test, expect } from '@playwright/test';
import { resetDb, gotoAs } from '../helpers.mjs';

const ROLES = ['santa', 'halls-admin', 'hall-responsible', 'board-changer', 'anyone'];
const HASHES = ['#/', '#/halls', '#/halls/1', '#/stations/3', '#/cards/K-014', '#/cards/K-014/history', '#/cards/K-014/note',
  '#/stations/3/cards', '#/stations/3/notes', '#/stations/3/guide', '#/stations/3/guide/review', '#/cards-queue',
  '#/requests', '#/report', '#/admin'];

test.beforeEach(({ request }) => resetDb(request));

test('[GL-375] no horizontal overflow at 375 px on any page a role can open', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  const checked = [];
  const notBuilt = [];
  const overflow = [];
  for (const role of ROLES) {
    for (const hash of HASHES) {
      await gotoAs(page, role, hash, { hall: role === 'hall-responsible' ? 1 : undefined });
      const state = await page.evaluate(() => ({
        real: Boolean(document.querySelector('main [data-testid^="page-"]')),
        over: document.documentElement.scrollWidth - window.innerWidth
      }));
      if (!state.real) { notBuilt.push(`${role} ${hash}`); continue; }
      checked.push(`${role} ${hash}`);
      if (state.over > 0) overflow.push(`${role} ${hash} (+${state.over}px)`);
    }
  }
  test.info().annotations.push({ type: 'pages-checked', description: String(checked.length) });
  test.info().annotations.push({ type: 'not-a-page-for-this-role-or-not-merged', description: String(notBuilt.length) });
  expect(overflow).toEqual([]);
  expect(checked.length, 'at least the start page of one role was measured').toBeGreaterThan(0);
});
