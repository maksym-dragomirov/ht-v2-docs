import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb, SEED } from '../helpers.mjs';

const queuePage = '#/cards-queue';
const cardsPath = '/api/queues/cards';
const countPath = '/api/queues/cards-count';
const noticesPath = '/api/queues/notices';
const electronics = SEED.halls.electronics;
const woodcraft = SEED.halls.woodcraft;
const denied = { error: 'Forbidden' };
const missing = { error: 'Not found' };

const soldering = { stationId: 3, station: 'Soldering', responsible: 'setup technician' };
const flashing = { stationId: 4, station: 'Flashing', responsible: 'setup technician' };
const boardRepair = { stationId: 8, station: 'Board repair', responsible: 'repair technician' };
const electronicsFields = { hallId: electronics, hall: 'Electronics' };

// These fixture values come from the card, station, board and responsible rows in 001_demo.sql.
function card(code, title, board, station, revision) {
  return { code, title, board, ...electronicsFields, ...station, revision };
}

const queues = {
  update: {
    count: 5,
    rows: [
      card('K-021', 'Fit the terminal', 'EL-02', soldering, 1),
      card('K-116', 'Flash the controller', 'EL-01', flashing, 1),
      card('K-137', 'Replace the radio module', 'EL-04', boardRepair, 1),
      card('K-138', 'Re-solder the antenna', 'EL-04', boardRepair, 1),
      card('K-139', 'Link test', 'EL-04', boardRepair, 1),
    ],
  },
  replace: { count: 1, rows: [card('K-015', 'Inspect the joints', 'EL-01', soldering, 2)] },
};

const emptyQueues = { update: { count: 0, rows: [] }, replace: { count: 0, rows: [] } };

// Counts are noncurrent, nonretired cards matching both the request's station and board.
function notice(id, station, board, boardName, reason, filedOn, openCards) {
  return { id, code: 'R-' + id, ...electronicsFields, ...station, board, boardName, reason, filedOn, openCards };
}

const notices = {
  requests: [
    notice(3, boardRepair, 'EL-04', 'Radio module',
      'New radio module RM-2: different antenna and test point.', '2026-12-13', 3),
    notice(2, soldering, 'EL-02', 'Power',
      'Different power terminal from the supplier, fixed from the top.', '2026-12-12', 1),
    notice(5, flashing, 'EL-01', 'Controller',
      'New controller revision: rev D, different programmer connector.', '2026-12-10', 1),
    notice(1, soldering, 'EL-01', 'Controller',
      'New controller revision: rev D, connector turned 90°.', '2026-12-10', 1),
  ],
};

const noticeNote = 'This list shows what is open right now, for whoever looks. It does not record who has read it.';
const forbiddenHeaders = [
  asRole('board-changer', { hall: electronics }),
  asRole('anyone', { hall: electronics }),
  {},
  asRole('hall-responsible'),
  asRole('station-responsible'),
];

test.describe.configure({ retries: 0 });
test.beforeEach(({ request }) => resetDb(request));

async function expectJson(response, status, expected) {
  expect(response.status(), response.url()).toBe(status);
  expect(await response.json()).toStrictEqual(expected);
}

test('[ORA-401-1] Read the two status queues with exact, ordered card records', async ({ request }) => {
  for (const role of ['halls-admin', 'santa']) {
    await expectJson(await request.get(cardsPath, { headers: asRole(role) }), 200, queues);
  }
});

test('[ORA-401-2] Display both queues and the notice panel at 375 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await gotoAs(page, 'halls-admin', queuePage);

  await expect(page.getByTestId('queue-title')).toHaveText('Cards waiting for action');
  await expect(page.getByTestId('queue-update').getByRole('heading', { level: 2 }))
    .toHaveText('1. Update the digital card: a STOP card hangs (5)');
  await expect(page.getByTestId('queue-replace').getByRole('heading', { level: 2 }))
    .toHaveText('2. Print the paper card and hang it in place of the STOP card (1)');

  for (const [kind, { count, rows }] of Object.entries(queues)) {
    const panel = page.getByTestId(`queue-${kind}`);
    const table = panel.getByTestId(`queue-${kind}-table`);
    await expect(panel.getByTestId(`queue-${kind}-count`)).toHaveText(String(count));
    await expect(table.getByRole('columnheader')).toHaveText(['Card', 'Board', 'Where', 'Responsible', 'Revision']);
    await expect(table.getByTestId(/^queue-card-K-/)).toHaveText(rows.map(row => `${row.code} · ${row.title}`));
    await expect(table.getByTestId(/^queue-row-/)).toHaveCount(count);

    for (const row of rows) {
      const entry = table.getByTestId(`queue-row-${row.code}`);
      const link = entry.getByRole('link');
      await expect(link).toHaveAttribute('data-testid', `queue-card-${row.code}`);
      await expect(link).toHaveAttribute('href', `#/cards/${row.code}`);
      await expect(entry.getByTestId(`queue-board-${row.code}`)).toHaveText(row.board);
      await expect(entry.getByTestId(`queue-where-${row.code}`)).toHaveText(`${row.hall} › ${row.station}`);
      await expect(entry.getByTestId(`queue-responsible-${row.code}`)).toHaveText(row.responsible);
      const revision = entry.getByTestId(`queue-revision-${row.code}`);
      await expect(revision).toHaveText(String(row.revision));
      await revision.scrollIntoViewIfNeeded();
      await expect(revision).toBeInViewport();
    }
  }

  await expect(page.getByTestId('notice-panel').getByTestId('notice-count')).toHaveText('4');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(0);
});

