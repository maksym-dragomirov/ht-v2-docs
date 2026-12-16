import { expect, test } from '@playwright/test';
import { auditRoutes, PUBLIC_ROUTES } from '../app/permissions.mjs';
import { inspectBrowserPrivacy, inspectServedPrivacy } from './access-privacy-support.mjs';
import { asRole, freezeClock, gotoAs, resetDb, SEED } from './helpers.mjs';

const codes = ['K-108', 'K-109', 'K-110', 'K-111'];
const { electronics, woodcraft } = SEED.halls;
const fitting = SEED.stations.componentFitting;
const reportPath = `/api/report/halls/${electronics}/cards`;
const month = '2026-12';
const noteText = 'The tray was moved. The card still shows the old place.';
const reason = 'New sensor revision: connector turned 90°.';
const privateField = /author|name|shift|time|user|who/i;
const privateControl = /author|asker|name|shift|time|user|who/i;
const crossHall = [`/stations/${fitting}`, `/stations/${fitting}/cards`, `/stations/${fitting}/notes`,
  `/stations/${fitting}/guide`, '/cards/K-108', '/cards/K-108/history'];
const missing = ['/halls/999', '/stations/999', '/cards/K-999', '/stations/999/guide', '/nowhere'];

test.beforeEach(({ request }) => resetDb(request));

async function denied(response) {
  expect(response.status(), response.url()).toBe(403);
  expect(await response.text()).toBe('{"error":"Forbidden"}');
}

async function json(response) {
  expect(response.ok(), response.url()).toBe(true);
  return response.json();
}

async function noPrivateControls(form) {
  await expect(form).toBeVisible();
  await expect(form.getByLabel(privateControl)).toHaveCount(0);
  const fields = await form.locator('input, select, textarea').evaluateAll(elements => elements.flatMap(element =>
    ['id', 'name', 'data-testid'].map(attr => element.getAttribute(attr) ?? '')
  ));
  expect(fields.filter(field => privateControl.test(field))).toEqual([]);
}

