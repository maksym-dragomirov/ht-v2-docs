import { expect, test } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb, ROLES } from '../helpers.mjs';

test.describe.configure({ mode: 'default', retries: 0 });

const base = '/api/report';
const endpoints = [base + '/privacy', base + '/halls', base + '/halls/1/cards', base + '/halls/1/guide'];
const forbiddenRoles = ROLES.filter(role => role !== 'santa');
const scopedRoles = ['hall-responsible', 'station-responsible'];

const halls = [
  { id: 1, name: 'Electronics' },
  { id: 2, name: 'Woodcraft' },
  { id: 3, name: 'Textiles' },
  { id: 4, name: 'Books & Games' },
  { id: 5, name: 'Assembly & Wrapping' },
  { id: 6, name: 'Repair & Refurbish' },
];
const months = ['2026-10', '2026-11', '2026-12'];
const limit = 'Only questions put to the responsible are counted, not those put to a veteran directly. Fewer new questions is not yet success: newcomers may simply not dare to ask.';
const suppressionNote = '* Fewer than 5 events: hidden so that no count points to a few people. The Elf Works Council has not set a minimum group size yet; 5 applies until it does.';
const hidden = { suppressed: true, count: null };
const shown = count => ({ suppressed: false, count });
const noClosedRequests = { average: null, requests: 0, text: '—' };
const closedWoodcraftRequest = { average: 2.1, requests: 1, text: '2.1 (1 request)' };
const defaultRule = { min_group_size: 5, min_group_size_source: 'default' };

const cardsPath = id => base + '/halls/' + id + '/cards';
const guidePath = id => base + '/halls/' + id + '/guide';
const reportHash = id => '#/report/' + id;
const get = (request, path) => request.get(path, { headers: asRole('santa') });

function expectedCards(hall, withRole, stationCount, days, noteCells) {
  return {
    hall,
    ...defaultRule,
    stations_with_role: withRole,
    stations_in_hall: stationCount,
    open_requests_without_role: 0,
    days,
    notes: months.map((month, i) => ({ month, cell: noteCells[i] })),
  };
}

function expectedGuide(hall, asks, sheets, open) {
  return {
    hall,
    ...defaultRule,
    months: months.map((month, i) => ({ month, new: asks[i][0], already_there: asks[i][1] })),
    sheets_in_binders: sheets,
    open_questions: open,
    limit,
  };
}

const electronicsCards = expectedCards(halls[0], 9, 9, noClosedRequests, [shown(0), hidden, hidden]);
const woodcraftCards = expectedCards(halls[1], 2, 3, closedWoodcraftRequest, [hidden, hidden, shown(0)]);
const electronicsGuide = expectedGuide(halls[0], [
  [shown(14), shown(5)],
  [shown(7), shown(16)],
  [hidden, shown(9)],
], 17, 4);
const textilesGuide = expectedGuide(halls[2], months.map(() => [shown(0), shown(0)]), 0, 0);
const privacyExamples = [
  { actual: 0, cell: shown(0) },
  { actual: 1, cell: hidden },
  { actual: 4, cell: hidden },
  { actual: 5, cell: shown(5) },
];

async function expectJson(response, status, body) {
  expect(response.status(), response.url()).toBe(status);
  expect(await response.json(), response.url()).toStrictEqual(body);
}

async function expectEventCell(locator, cell) {
  await expect(locator).toHaveText(cell.suppressed ? '*' : String(cell.count));
  await expect(locator).toHaveAttribute('data-suppressed', String(cell.suppressed));
  if (cell.suppressed) {
    await expect(locator).toHaveAttribute('aria-label', 'Hidden: fewer than the minimum group size');
  }
}

async function expectSelector(selector, value) {
  await expect(selector).toBeVisible();
  await expect(selector).toHaveAccessibleName('Hall');
  await expect(selector).toHaveValue(value);
  const options = selector.getByRole('option');
  await expect(options).toHaveText(['Choose a hall', ...halls.map(hall => hall.name)]);
  for (const [index, optionValue] of ['', ...halls.map(hall => String(hall.id))].entries()) {
    await expect(options.nth(index)).toHaveAttribute('value', optionValue);
  }
}

async function expectHall(page, hall) {
  const title = page.getByTestId('report-hall-name');
  await expect(title).toHaveCount(1);
  await expect(title).toHaveText(hall.name);
  await expect(page.getByTestId('report-hall-select')).toHaveValue(String(hall.id));
}