test('[ORA-401-3] Show not assigned for a queued card with a vacant role', async ({ page }) => {
  const vacant = structuredClone(queues);
  for (const row of [...vacant.update.rows, ...vacant.replace.rows]) {
    if (row.stationId === soldering.stationId) row.responsible = null;
  }
  await page.route('**/api/queues/cards', route => route.fulfill({ json: vacant }));
  await gotoAs(page, 'halls-admin', queuePage);

  await expect(page.getByTestId('queue-responsible-K-021')).toHaveText('not assigned');
  await expect(page.getByTestId('queue-responsible-K-015')).toHaveText('not assigned');
  await expect(page.getByTestId('queue-responsible-K-116')).toHaveText('setup technician');
});

test('[ORA-401-4] Show the two empty states when the actor has no queued cards', async ({ page, request }) => {
  await expectJson(await request.get(cardsPath, { headers: asRole('hall-responsible', { hall: woodcraft }) }),
    200, emptyQueues);
  await gotoAs(page, 'hall-responsible', queuePage, { hall: woodcraft });

  await expect(page.getByTestId('queue-update-count')).toHaveText('0');
  await expect(page.getByTestId('queue-replace-count')).toHaveText('0');
  await expect(page.getByTestId('queue-update-empty')).toHaveText('Every digital card matches its board.');
  await expect(page.getByTestId('queue-replace-empty')).toHaveText('No paper card is waiting to be replaced.');
  await expect(page.getByTestId('queue-update-table')).toHaveCount(0);
  await expect(page.getByTestId('queue-replace-table')).toHaveCount(0);
  await expect(page.getByTestId(/^queue-row-/)).toHaveCount(0);
});

test('[ORA-401-5] Keep queue rows in the actor hall regardless of the hall query', async ({ request }) => {
  for (const role of ['hall-responsible', 'station-responsible']) {
    await expectJson(await request.get(`${cardsPath}?hall=${electronics}`, {
      headers: asRole(role, { hall: woodcraft }),
    }), 200, emptyQueues);
    await expectJson(await request.get(`${cardsPath}?hall=${woodcraft}`, {
      headers: asRole(role, { hall: electronics }),
    }), 200, queues);
  }

  for (const role of ['santa', 'halls-admin']) {
    await expectJson(await request.get(`${cardsPath}?hall=${woodcraft}`, {
      headers: asRole(role, { hall: woodcraft }),
    }), 200, queues);
  }
});

test('[ORA-401-6] Deny queue rows and counts to forbidden actors', async ({ request }) => {
  for (const headers of forbiddenHeaders) {
    for (const path of [cardsPath, countPath]) {
      await expectJson(await request.get(`${path}?hall=${electronics}`, { headers }), 403, denied);
    }
  }
});

test('[ORA-401-7] Redirect forbidden roles away from the Cards page and hide its navigation', async ({ page }) => {
  const hasRequestsPage = existsSync(new URL('../../app/ui/requests-list.page.mjs', import.meta.url));
  for (const [role, landing] of [['board-changer', '#/requests'], ['anyone', '#/home']]) {
    await gotoAs(page, role, queuePage);
    if (role === 'anyone' || hasRequestsPage) {
      await expect(page).toHaveURL(url => url.hash === landing);
    }
    await expect(page.getByTestId('page-cards-queue')).toHaveCount(0);
    await expect(page.getByTestId('nav-cards-queue')).toHaveCount(0);
    await expect(page.getByTestId(/^queue-row-/)).toHaveCount(0);
    await expect(page.getByTestId('notice-panel')).toHaveCount(0);
  }
});