test('[J-1] a board change reaches paper, an anonymous note, the guide and the report', async ({ page, context, request, baseURL }) => {
  test.setTimeout(120_000);
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const urls = [];
  page.on('request', r => urls.push(r.url()));
  const get = id => page.getByTestId(id);
  const admin = asRole('halls-admin');
  const santa = asRole('santa');
  const reporter = async () => json(await request.get(reportPath, { headers: santa }));
  const bell = color => get(`hall-tile-${electronics}`).getByTestId(`bell-${color}`);
  const nav = get('nav-cards-queue');
  const openQueue = () => gotoAs(page, 'halls-admin', '#/cards-queue');
  const openCard = code => gotoAs(page, 'halls-admin', `#/cards/${code}`);
  const openReport = async () => {
    await gotoAs(page, 'santa', '#/report');
    await expect(get('nav-report')).toBeVisible();
    await expect(get('page-report')).toBeVisible();
    await get('report-hall-select').selectOption({ label: 'Electronics' });
    await expect(get('report-hall-name')).toHaveText('Electronics');
  };
  const title = (language, code) => `Sensor ${code}, revision 2 (${language})`;
  let baseline, requestId, requestCode;

  async function updateCard(code, checkInvalid = false) {
    await expect(page).toHaveURL(new URL(`#/cards/${code}`, baseURL).href);
    await expect(get('card-pane').getByTestId('status-needs-update')).toBeVisible();
    await expect(get('print-card')).toBeDisabled();
    await expect(get('print-blocked-reason')).toHaveText('Printing is not available: first update the card for the new board.');
    await get('edit-card').click();
    const card = await json(await request.get(`/api/cards/${code}`, { headers: admin }));
    const count = card.text.steps.length;
    expect(count).toBeGreaterThan(0);
    const translatedSteps = lang => Array.from({ length: count }, (_, i) => `Sensor ${code}: ${lang} step ${i + 1}.`);
    for (const { code: lang } of card.languages) {
      await get(`field-title-${lang}`).fill(title(lang, code));
      await get(`field-steps-${lang}`).fill(translatedSteps(lang).join('\n'));
    }
    if (checkInvalid) {
      const en = get('field-steps-en');
      const steps = await en.inputValue();
      await en.fill(steps + '\nExtra step.');
      await get('save-card').click();
      await expect(get('form-error-steps')).toHaveText(`Every language must have as many steps as the English (${count + 1}).`);
      await en.fill(steps);
    }
    await get('save-card').click();
    await expect(get('card-pane').getByTestId('status-needs-replacement')).toBeVisible();
    await expect(get('card-title')).toHaveText(title('en', code));
    await expect(get('link-card-history')).toHaveAttribute('href', `#/cards/${code}/history`);
    await get('link-card-history').click();
    await expect(page).toHaveURL(new URL(`#/cards/${code}/history`, baseURL).href);
    const revision = get('history-table').getByRole('row').filter({ hasText: 'New revision, paper waiting to be replaced' });
    await expect(revision.getByRole('link', { name: '2', exact: true })).toHaveAttribute('href', `#/cards/${code}/revisions/2`);
    await expect(revision.getByText(requestCode, { exact: true })).toBeVisible();
    await revision.getByRole('link', { name: '2', exact: true }).click();
    for (const { code: lang } of card.languages) {
      await expect(get(`revision-title-${lang}`)).toHaveText(title(lang, code));
      const steps = get(`revision-steps-${lang}`).getByRole('listitem');
      await expect(steps).toHaveText(translatedSteps(lang));
    }
    await openQueue();
    await expect(get('queue-replace').getByTestId(`queue-card-${code}`)).toBeVisible();
  }

  async function confirmCard(code, remaining) {
    await get('queue-replace').getByTestId(`queue-card-${code}`).click();
    await get('field-stop-card-down').check();
    await get('confirm-replacement').click();
    await expect(get('card-pane').getByTestId('status-current')).toBeVisible();
    await expect(nav).toHaveText(`Cards (${baseline.queue + remaining})`);
    await openQueue();
    await expect(get('queue-update')).toBeVisible();
    await expect(get(`queue-card-${code}`)).toHaveCount(0);
  }

  await test.step('Step 0: capture baseline counts and report', async () => {
    const initialReport = await reporter();
    // Raise the synthetic baseline above E7's suppression threshold through the normal note API.
    for (let i = 0; i < initialReport.min_group_size; i++) {
      const response = await request.post(`/api/cards/${SEED.cards.solderConnector}/notes`, {
        headers: admin, data: { text: 'Synthetic fixture: the tray label needs checking.' }
      });
      expect(response.status()).toBe(201);
    }
    await openQueue();
    await expect(nav).toHaveText(/^Cards \(\d+\)$/);
    const queue = Number((await nav.innerText()).match(/\d+/)[0]);
    await gotoAs(page, 'halls-admin', '#/halls');
    await expect(bell('red')).toBeVisible();
    await expect(bell('yellow')).toBeVisible();
    const red = Number((await bell('red').getAttribute('aria-label')).split(': ').at(-1));
    const yellow = Number((await bell('yellow').getAttribute('aria-label')).split(': ').at(-1));
    // The report requires PERM-04. Use Santa for both report reads.
    await openReport();
    await expect(get(`notes-count-${month}`)).toHaveText(/^\d+$/);
    const report = await reporter();
    const notes = Number(await get(`notes-count-${month}`).innerText());
    await expect(get('stat-days')).toHaveText(report.days.text);
    baseline = { queue, red, yellow, notes, days: report.days };
    const station = await json(await request.get(`/api/stations/${fitting}/notes`, { headers: admin }));
    baseline.openNotes = station.openCount;
  });

  await test.step('[J-1.1] file a request as board changer', async () => {
    await gotoAs(page, 'board-changer', '#/requests');
    await expect(get('page-requests')).toBeVisible();
    await expect(get('nav-requests')).toBeVisible();
    for (const id of ['nav-halls', 'nav-cards-queue', 'nav-report']) await expect(get(id)).toHaveCount(0);
    await get('link-file-request').click();
    await noPrivateControls(get('request-form'));
    await get('field-hall').selectOption({ label: 'Electronics' });
    await get('field-station').selectOption({ label: 'Component fitting' });
    await get('field-board').selectOption('5');
    await get('field-reason').fill(reason);
    await get('field-stop').check();
    await get('file-request').click();
    const row = page.getByTestId(/^request-row-\d+$/).filter({ hasText: reason });
    await expect(row).toContainText('Electronics › Component fitting');
    await expect(row).toContainText('EL-05');
    requestId = Number((await row.getAttribute('data-testid')).split('-').at(-1));
    requestCode = await row.getByTestId(`request-link-${requestId}`).innerText();
    expect(requestCode).toBe('R-6');
    for (const code of codes) await expect(row.getByTestId(`request-card-${requestId}-${code}`)).toHaveText(code);
    await expect(row.locator('a[href^="#/cards/"]')).toHaveCount(0);
  });

  await test.step('[J-1.2] all four cards and the hall show the change', async () => {
    await openQueue();
    await expect(nav).toHaveText(`Cards (${baseline.queue + 4})`);
    for (const code of codes) {
      const row = get('queue-update').getByTestId(`queue-row-${code}`);
      await expect(row.getByTestId(`queue-card-${code}`)).toBeVisible();
      await expect(row.getByTestId('status-needs-update')).toBeVisible();
    }
    await gotoAs(page, 'halls-admin', '#/halls');
    await expect(bell('red')).toHaveAttribute('aria-label', new RegExp(`: ${baseline.red + 1}$`));
  });

  await test.step('[J-1.3] update the first card and inspect its revision history', async () => {
    await openQueue();
    await get('queue-card-K-108').click();
    await updateCard(codes[0], true);
  });

  await test.step('[J-1.4] confirm paper for all four cards and close the request', async () => {
    const early = await request.post('/api/cards/K-109/confirm', { headers: admin, data: { stopCardDown: true } });
    expect(early.status()).toBe(409);
    expect(await early.json()).toEqual({ error: 'update the digital card before confirming the paper replacement' });
    await confirmCard(codes[0], 3);
    await freezeClock(request, '2026-12-16T10:00:00Z');
    for (const [i, code] of codes.slice(1).entries()) {
      await get(`queue-card-${code}`).click();
      await updateCard(code);
      await confirmCard(code, 2 - i);
    }
    await gotoAs(page, 'board-changer', '#/requests');
    const row = get(`request-row-${requestId}`);
    await expect(row.getByTestId(`request-state-${requestId}`)).toHaveText('Closed');
    await expect(row.getByTestId(`request-days-${requestId}`)).toHaveText('1.0 days from request to paper replaced');
    await gotoAs(page, 'halls-admin', '#/halls');
    await expect(bell('red')).toHaveAttribute('aria-label', new RegExp(`: ${baseline.red}$`));
  });

  await test.step('[J-1.5] leave and read an anonymous note', async () => {
    await openCard(codes[0]);
    const link = get('link-leave-note');
    await expect(link).toHaveText('Leave a note');
    await expect(link).toHaveAttribute('href', '#/cards/K-108/note');
    await link.click();
    await noPrivateControls(get('note-form'));
    for (const text of ['The tray was moved at 14:30.', 'The tray was moved on the night shift.']) {
      await get('field-text').fill(text);
      await get('leave-note').click();
      await expect(get('form-error-text')).toHaveText('Do not give a time or a shift: the note must be anonymous.');
    }
    await get('field-text').fill(noteText);
    await get('leave-note').click();
    await expect(get('banner')).toHaveText('Note left. Thank you.');
    await gotoAs(page, 'halls-admin', `#/stations/${fitting}`);
    await expect(get('link-station-notes').getByTestId('open-notes-count')).toHaveText(String(baseline.openNotes + 1));
    await get('link-station-notes').click();
    await expect(page).toHaveURL(/#\/stations\/2\/notes$/);
    const { notes } = await json(await request.get(`/api/stations/${fitting}/notes`, { headers: admin }));
    const note = notes.find(n => n.text === noteText);
    expect(note).toMatchObject({ month, code: codes[0], text: noteText });
    for (const item of notes) expect(Object.keys(item).filter(key => privateField.test(key))).toEqual([]);
    const row = get(`note-row-${note.id}`);
    await expect(row.getByTestId(`note-text-${note.id}`)).toHaveText(noteText);
    await expect(row.getByTestId(`note-meta-${note.id}`)).toHaveText(`${month} · K-108 · ${title('en', codes[0])}`);
    await expect(row).toHaveText(`${month} · K-108 · ${title('en', codes[0])}${noteText}Dealt with`);
    await gotoAs(page, 'board-changer', `#/stations/${fitting}/notes`);
    await expect(page).toHaveURL(/#\/requests$/);
  });

  await test.step('[J-1.6] record a guide question only in the responsible’s hall', async () => {
    await gotoAs(page, 'hall-responsible', `#/stations/${fitting}`, { hall: electronics });
    await get('link-station-guide').click();
    await expect(page).toHaveURL(/#\/stations\/2\/guide$/);
    const text = 'Where is the spare sensor tray?';
    await expect(get('new-question-form')).toBeVisible();
    await noPrivateControls(get('new-question-form'));
    await get('field-search').fill(text);
    await expect(get('search-none')).toBeVisible();
    await expect(get('field-question-en')).toHaveValue(text);
    await get('record-question').click();
    await expect(get('banner-recorded')).toBeVisible();
    await expect(get('guide-list').getByText(text, { exact: true })).toBeVisible();
    await gotoAs(page, 'santa', '#/halls');
    await expect(bell('yellow')).toHaveAttribute('aria-label', new RegExp(`: ${baseline.yellow + 1}$`));
    await gotoAs(page, 'hall-responsible', `#/stations/${fitting}/guide/print`, { hall: electronics });
    await expect(get('print-title')).toHaveText('Print: Component fitting');
    await gotoAs(page, 'hall-responsible', `#/stations/${fitting}/guide`, { hall: woodcraft });
    await expect(page).toHaveURL(/#\/halls\/2$/);
  });

  await test.step('[J-1.7] report only hall and month figures as Santa', async () => {
    await openReport();
    await expect(get('report-hall-name')).toHaveCount(1);
    await expect(get(`notes-count-${month}`)).toHaveText(String(baseline.notes + 1));
    const average = ((baseline.days.average ?? 0) * baseline.days.requests + 1) / (baseline.days.requests + 1);
    const count = baseline.days.requests + 1;
    await expect(get('stat-days')).toHaveText(`${average.toFixed(1)} (${count} ${count === 1 ? 'request' : 'requests'})`);
    const report = await reporter();
    expect(Object.keys(report).sort()).toEqual(['days', 'hall', 'min_group_size', 'min_group_size_source',
      'notes', 'open_requests_without_role', 'stations_in_hall', 'stations_with_role']);
    expect(report.hall).toEqual({ id: electronics, name: 'Electronics' });
    expect(report.notes.find(r => r.month === month)).toEqual({ month, cell: { suppressed: false, count: baseline.notes + 1 } });
    for (const item of report.notes) {
      expect(item.month).toMatch(/^\d{4}-\d{2}$/);
      expect(Object.keys(item).sort()).toEqual(['cell', 'month']);
    }
    await expect(get('report-notes-table').getByRole('columnheader')).toHaveText(['Month', 'Notes']);
    await gotoAs(page, 'halls-admin', '#/report');
    await expect(page).toHaveURL(/#\/halls$/);
    const { routes } = await json(await request.get('/api/test/routes'));
    for (const { path } of routes.filter(r => r.method === 'GET' && r.path.startsWith('/api/report/'))) {
      for (const role of ['halls-admin', 'board-changer', 'anyone']) {
        await denied(await request.get(path.replace(':hallId', String(electronics)), { headers: asRole(role) }));
      }
    }
  });

  await test.step('[J-1.8] browser requests and storage show no activity tracking', async () => {
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.filter(url => !url.startsWith('data:') && new URL(url).origin !== new URL(baseURL).origin)).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });
});

test('[J-2] 1. audit the real route table', async ({ request }) => {
  // AC-8021 and AC-8022 separately rerun the process registrations and role-by-route denial matrix.
  const { routes } = await json(await request.get('/api/test/routes', { headers: asRole('anyone') }));
  expect(auditRoutes(routes, { testApi: true })).toEqual([]);
  expect(routes.filter(r => r.perm === 'public' && !r.path.startsWith('/api/test/'))
    .map(r => `${r.method} ${r.path}`).sort()).toEqual([...PUBLIC_ROUTES].sort());
  expect(routes.some(r => r.perm !== 'public' && !r.path.startsWith('/api/test/'))).toBe(true);
});

test('[J-2] 2. hall responsibles cannot open resources outside their hall', async ({ page, request }) => {
  const role = 'hall-responsible', actor = { hall: woodcraft };
  for (const path of crossHall) {
    await gotoAs(page, role, '#' + path, actor);
    await expect(page).toHaveURL(/#\/halls\/2$/);
    await denied(await request.get('/api' + path, { headers: asRole(role, actor) }));
  }
  await gotoAs(page, role, `#/stations/${SEED.stations.cutting}`, actor);
  await expect(page).toHaveURL(/#\/stations\/10$/);
  await expect(page.getByRole('heading', { name: 'Cutting', exact: true })).toBeVisible();
  await gotoAs(page, role, '#/cards/K-145', actor);
  await expect(page).toHaveURL(/#\/cards\/K-145$/);
  await expect(page.getByTestId('card-meta')).toContainText('K-145');
});

test('[J-2] 3. board changers have only requests and plain card codes', async ({ page }) => {
  for (const path of ['/cards/K-108', '/halls', '/cards-queue', '/report', '/cards/K-108/note']) {
    await gotoAs(page, 'board-changer', '#' + path);
    await expect(page).toHaveURL(/#\/requests$/);
  }
  const nav = page.locator('nav [data-testid^="nav-"]');
  await expect(nav).toHaveCount(1);
  await expect(page.getByTestId('nav-requests')).toBeVisible();
  const rows = page.getByTestId(/^request-row-\d+$/);
  await expect(rows.first()).toBeVisible();
  await expect(rows.locator('a[href^="#/cards/"]')).toHaveCount(0);
  await expect(page.getByTestId('request-card-1-K-014')).toHaveText('K-014');
});

test('[J-2] 4. anyone lands on the paper-only home page and cannot edit', async ({ page, request }) => {
  test.setTimeout(60_000);
  const paths = [
    '/', '/home', '/halls', '/halls/1', '/admin', '/admin/catalogue', '/cards-queue',
    '/requests', '/requests/new', '/requests/1', '/requests/1/confirm',
    '/report', '/report/1', '/report/1/guide', '/report/privacy',
    '/cards/K-108/note', '/cards/K-108/edit', '/cards/K-108/revisions/1',
    '/stations/2/cards/new', '/stations/2/guide/new', '/stations/2/guide/print',
    '/stations/2/guide/review', '/stations/4/guide/questions/1', ...crossHall, ...missing
  ];
  for (const path of paths) {
    await gotoAs(page, 'anyone', '#' + path);
    await expect(page).toHaveURL(/#\/home$/);
    await expect(page.getByTestId('home-message')).toHaveText('The cards and the station guide are on paper at your station. Ask the responsible for this station.');
    await expect(page.locator('nav [data-testid^="nav-"]')).toHaveCount(0);
  }
  await denied(await request.post('/api/cards/K-108/confirm', { headers: asRole('anyone'), data: { stopCardDown: true } }));
});

test('[J-2] 5. missing resources and unknown routes use Not found', async ({ page }) => {
  for (const path of missing) {
    await gotoAs(page, 'santa', '#' + path);
    const view = page.getByTestId('not-found');
    await expect(view.getByRole('heading', { name: 'Not found' })).toBeVisible();
    await expect(view.getByTestId('not-found-halls')).toHaveAttribute('href', '#/halls');
  }
  await page.getByTestId('not-found-halls').click();
  await expect(page.getByTestId('page-halls')).toBeVisible();
});

test('[J-2] 6. rerun the served-content and browser privacy scans', async ({ request, page, context, baseURL }) => {
  // AC-8041 through AC-8043 rerun with node --test to cover process output, source and schema.
  await inspectServedPrivacy(request);
  await inspectBrowserPrivacy({ page, context, baseURL });
});