async function expectTabs(page, hallId, active) {
  const tabs = page.getByTestId('report-tabs');
  const cards = tabs.getByTestId('link-report-cards');
  const guide = tabs.getByTestId('link-report-guide');
  await expect(cards).toHaveText('Cards and notes');
  await expect(cards).toHaveAttribute('href', reportHash(hallId));
  await expect(guide).toHaveText('Guide questions');
  await expect(guide).toHaveAttribute('href', reportHash(hallId) + '/guide');
  await expect(active === 'cards' ? cards : guide).toHaveAttribute('aria-current', 'page');
  await expect(active === 'cards' ? guide : cards).not.toHaveAttribute('aria-current', 'page');
}

async function expectHallPrivacyNotice(page) {
  const notice = page.getByTestId('report-privacy-note');
  await expect(notice).toContainText('Hall and month only');
  await expect(notice).toContainText('No figure per position, shift or elf. Who confirmed a card or left a note is not stored.');
  const link = page.getByTestId('link-report-privacy');
  await expect(link).toHaveText('How small counts are hidden');
  await expect(link).toHaveAttribute('href', '#/report/privacy');
}

async function expectNoReportLeaks(report) {
  await expect(report).toBeVisible();
  await expect(report).not.toContainText(/\b(?:total|overall|rank(?:ing)?|sum)\b|\b(?:K|R|ELF)-\d+\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{2}:\d{2}\b/i);
  await expect(report).not.toContainText(/\b(?:lathe|soldering|flashing|board intake|cutting|sanding|programmer|grey drawer|old blade|reject tray|wrong sponge)\b/i);
}

async function expectFitsViewport(page) {
  await expect.poll(() => page.evaluate(() => ({
    width: window.innerWidth,
    fits: document.documentElement.scrollWidth <= window.innerWidth,
  }))).toEqual({ width: 375, fits: true });
}

function trackReportRequests(page) {
  const paths = [];
  page.on('request', req => {
    const { pathname } = new URL(req.url());
    if (pathname.startsWith(base + '/')) paths.push(pathname);
  });
  return paths;
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[ORA-701-1] Woodcraft closed request produces the one-decimal average', async ({ request, page }) => {
  await expectJson(await get(request, cardsPath(2)), 200, woodcraftCards);
  await gotoAs(page, 'santa', reportHash(2));
  await expectHall(page, halls[1]);
  await expect(page.getByText('Days from request to paper replaced, average', { exact: true })).toBeVisible();
  await expect(page.getByTestId('stat-days')).toHaveText('2.1 (1 request)');
  await expect(page.getByTestId('report-days-note')).toHaveText('No target is set for this figure yet. Only closed requests count.');
});

test('[ORA-701-2] Open Electronics requests leave the days cell empty', async ({ request, page }) => {
  await expectJson(await get(request, cardsPath(1)), 200, electronicsCards);
  await gotoAs(page, 'santa', reportHash(1));
  await expectHall(page, halls[0]);
  await expect(page.getByTestId('stat-days')).toHaveText('—');
  await expect(page.getByTestId('stat-open-requests-no-role')).toHaveText('0');
});

test('[ORA-701-3] Station coverage distinguishes mixed and complete role assignment', async ({ request, page }) => {
  const counts = [[9, 9], [2, 3], [2, 3], [3, 3], [2, 3], [3, 3]];
  for (const [i, hall] of halls.entries()) {
    const [withRole, stationCount] = counts[i];
    const expected = hall.id === 1 ? electronicsCards : hall.id === 2 ? woodcraftCards :
      expectedCards(hall, withRole, stationCount, noClosedRequests, months.map(() => shown(0)));
    await expectJson(await get(request, cardsPath(hall.id)), 200, expected);
  }

  await gotoAs(page, 'santa', reportHash(2));
  await expect(page.getByText('Stations with a role', { exact: true })).toBeVisible();
  await expect(page.getByText('Open requests with no role', { exact: true })).toBeVisible();
  await expect(page.getByTestId('stat-stations-with-role')).toHaveText('2 of 3');
  await expect(page.getByTestId('stat-open-requests-no-role')).toHaveText('0');
  await page.getByTestId('report-hall-select').selectOption('1');
  await expectHall(page, halls[0]);
  await expect(page.getByTestId('stat-stations-with-role')).toHaveText('9 of 9');
});

