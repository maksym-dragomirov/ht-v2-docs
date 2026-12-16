import { expect, test } from '@playwright/test';
import { gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-3051] R-1 shows Open, STOP informational, Updated 2/2 done and Paper replaced 1/2 not done', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('request-state-1')).toHaveText('Open');
  await expect(page.getByTestId('request-step-1-1')).toHaveText('1. Board changed, STOP cards up');
  await expect(page.getByTestId('request-step-1-1')).toHaveAttribute('data-informational', 'true');
  await expect(page.getByTestId('request-step-2-1')).toHaveText('2. Updated 2/2');
  await expect(page.getByTestId('request-step-2-1')).toHaveAttribute('data-done', 'true');
  await expect(page.getByTestId('request-step-3-1')).toHaveText('3. Paper replaced 1/2');
  await expect(page.getByTestId('request-step-3-1')).toHaveAttribute('data-done', 'false');
});

test('[AC-3052] the list shows five requests newest first and the nav count 4', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.locator('[data-testid^="request-link-"]')).toHaveText(['R-3', 'R-2', 'R-5', 'R-1', 'R-4']);
  await expect(page.getByTestId('request-where-3')).toHaveText('Electronics › Board repair');
  await expect(page.getByTestId('request-board-3')).toHaveText(/^EL-04 · /);
  await expect(page.getByTestId('request-time-3')).toHaveText('2026-12-13 11:45');
  await expect(page.getByTestId('nav-requests')).toHaveText('Requests (4)');
});

test('[AC-3061] R-4 shows Closed with 2.1 days and open R-1 shows no days', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('request-state-4')).toHaveText('Closed');
  await expect(page.getByTestId('request-days-4')).toHaveText('2.1 days from request to paper replaced');
  await expect(page.getByTestId('request-state-1')).toHaveText('Open');
  await expect(page.getByTestId('request-days-1')).toHaveCount(0);
});

test('[AC-3053] board changer sees plain card codes; santa sees links to the cards', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests');
  const cards = page.getByTestId('request-cards-1');
  await expect(cards).toContainText('K-014');
  await expect(cards.getByRole('link')).toHaveCount(0);
  await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(1);
  await gotoAs(page, 'santa', '#/requests');
  const linked = page.getByTestId('request-cards-1');
  await expect(linked.getByRole('link', { name: 'K-014' })).toHaveAttribute('href', '#/cards/K-014');
  await expect(linked.getByRole('link', { name: 'K-015' })).toHaveAttribute('href', '#/cards/K-015');
});

test('[AC-3052] every seed row shows its time and a non-empty reason', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests');
  const times = { 1: '2026-12-10 08:30', 2: '2026-12-12 14:10', 3: '2026-12-13 11:45', 4: '2026-11-17 08:00', 5: '2026-12-10 08:40' };
  for (const [id, time] of Object.entries(times)) {
    await expect(page.getByTestId(`request-time-${id}`)).toHaveText(time);
    await expect(page.getByTestId(`request-reason-${id}`)).toHaveText(/\S/);
  }
});