test('[ORA-401-8] Refuse queue writes and preserve the original rows and count', async ({ request }) => {
  const headers = asRole('santa');
  for (const path of [cardsPath, countPath]) {
    for (const method of ['POST', 'PUT', 'DELETE']) {
      const response = await request.fetch(path, {
        method, headers, data: { code: 'K-021', status: 'current', author: 'oracle-only' },
      });
      await expectJson(response, 404, missing);
    }
  }
  await expectJson(await request.get(cardsPath, { headers }), 200, queues);
  await expectJson(await request.get(countPath, { headers }), 200, { count: 6 });
  await expectJson(await request.get(noticesPath, { headers }), 200, notices);
});

test('[ORA-402-1] Count all six noncurrent cards and display the badge in navigation', async ({ page, request }) => {
  for (const role of ['santa', 'halls-admin']) {
    await expectJson(await request.get(countPath, { headers: asRole(role, { hall: woodcraft }) }),
      200, { count: 6 });
  }

  // The shell navigation is available on the platform landing route.
  await gotoAs(page, 'santa');
  const nav = page.getByTestId('nav-cards-queue');
  await expect(nav).toHaveText('Cards (6)');
  await nav.click();
  await expect(page).toHaveURL(/#\/cards-queue$/);
  await expect(page.getByTestId('nav-cards-queue')).toHaveText('Cards (6)');
});

test('[ORA-402-2] Scope the count to the hall and hide the badge exactly at zero', async ({ page, request }) => {
  for (const role of ['hall-responsible', 'station-responsible']) {
    await expectJson(await request.get(`${countPath}?hall=${electronics}`, {
      headers: asRole(role, { hall: woodcraft }),
    }), 200, { count: 0 });
    await expectJson(await request.get(`${countPath}?hall=${woodcraft}`, {
      headers: asRole(role, { hall: electronics }),
    }), 200, { count: 6 });
  }

  await gotoAs(page, 'hall-responsible', queuePage, { hall: electronics });
  await expect(page.getByTestId('nav-cards-queue')).toHaveText('Cards (6)');
  await gotoAs(page, 'hall-responsible', queuePage, { hall: woodcraft });
  await expect(page.getByTestId('nav-cards-queue')).toHaveText('Cards');
});

test('[ORA-403-1] Return exact open notice records newest first with date-only filing', async ({ request }) => {
  for (const role of ['santa', 'halls-admin']) {
    const headers = asRole(role, { hall: woodcraft });
    await expectJson(await request.get(`${noticesPath}?hall=${woodcraft}`, { headers }), 200, notices);
  }
});

test('[ORA-403-2] Show every notice field and the station cards link above the queues', async ({ page }) => {
  await gotoAs(page, 'station-responsible', queuePage, { hall: electronics });
  const panel = page.getByTestId('notice-panel');
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Requests waiting at stations 4');
  await expect(panel.getByTestId('notice-count')).toHaveText('4');
  await expect(panel.getByTestId(/^notice-code-/)).toHaveText(['R-3', 'R-2', 'R-5', 'R-1']);
  await expect(panel.getByTestId(/^notice-row-/)).toHaveCount(4);
  await expect(panel.getByTestId('notice-row-4')).toHaveCount(0);
  await expect(panel.getByTestId('notice-empty')).toHaveCount(0);
  await expect(panel.getByRole('link')).toHaveCount(4);
  await expect(page.getByTestId('queue-update-count')).toHaveText('5');

  const sections = page.getByTestId(/^(queue-title|notice-panel|queue-update|queue-replace)$/);
  await expect.poll(() => sections.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-testid'))))
    .toEqual(['queue-title', 'notice-panel', 'queue-update', 'queue-replace']);

  for (const item of notices.requests) {
    const row = panel.getByTestId(`notice-row-${item.id}`);
    const fields = {
      code: item.code,
      where: `${item.hall} › ${item.station}`,
      board: `${item.board} · ${item.boardName}`,
      reason: item.reason,
      filed: `Filed ${item.filedOn}`,
      cards: `${item.openCards} ${item.openCards === 1 ? 'card' : 'cards'} stopped`,
      responsible: `Responsible: ${item.responsible}`,
    };
    for (const [field, value] of Object.entries(fields)) {
      await expect(row.getByTestId(`notice-${field}-${item.id}`)).toHaveText(value);
    }
    const link = row.getByRole('link', { name: "Open the station's cards", exact: true });
    await expect(link).toHaveAttribute('data-testid', `notice-station-${item.id}`);
    await expect(link).toHaveAttribute('href', `#/stations/${item.stationId}/cards`);
  }
});

test('[ORA-403-3] Keep notices in the actor hall and show the zero-notice panel', async ({ page, request }) => {
  for (const role of ['hall-responsible', 'station-responsible']) {
    await expectJson(await request.get(`${noticesPath}?hall=${electronics}`, {
      headers: asRole(role, { hall: woodcraft }),
    }), 200, { requests: [] });
    await expectJson(await request.get(`${noticesPath}?hall=${woodcraft}`, {
      headers: asRole(role, { hall: electronics }),
    }), 200, notices);
  }
  await gotoAs(page, 'hall-responsible', queuePage, { hall: woodcraft });

  const panel = page.getByTestId('notice-panel');
  await expect(panel.getByTestId('notice-count')).toHaveText('0');
  await expect(panel.getByTestId('notice-empty')).toHaveText('No request is waiting at a station.');
  await expect(panel.getByTestId(/^notice-row-/)).toHaveCount(0);
});

test('[ORA-403-4] Show a notice even when the station has no responsible role', async ({ page }) => {
  const vacant = structuredClone(notices);
  vacant.requests.find(item => item.id === 3).responsible = null;
  await page.route('**/api/queues/notices', route => route.fulfill({ json: vacant }));
  await gotoAs(page, 'station-responsible', queuePage, { hall: electronics });

  await expect(page.getByTestId('notice-count')).toHaveText('4');
  await expect(page.getByTestId('notice-responsible-3')).toHaveText('Responsible: not assigned');
  await expect(page.getByTestId('notice-station-3')).toHaveAttribute('href', '#/stations/8/cards');
});

test('[ORA-403-5] Repeat reads across actors and clock changes without reader state', async ({ request }) => {
  const admin = asRole('halls-admin');
  const scoped = asRole('hall-responsible', { hall: electronics });
  await freezeClock(request, '2026-12-15T10:00:00Z');
  await expectJson(await request.get(noticesPath, { headers: admin }), 200, notices);
  await expectJson(await request.get(noticesPath, { headers: scoped }), 200, notices);
  await freezeClock(request, '2026-12-16T10:00:00Z');
  await expectJson(await request.get(noticesPath, { headers: admin }), 200, notices);
  await expectJson(await request.get(noticesPath, { headers: scoped }), 200, notices);
});

test('[ORA-403-6] Reload notices without read controls, unread copy or browser persistence', async ({ page }) => {
  await gotoAs(page, 'halls-admin');
  const storage = () => page.evaluate(() => ({
    local: Object.entries(localStorage),
    session: Object.entries(sessionStorage),
  }));
  const before = await storage();
  const cookiesBefore = await page.context().cookies();
  await page.getByTestId('nav-cards-queue').click();

  const panel = page.getByTestId('notice-panel');
  const expectedCodes = notices.requests.map(item => item.code);
  await expect(panel.getByTestId(/^notice-code-/)).toHaveText(expectedCodes);
  await expect(panel.getByTestId('notice-note')).toHaveText(noticeNote);
  await expect(panel.locator('button, input, select, textarea, [role="button"], [role="checkbox"]')).toHaveCount(0);
  const interfaceText = await panel.evaluate(node => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[data-testid^="notice-reason-"]').forEach(reason => reason.remove());
    return copy.textContent;
  });
  expect(interfaceText).not.toMatch(/since you last|\b(?:new|unread|unseen|dismiss)\b|mark (?:as )?read/i);
  const firstRender = await panel.innerText();
  expect(await storage()).toEqual(before);
  expect(await page.context().cookies()).toEqual(cookiesBefore);

  await page.reload();
  await expect(panel.getByTestId(/^notice-code-/)).toHaveText(expectedCodes);
  expect(await panel.innerText()).toBe(firstRender);
  expect(await storage()).toEqual(before);
  expect(await page.context().cookies()).toEqual(cookiesBefore);
});

test('[ORA-403-7] Reject unauthorized notice readers and malformed actor headers', async ({ request }) => {
  for (const headers of forbiddenHeaders) {
    await expectJson(await request.get(`${noticesPath}?hall=${electronics}`, { headers }), 403, denied);
  }
  for (const headers of [asRole('quality'), asRole('hall-responsible', { hall: 'not-an-id' })]) {
    for (const path of [cardsPath, countPath, noticesPath]) {
      const response = await request.get(path, { headers });
      expect(response.status()).toBe(400);
      expect(await response.json()).toEqual({ error: expect.any(String) });
    }
  }
});

test('[ORA-403-8] Refuse notice writes and leave every notice visible to the next reader', async ({ request }) => {
  const headers = asRole('santa');
  for (const method of ['POST', 'PUT', 'DELETE']) {
    const response = await request.fetch(noticesPath, {
      method,
      headers,
      data: { id: 3, read: true, dismissed: true, reader: 'oracle-only', shift: 'oracle-only' },
    });
    await expectJson(response, 404, missing);
  }
  await expectJson(await request.get(noticesPath, { headers }), 200, notices);
  await expectJson(await request.get(noticesPath, { headers: asRole('hall-responsible', { hall: electronics }) }),
    200, notices);
});