test('[ORA-701-4] Handled and unhandled notes count toward the monthly cells', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await gotoAs(page, 'santa', reportHash(2));
  await expectHall(page, halls[1]);
  await expect(page.getByTestId('report-notes-title')).toHaveText('Near-miss notes per month (all notes, dealt with or not)');
  const table = page.getByTestId('report-notes-table');
  await expect(table.getByRole('columnheader')).toHaveText(['Month', 'Notes']);
  const rows = table.getByTestId(/^report-notes-row-/);
  await expect(rows).toHaveCount(months.length);
  for (const [index, { month, cell }] of woodcraftCards.notes.entries()) {
    const row = rows.nth(index);
    await expect(row).toHaveAttribute('data-testid', 'report-notes-row-' + month);
    await expect(row.getByText(month, { exact: true })).toBeVisible();
    await expectEventCell(row.getByTestId('notes-count-' + month), cell);
  }
  await expect(page.getByTestId('report-suppression-note')).toHaveText(suppressionNote);
  await expectNoReportLeaks(page.getByTestId('page-report'));
  await expectFitsViewport(page);
});

test('[ORA-701-5] Cards and guide add the frozen current month to the sorted seeded months', async ({ request }) => {
  await freezeClock(request, '2026-09-15T10:00:00Z');
  const september = '2026-09';
  await expectJson(await get(request, cardsPath(2)), 200, {
    ...woodcraftCards,
    notes: [{ month: september, cell: shown(0) }, ...woodcraftCards.notes],
  });
  await expectJson(await get(request, guidePath(1)), 200, {
    ...electronicsGuide,
    months: [{ month: september, new: shown(0), already_there: shown(0) }, ...electronicsGuide.months],
  });
});

test('[ORA-702-1] Guide API shows monthly asks and current hall stock counts', async ({ request }) => {
  await expectJson(await get(request, guidePath(1)), 200, electronicsGuide);
  for (const hall of halls.slice(1)) {
    await expectJson(await get(request, guidePath(hall.id)), 200, { ...textilesGuide, hall });
  }
});

test('[ORA-702-2] Guide shows the limit and preserves its tab when switching halls', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await gotoAs(page, 'santa', reportHash(1) + '/guide');
  await expectHall(page, halls[0]);
  await expectHallPrivacyNotice(page);
  await expectSelector(page.getByTestId('report-hall-select'), '1');
  await expectTabs(page, 1, 'guide');
  await expect(page.getByTestId('guide-title')).toHaveText("Newcomers' questions to the hall's responsible");
  await expect(page.getByTestId('guide-explain')).toHaveText('"New": the question was not in the binder and was written down. "Already there": the answer was in the binder and the responsible showed the sheet. Hall and month only.');
  const table = page.getByTestId('guide-table');
  await expect(table.getByRole('columnheader')).toHaveText(['Month', 'New', 'Already there']);
  for (const row of electronicsGuide.months) {
    const monthRow = table.getByTestId('guide-row-' + row.month);
    await expect(monthRow.getByText(row.month, { exact: true })).toBeVisible();
    await expectEventCell(monthRow.getByTestId('guide-new-count-' + row.month), row.new);
    await expectEventCell(monthRow.getByTestId('guide-already-count-' + row.month), row.already_there);
  }
  await expect(table.getByTestId(/^guide-row-/)).toHaveCount(months.length);
  await expect(page.getByText('Sheets in binders', { exact: true })).toBeVisible();
  await expect(page.getByText('Open questions', { exact: true })).toBeVisible();
  await expect(page.getByTestId('guide-sheets-count')).toHaveText('17');
  await expect(page.getByTestId('guide-open-count')).toHaveText('4');
  await expect(page.getByTestId('guide-limit')).toHaveText('Limit. ' + limit);
  await expect(page.getByTestId('report-suppression-note')).toHaveText(suppressionNote);
  await expectNoReportLeaks(page.getByTestId('page-report-guide'));
  await expectFitsViewport(page);

  await page.getByTestId('report-hall-select').selectOption('3');
  await expect(page).toHaveURL(/#\/report\/3\/guide$/);
  await expectHall(page, halls[2]);
  await expectTabs(page, 3, 'guide');
  for (const month of months) {
    await expectEventCell(table.getByTestId('guide-new-count-' + month), shown(0));
    await expectEventCell(table.getByTestId('guide-already-count-' + month), shown(0));
  }
  await expect(page.getByTestId('guide-sheets-count')).toHaveText('0');
  await expect(page.getByTestId('guide-open-count')).toHaveText('0');
  await page.getByTestId('link-report-cards').click();
  await expect(page).toHaveURL(/#\/report\/3$/);
  await expect(page.getByTestId('stat-stations-with-role')).toHaveText('2 of 3');
  await expect(page.getByTestId('guide-table')).toHaveCount(0);
});

test('[ORA-703-1] Default privacy policy exposes only the documented teaching examples', async ({ request }) => {
  const expected = { min_group_size: 5, source: 'default', mark: '*', examples: privacyExamples };
  for (let read = 0; read < 2; read += 1) {
    await expectJson(await get(request, base + '/privacy'), 200, expected);
  }
});

test('[ORA-703-2] Privacy explainer shows the zero and threshold boundaries', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await gotoAs(page, 'santa', '#/report/privacy');
  const report = page.getByTestId('page-report-privacy');
  await expect(report.getByRole('heading', { name: 'How small counts are hidden', exact: true })).toBeVisible();
  await expect(report.getByTestId('privacy-k')).toHaveText('Minimum group size: 5');
  await expect(report.getByTestId('privacy-source')).toHaveText('Not set by the Elf Works Council yet: 5 applies until it is set.');
  await expect(report.getByTestId('privacy-rule')).toHaveText('A count of events for a hall and month (near-miss notes, new questions, questions already in the binder) that is more than 0 and below the minimum group size is hidden and shown as *. A count of 0 is shown as 0.');
  await expect(report.getByTestId('privacy-no-totals')).toHaveText('No totals are shown, so a hidden count cannot be worked out by subtraction.');
  await expect(report.getByTestId('privacy-not-hidden')).toHaveText('Counts of stations, requests, sheets and open questions describe equipment and paper, not people, and are shown as they are.');
  const examples = report.getByTestId('privacy-examples');
  await expect(examples.getByRole('listitem')).toHaveText(['0 → 0', '1 → *', '4 → *', '5 → 5']);
  for (const { actual, cell } of privacyExamples) {
    const example = examples.getByTestId('privacy-example-' + actual);
    await expect(example).toHaveText(String(actual) + ' → ' + (cell.suppressed ? '*' : cell.count));
    await expect(example).toHaveAttribute('data-suppressed', String(cell.suppressed));
  }
  const back = report.getByTestId('link-report-back');
  await expect(back).toHaveText('Back to the report');
  await expect(back).toHaveAttribute('href', '#/report');
  await expectFitsViewport(page);
  await back.click();
  await expect(page.getByTestId('report-choose-hall')).toBeVisible();
});

test('[ORA-703-3] Report responses expose neither hidden counts nor subtractable totals', async ({ request }) => {
  for (const hall of halls) {
    for (const path of [cardsPath(hall.id), guidePath(hall.id)]) {
      const response = await get(request, path);
      expect(response.status(), path).toBe(200);
      const body = await response.text();
      expect(body, path).not.toMatch(/"[^"]*(?:total|sum|overall|rank|share|difference)[^"]*"\s*:/i);
      expect(body, path).not.toMatch(/\b(?:K|R|ELF)-\d+\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{2}:\d{2}\b/);
      const report = JSON.parse(body);
      const cells = report.notes?.map(row => row.cell) ??
        report.months.flatMap(row => [row.new, row.already_there]);
      expect(cells, path).toHaveLength(path.endsWith('/cards') ? 3 : 6);
      for (const cell of cells) {
        if (cell.suppressed) {
          expect(cell, path).toStrictEqual(hidden);
        } else {
          expect(cell, path).toStrictEqual(shown(cell.count));
          expect(Number.isInteger(cell.count) && (cell.count === 0 || cell.count >= 5), path).toBe(true);
        }
      }
    }
  }
});

test('[ORA-704-1] Selector API lists six halls by ID with only IDs and names', async ({ request }) => {
  await expectJson(await get(request, base + '/halls'), 200, { halls });
});

test('[ORA-704-2] Selector starts empty and replaces the previous hall when changed', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const requested = trackReportRequests(page);
  await gotoAs(page, 'santa', '#/report');
  await expect(page.getByTestId('report-title')).toHaveText('Report by hall');
  await expect(page.getByTestId('nav-report')).toHaveText('Report');
  await expect(page.getByTestId('report-choose-hall')).toHaveText('Choose a hall to see its report. The report shows one hall at a time.');
  await expectHallPrivacyNotice(page);
  const selector = page.getByTestId('report-hall-select');
  await expectSelector(selector, '');
  for (const id of ['report-hall-name', 'stat-days', 'stat-stations-with-role', 'stat-open-requests-no-role', 'report-notes-table', 'guide-table', 'report-tabs']) {
    await expect(page.getByTestId(id)).toHaveCount(0);
  }
  expect(requested.filter(path => path !== base + '/halls')).toEqual([]);
  await expectFitsViewport(page);

  await selector.selectOption('2');
  await expect(page).toHaveURL(/#\/report\/2$/);
  await expectHall(page, halls[1]);
  await expectTabs(page, 2, 'cards');
  await expect(page.getByTestId('stat-days')).toHaveText('2.1 (1 request)');

  await selector.selectOption('1');
  await expect(page).toHaveURL(/#\/report\/1$/);
  await expectHall(page, halls[0]);
  await expectTabs(page, 1, 'cards');
  await expect(page.getByTestId('stat-days')).toHaveCount(1);
  await expect(page.getByTestId('stat-days')).toHaveText('—');
  await expect(page.getByTestId('report-notes-table')).toHaveCount(1);
  await expect(page.getByTestId('guide-table')).toHaveCount(0);

  await selector.selectOption('');
  await expect(page).toHaveURL(/#\/report$/);
  await expect(page.getByTestId('report-choose-hall')).toBeVisible();
  await expect(page.getByTestId('report-hall-name')).toHaveCount(0);
  await expect(page.getByTestId('stat-days')).toHaveCount(0);
});

test('[ORA-704-3] Query parameters cannot change the path hall or expose more detail', async ({ request }) => {
  const queries = ['?hall=2', '?halls=1,2', '?hall=&halls=all', '?station=3&groupBy=shift&author=oracle-marker&time=08%3A30'];
  for (const query of queries) {
    await expectJson(await get(request, cardsPath(1) + query), 200, electronicsCards);
    await expectJson(await get(request, guidePath(1) + query), 200, electronicsGuide);
  }
  await expectJson(await get(request, base + '/halls?halls=1,2'), 200, { halls });
});

test('[ORA-704-4] Invalid hall IDs and aggregate routes cannot return figures', async ({ request, page }) => {
  for (const id of ['0', '99', 'x', '1.5', '-1', '01']) {
    await expectJson(await get(request, cardsPath(id)), 404, { error: 'Hall not found' });
    await expectJson(await get(request, guidePath(id)), 404, { error: 'Hall not found' });
  }
  for (const path of [base, base + '?hall=1', base + '/halls/all', base + '/cards', base + '/guide']) {
    await expectJson(await get(request, path), 404, { error: 'Not found' });
  }
  // The flow and the case disagree on the error text for the special "all" ID.
  const allCards = await get(request, cardsPath('all'));
  expect(allCards.status()).toBe(404);
  expect(await allCards.json()).toStrictEqual({ error: expect.stringMatching(/^(Hall not found|Not found)$/) });
  await expectJson(await get(request, guidePath('all')), 404, { error: 'Hall not found' });

  for (const hash of [reportHash(99), reportHash(99) + '/guide']) {
    await gotoAs(page, 'santa', hash);
    await expect(page.getByTestId('report-error')).toHaveText('Hall not found');
    await expect(page.getByTestId('report-hall-select')).toBeVisible();
    for (const id of ['report-hall-name', 'stat-days', 'report-notes-table', 'guide-table']) {
      await expect(page.getByTestId(id)).toHaveCount(0);
    }
  }
});

test('[ORA-704-5] Report routes refuse missing and non-Santa roles', async ({ request }) => {
  for (const role of [...forbiddenRoles, undefined]) {
    const headers = role ? asRole(role, scopedRoles.includes(role) ? { hall: 1 } : {}) : {};
    for (const endpoint of endpoints) {
      const response = await request.get(endpoint, { headers });
      await expectJson(response, 403, { error: 'Forbidden' });
    }
  }
});

test('[ORA-704-6] Report writes are refused and leave observable report state unchanged', async ({ request }) => {
  const before = [];
  for (const path of endpoints) {
    const response = await get(request, path);
    expect(response.status(), path).toBe(200);
    before.push(await response.json());
  }
  const data = {
    min_group_size: 1,
    name: 'Oracle marker',
    author: 'oracle-marker',
    shift: 'late',
    time: '21:00:00',
    month: '2026-09',
    new: 99,
  };
  for (const path of endpoints) {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const response = await request.fetch(path, { method, headers: asRole('santa'), data });
      await expectJson(response, 404, { error: 'Not found' });
    }
  }
  for (const [index, path] of endpoints.entries()) {
    await expectJson(await get(request, path), 200, before[index]);
  }
});

for (const [index, role] of forbiddenRoles.entries()) {
  test('[ORA-704-' + (7 + index) + '] ' + role + ' cannot render reports or fetch report data', async ({ page }) => {
    const roleOptions = scopedRoles.includes(role) ? { hall: 1 } : {};
    const requested = trackReportRequests(page);
    for (const hash of ['#/report', reportHash(1), reportHash(1) + '/guide', '#/report/privacy']) {
      await gotoAs(page, role, hash, roleOptions);
      for (const id of ['nav-report', 'page-report', 'page-report-guide', 'page-report-privacy', 'report-hall-select']) {
        await expect(page.getByTestId(id)).toHaveCount(0);
      }
    }
    expect(requested).toEqual([]);
  });
}
