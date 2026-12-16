import { expect, test } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb } from '../helpers.mjs';

const filer = asRole('board-changer');
const santa = asRole('santa');
const hallOwner = asRole('hall-responsible', { hall: 1 });
const neverFile = [
  asRole('halls-admin'), hallOwner, asRole('station-responsible', { hall: 1 }), asRole('anyone'),
];
const wrongHall = ['hall-responsible', 'station-responsible'].map(role => asRole(role, { hall: 2 }));
const fileAt = '2026-12-15T10:00:00Z';
const confirmAt = '2026-12-16T09:00:00Z';
const valid = {
  hallId: 1, stationId: 7, boardId: 5, reason: 'Sensor board rev C, new connector', stopCardTicked: true,
};
const fileTickError = 'Tick that a STOP card hangs in place of the old card at every position.';
const confirmTickError = 'Tick that the STOP card is taken down at every position and the new card hangs.';
const updateFirst = 'update the digital card before confirming the paper replacement';
const alreadyCurrent = 'Only a card waiting for its paper replacement can be confirmed.';
const optionsPaths = [
  '/api/request-options/halls',
  '/api/request-options/stations?hallId=1',
  '/api/request-options/boards?stationId=7',
];

test.describe.configure({ mode: 'default', retries: 0 });
test.beforeEach(({ request }) => resetDb(request));

async function json(response, status = 200) {
  expect(response.status(), response.url()).toBe(status);
  return response.json();
}

async function refusal(response, status, message) {
  expect(await json(response, status)).toEqual({ error: message });
}

const list = (request, headers = filer) => request.get('/api/requests', { headers }).then(json);
const openCount = (request) => request.get('/api/requests/open-count', { headers: filer }).then(json);
const detail = (request, id, headers = filer) => request.get(`/api/requests/${id}/cards`, { headers }).then(json);
const paper = (request, id, headers = santa) => request.get(`/api/requests/${id}/paper`, { headers }).then(json);
const postRequest = (request, data, headers = filer) => request.post('/api/requests', { headers, data });
const confirm = (request, code, data = { stopCardDown: true }, headers = santa) =>
  request.post(`/api/cards/${code}/confirm`, { headers, data });

async function snapshot(request) {
  const listing = await list(request);
  const details = await Promise.all(listing.requests.map(({ id }) => detail(request, id)));
  return { listing, details, badge: await openCount(request) };
}

function step(number, label, count, total) {
  return { step: number, label, count, total, done: count === total };
}

function progress(total, updated, replaced) {
  return {
    total,
    steps: [
      { step: 1, label: 'Board changed, STOP cards up', done: true, informational: true },
      step(2, 'Updated', updated, total),
      step(3, 'Paper replaced', replaced, total),
    ],
  };
}

function expectKeys(value, keys) {
  expect(Object.keys(value).sort()).toEqual([...keys].sort());
}

function expectRequestShape(item) {
  expectKeys(item, [
    'id', 'code', 'createdAt', 'hall', 'station', 'board', 'reason', 'state', 'cards',
    'progress', 'closedAt', 'daysToReplace', 'alsoUnder', 'reopenedBy',
  ]);
  expectKeys(item.hall, ['id', 'name']);
  expectKeys(item.station, ['id', 'name']);
  expectKeys(item.board, ['id', 'code', 'name']);
  item.cards.forEach(card => expectKeys(card, ['code', 'status']));
  expectKeys(item.progress, ['total', 'steps']);
  expect(item.progress.steps).toHaveLength(3);
  expectKeys(item.progress.steps[0], ['step', 'label', 'done', 'informational']);
  item.progress.steps.slice(1).forEach(itemStep => expectKeys(itemStep, ['step', 'label', 'count', 'total', 'done']));
  for (const code of [...item.alsoUnder, ...item.reopenedBy]) expect(code).toMatch(/^R-\d+$/);
}

function form(page) {
  return {
    hall: page.getByTestId('field-hall'),
    station: page.getByTestId('field-station'),
    board: page.getByTestId('field-board'),
    reason: page.getByTestId('field-reason'),
    tick: page.getByTestId('field-stop'),
    submit: page.getByTestId('file-request'),
  };
}

async function enterRequest(page, input) {
  const fields = form(page);
  for (const [field, value] of [['hall', input.hallId], ['station', input.stationId], ['board', input.boardId]]) {
    if (value !== undefined) await fields[field].selectOption(String(value));
  }
  await fields.reason.fill(input.reason);
  return fields;
}

test('[ORA-301-1] Cascade choices and clear dependent selections', async ({ page }) => {
  await gotoAs(page, 'board-changer', '#/requests/new');
  const { hall, station, board, reason, tick } = form(page);
  await expect(station).toBeDisabled();
  await expect(board).toBeDisabled();
  await expect(station.locator('option')).toHaveText(['choose a hall first']);
  await expect(board.locator('option')).toHaveText(['choose a station first']);

  await hall.selectOption('1');
  await expect(station).toBeEnabled();
  await expect(board).toBeDisabled();
  await station.selectOption('3');
  await board.selectOption('1');
  await reason.fill(valid.reason);
  await tick.check();

  await station.selectOption('7');
  await expect(board).toHaveValue('');
  await board.selectOption('5');
  await hall.selectOption('2');
  await expect(station).toHaveValue('');
  await expect(station.getByRole('option', { name: 'Cutting', exact: true })).toBeAttached();
  await expect(board).toHaveValue('');
  await expect(board).toBeDisabled();
  await expect(reason).toHaveValue(valid.reason);
  await expect(tick).toBeChecked();
});

const testingBoards = [
  { id: 5, code: 'EL-05', name: 'Sensor board', cardCount: 3, label: 'EL-05 · Sensor board (3 cards)' },
  { id: 6, code: 'EL-06', name: 'Sound board', cardCount: 3, label: 'EL-06 · Sound board (3 cards)' },
];
const solderingBoards = [
  { id: 1, code: 'EL-01', name: 'Controller', cardCount: 2, label: 'EL-01 · Controller (2 cards)' },
  { id: 2, code: 'EL-02', name: 'Power', cardCount: 1, label: 'EL-02 · Power (1 card)' },
  { id: 3, code: 'EL-03', name: 'Glowbot panel', cardCount: 4, label: 'EL-03 · Glowbot panel (4 cards)' },
];

test('[ORA-301-2] List only eligible boards with local counts and singular and plural labels', async ({ request, page }) => {
  const get = path => request.get(path, { headers: filer });
  const halls = ['Electronics', 'Woodcraft', 'Textiles', 'Books & Games', 'Assembly & Wrapping', 'Repair & Refurbish'];
  const stations = ['Board intake', 'Component fitting', 'Soldering', 'Flashing', 'Module assembly',
    'Calibration', 'Testing', 'Board repair', 'Final check'];
  expect(await json(await get(optionsPaths[0]))).toEqual({ halls: halls.map((name, i) => ({ id: i + 1, name })) });
  expect(await json(await get(optionsPaths[1]))).toEqual({
    stations: stations.map((name, i) => ({ id: i + 1, name })),
  });
  expect(await json(await get(optionsPaths[2]))).toEqual({ boards: testingBoards });
  expect(await json(await get('/api/request-options/boards?stationId=3'))).toEqual({ boards: solderingBoards });

  await gotoAs(page, 'board-changer', '#/requests/new');
  const { hall, station, board } = form(page);
  await hall.selectOption('1');
  for (const [stationId, options] of [['7', testingBoards], ['3', solderingBoards]]) {
    await station.selectOption(stationId);
    await expect(board.locator('option')).toHaveText(['— choose a board —', ...options.map(board => board.label)]);
  }
});

test('[ORA-301-3] Reject missing, malformed and unknown option parents', async ({ request }) => {
  for (const [type, field, label] of [['stations', 'hallId', 'hall'], ['boards', 'stationId', 'station']]) {
    const path = `/api/request-options/${type}`;
    for (const query of ['', `?${field}=abc`]) {
      await refusal(await request.get(path + query, { headers: filer }), 400, `Choose a ${label}.`);
    }
    const title = label[0].toUpperCase() + label.slice(1);
    await refusal(await request.get(`${path}?${field}=999`, { headers: filer }), 404, `${title} not found.`);
  }
});

test('[ORA-302-1] Stop exactly the selected station and board and record its request-linked history', async ({ request, page }) => {
  await freezeClock(request, fileAt);
  const before = await list(request);
  const filed = await json(await postRequest(request, valid), 201);
  const codes = ['K-131', 'K-132', 'K-133'];
  const cards = codes.map(code => ({ code, status: 'needs_update' }));
  expect(filed).toEqual({
    request: {
      id: 6, code: 'R-6', createdAt: fileAt, hall: { id: 1, name: 'Electronics' },
      station: { id: 7, name: 'Testing' }, board: { id: 5, code: 'EL-05', name: 'Sensor board' },
      reason: valid.reason, state: 'open', cards, progress: progress(3, 0, 0),
      closedAt: null, daysToReplace: null, alsoUnder: [], reopenedBy: [],
    },
    pushedBack: [],
  });
  expect(await list(request)).toEqual({ requests: [filed.request, ...before.requests], openCount: 5 });
  expect(await openCount(request)).toEqual({ count: 5 });
  const titles = ['Power test', 'Button test', 'Battery test'];
  expect(await detail(request, 6)).toEqual({
    request: filed.request,
    cards: cards.map((card, i) => ({
      ...card, title: titles[i], revision: 1,
      history: [{ at: fileAt, revision: 1, status: 'needs_update' }],
    })),
  });
  // Check untouched cards through E3's status-specific refusal, including the other board at Testing.
  for (const code of ['K-129', 'K-130', 'K-134', 'K-135', 'K-136']) {
    await refusal(await confirm(request, code), 409, alreadyCurrent);
  }
  await gotoAs(page, 'board-changer', '#/requests/6');
  await expect(page.getByTestId('request-title')).toHaveText('Request R-6');
  await expect(page.getByTestId('request-where')).toHaveText('Electronics › Testing');
  await expect(page.getByTestId('request-board')).toHaveText('EL-05 · Sensor board');
  await expect(page.getByTestId('request-reason')).toHaveText(valid.reason);
  await expect(page.getByTestId('request-time')).toHaveText('2026-12-15 10:00');
  const table = page.getByTestId('detail-cards');
  await expect(table.getByTestId(/^detail-card-K-/)).toHaveCount(3);
  for (const code of codes) {
    const row = table.getByTestId(`detail-card-${code}`);
    await expect(row.getByTestId('status-needs-update')).toHaveText('Needs update');
    await expect(row.getByTestId(`detail-history-${code}`))
      .toHaveText('2026-12-15 10:00 · Revision 1 · Board changed, STOP card hangs');
  }
  await expect(page.getByTestId('detail-no-withdraw'))
    .toHaveText('A request cannot be withdrawn. If it was filed by mistake, update the cards and confirm them.');
});

test('[ORA-302-2] Gate request detail and expose only request-linked event fields', async ({ request }) => {
  for (const headers of neverFile) {
    await refusal(await request.get('/api/requests/1/cards', { headers }), 403, 'Forbidden');
  }
  for (const id of ['999', 'abc']) {
    await refusal(await request.get(`/api/requests/${id}/cards`, { headers: filer }), 404, 'Request not found');
  }
  const data = await detail(request, 1);
  expect(await detail(request, 1, santa)).toEqual(data);
  expectKeys(data, ['request', 'cards']);
  expectRequestShape(data.request);
  for (const card of data.cards) {
    expectKeys(card, ['code', 'title', 'status', 'revision', 'history']);
    for (const event of card.history) expectKeys(event, ['at', 'revision', 'status']);
  }
});

test('[ORA-303-1] Hide and show filing with the STOP tick, then file from the form', async ({ page, request }) => {
  await freezeClock(request, fileAt);
  await gotoAs(page, 'board-changer', '#/requests/new');
  const { tick, submit } = await enterRequest(page, valid);
  await expect(page.getByTestId('request-help')).toHaveText('Describe the board change, not a person.');
  await expect(tick).toHaveAccessibleName('STOP card hung at every position');
  await expect(tick).not.toBeChecked();
  await expect(submit).toBeHidden();
  await tick.check();
  await expect(submit).toBeVisible();
  await expect(submit).toHaveText('Board replaced');
  await tick.uncheck();
  await expect(submit).toBeHidden();
  await tick.check();
  const [response] = await Promise.all([
    page.waitForResponse(item => new URL(item.url()).pathname === '/api/requests' && item.request().method() === 'POST'),
    submit.click(),
  ]);
  expect(response.status()).toBe(201);
  const saved = await response.json();
  expect(saved.request).toMatchObject({ code: 'R-6', createdAt: fileAt });
  expectRequestShape(saved.request);
  await expect(page).toHaveURL(/#\/requests\?filed=6$/);
  await expect(page.getByTestId('request-filed'))
    .toHaveText('Request R-6 filed: 3 cards stopped at Electronics › Testing.');
});

test('[ORA-303-2] Reject a missing or non-boolean STOP tick without changing requests or cards', async ({ request }) => {
  const before = await snapshot(request);
  for (const stopCardTicked of [undefined, false, 'true', 1]) {
    await refusal(await postRequest(request, { ...valid, stopCardTicked }), 400, fileTickError);
  }
  expect(await snapshot(request)).toEqual(before);
  await refusal(await confirm(request, 'K-131'), 409, alreadyCurrent);
});

test('[ORA-303-3] Reject actor metadata and block forbidden roles from filing and options', async ({ request }) => {
  const before = await snapshot(request);
  for (const key of ['filedBy', 'name', 'author', 'shift', 'time']) {
    await refusal(await postRequest(request, { ...valid, [key]: 'privacy sentinel' }), 400, 'Unexpected field.');
  }
  for (const headers of neverFile) {
    await refusal(await postRequest(request, valid, headers), 403, 'Forbidden');
    for (const path of optionsPaths) {
      await refusal(await request.get(path, { headers }), 403, 'Forbidden');
    }
  }
  expect(await snapshot(request)).toEqual(before);
  await refusal(await confirm(request, 'K-131'), 409, alreadyCurrent);
});

const missingCases = [
  ['1', 'hall', { hallId: undefined, stationId: undefined, boardId: undefined }, 'Choose a hall.'],
  ['2', 'station', { stationId: undefined, boardId: undefined }, 'Choose a station.'],
  ['3', 'board', { boardId: undefined }, 'Choose a board.'],
  ['4', 'five-character reason', { reason: '  Revc  ' }, 'Describe what changed (a few words at least).'],
];

for (const [index, field, overrides, message] of missingCases) {
  test(`[ORA-304-${index}] Name the missing ${field} and keep entered values`, async ({ request, page }) => {
    const before = await snapshot(request);
    const data = { ...valid, ...overrides };
    await refusal(await postRequest(request, data), 400, message);
    await gotoAs(page, 'board-changer', '#/requests/new');
    const { hall, station, board, reason, tick, submit } = await enterRequest(page, data);
    await tick.check();
    await submit.click();
    await expect(page.getByTestId('form-error')).toHaveText(message);
    await expect(hall).toHaveValue(String(data.hallId ?? ''));
    await expect(station).toHaveValue(String(data.stationId ?? ''));
    await expect(board).toHaveValue(String(data.boardId ?? ''));
    await expect(reason).toHaveValue(data.reason);
    await expect(tick).toBeChecked();
    expect(await snapshot(request)).toEqual(before);
    await refusal(await confirm(request, 'K-131'), 409, alreadyCurrent);
  });
}

test('[ORA-304-5] Reject invalid combinations and apply shape validation before database checks', async ({ request }) => {
  const before = await snapshot(request);
  for (const [overrides, message] of [
    [{ hallId: 2 }, 'Choose a station.'],
    [{ hallId: 2, stationId: 11, boardId: 7 }, 'This station has no cards for this board.'],
    [{ hallId: 999 }, 'Choose a hall.'],
    [{ stationId: 999 }, 'Choose a station.'],
    [{ boardId: 999 }, 'Choose a board.'],
    [{ stationId: '7.5' }, 'Choose a station.'],
    [{ reason: 12345 }, 'Describe what changed (a few words at least).'],
    [{ reason: 'B'.repeat(501) }, 'Describe what changed in 500 characters or fewer.'],
    [{ hallId: 999, stopCardTicked: false }, fileTickError],
    [{ hallId: null, filedBy: 'privacy sentinel' }, 'Unexpected field.'],
  ]) {
    await refusal(await postRequest(request, { ...valid, ...overrides }), 400, message);
  }
  expect(await snapshot(request)).toEqual(before);
  await refusal(await confirm(request, 'K-131'), 409, alreadyCurrent);
  await refusal(await confirm(request, 'K-146'), 409, alreadyCurrent);
});

test('[ORA-304-6] Accept digit-string IDs and trim valid reasons at both length boundaries', async ({ request }) => {
  await freezeClock(request, fileAt);
  const first = await json(await postRequest(request, {
    ...valid, hallId: '1', stationId: '7', boardId: '5', reason: '  Rev C  ',
  }, santa), 201);
  const second = await json(await postRequest(request, {
    ...valid, boardId: 6, reason: `  ${'X'.repeat(500)}  `,
  }), 201);
  expect(first.request.reason).toBe('Rev C');
  expect(second.request.reason).toBe('X'.repeat(500));
  const { requests } = await list(request);
  expect(requests.slice(0, 2).map(item => [item.code, item.createdAt]))
    .toEqual([['R-7', fileAt], ['R-6', fileAt]]);
});

test('[ORA-305-1] Show the open halfway request with separate update and replacement progress', async ({ request, page }) => {
  const { requests } = await list(request);
  expect(requests.find(item => item.id === 1)).toMatchObject({
    state: 'open', closedAt: null, daysToReplace: null, progress: progress(2, 2, 1),
    cards: [{ code: 'K-014', status: 'current' }, { code: 'K-015', status: 'needs_replacement' }],
  });
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('request-state-1')).toHaveText('Open');
  const info = page.getByTestId('request-step-1-1');
  await expect(info).toHaveText('1. Board changed, STOP cards up');
  await expect(info).toHaveAttribute('data-informational', 'true');
  await expect(info.and(page.locator('[data-done]'))).toHaveCount(0);
  await expect(page.getByTestId('request-step-2-1')).toHaveText('2. Updated 2/2');
  await expect(page.getByTestId('request-step-2-1')).toHaveAttribute('data-done', 'true');
  await expect(page.getByTestId('request-step-3-1')).toHaveText('3. Paper replaced 1/2');
  await expect(page.getByTestId('request-step-3-1')).toHaveAttribute('data-done', 'false');
});

const requestOrder = [
  [3, '2026-12-13T11:45:00Z', 'Electronics › Board repair', 'EL-04 · Radio module',
    'New radio module RM-2: different antenna and test point.'],
  [2, '2026-12-12T14:10:00Z', 'Electronics › Soldering', 'EL-02 · Power',
    'Different power terminal from the supplier, fixed from the top.'],
  [5, '2026-12-10T08:40:00Z', 'Electronics › Flashing', 'EL-01 · Controller',
    'New controller revision: rev D, different programmer connector.'],
  [1, '2026-12-10T08:30:00Z', 'Electronics › Soldering', 'EL-01 · Controller',
    'New controller revision: rev D, connector turned 90°.'],
  [4, '2026-11-17T08:00:00Z', 'Woodcraft › Cutting', 'WC-01 · Wooden train',
    'New saw blade, different guard.'],
];

test('[ORA-305-2] Show every request newest first with where, board, reason and time', async ({ request, page }) => {
  const { requests, openCount: count } = await list(request);
  expect(count).toBe(4);
  expect(requests.map(item => [
    item.id, item.createdAt, `${item.hall.name} › ${item.station.name}`, `${item.board.code} · ${item.board.name}`, item.reason,
  ])).toEqual(requestOrder);
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('nav-requests')).toHaveText('Requests (4)');
  await expect(page.getByTestId(/^request-link-\d+$/)).toHaveText(requestOrder.map(([id]) => `R-${id}`));
  for (const [id, at, where, board, reason] of requestOrder) {
    const row = page.getByTestId(`request-row-${id}`);
    await expect(row.getByTestId(`request-link-${id}`)).toHaveAttribute('href', `#/requests/${id}`);
    await expect(row.getByTestId(`request-time-${id}`)).toHaveText(at.slice(0, 16).replace('T', ' '));
    await expect(row.getByTestId(`request-where-${id}`)).toHaveText(where);
    await expect(row.getByTestId(`request-board-${id}`)).toHaveText(board);
    await expect(row.getByTestId(`request-reason-${id}`)).toHaveText(reason);
  }
});

test('[ORA-305-3] Show plain card codes to the board changer and card links to Santa', async ({ page }) => {
  const codes = ['K-014', 'K-015'];
  await gotoAs(page, 'board-changer', '#/requests');
  for (const code of codes) {
    const cell = page.getByTestId(`request-card-1-${code}`);
    await expect(cell).toHaveText(code);
    await expect(page.getByRole('link', { name: code, exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole('navigation').getByRole('link')).toHaveText(['Requests (4)']);
  await page.getByTestId('request-link-1').click();
  await expect(page.getByTestId('request-title')).toHaveText('Request R-1');
  await expect(page.getByTestId('link-confirm-paper')).toHaveCount(0);
  await gotoAs(page, 'santa', '#/requests');
  for (const code of codes) {
    await expect(page.getByTestId('request-row-1').getByRole('link', { name: code, exact: true }))
      .toHaveAttribute('href', `#/cards/${code}`);
  }
  await page.getByTestId('request-link-1').click();
  await expect(page.getByTestId('link-confirm-paper')).toHaveAttribute('href', '#/requests/1/confirm');
});

test('[ORA-305-4] Gate the list and badge, and return no actor metadata', async ({ request }) => {
  for (const path of ['/api/requests', '/api/requests/open-count']) {
    for (const headers of neverFile) await refusal(await request.get(path, { headers }), 403, 'Forbidden');
  }
  const data = await list(request);
  expect(await list(request, santa)).toEqual(data);
  expect(await json(await request.get('/api/requests/open-count', { headers: santa }))).toEqual({ count: 4 });
  expectKeys(data, ['requests', 'openCount']);
  data.requests.forEach(expectRequestShape);
});

test('[ORA-306-1] Derive seeded closure, elapsed days and the open badge from replacement history', async ({ request, page }) => {
  const listing = await list(request);
  expect(listing.requests.filter(item => item.state === 'open').map(item => item.id).sort()).toEqual([1, 2, 3, 5]);
  expect(listing.requests.find(item => item.id === 4)).toMatchObject({
    state: 'closed', closedAt: '2026-11-19T10:30:00Z', daysToReplace: 2.1, progress: progress(1, 1, 1),
  });
  expect(listing.openCount).toBe(4);
  expect(await openCount(request)).toEqual({ count: 4 });
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('request-state-4')).toHaveText('Closed');
  await expect(page.getByTestId('request-days-4')).toHaveText('2.1 days from request to paper replaced');
  await expect(page.getByTestId('request-days-1')).toHaveCount(0);
});

test('[ORA-306-2] Close automatically when the last outstanding card is confirmed', async ({ request, page }) => {
  await freezeClock(request, confirmAt);
  expect(await openCount(request)).toEqual({ count: 4 });
  expect(await json(await confirm(request, 'K-015'))).toEqual({
    status: 'current', code: 'K-015', revision: 2, closedRequests: ['R-1'],
  });
  const listing = await list(request);
  expect(listing.requests.find(item => item.id === 1)).toMatchObject({
    state: 'closed', closedAt: confirmAt, daysToReplace: 6, progress: progress(2, 2, 2),
  });
  expect(listing.openCount).toBe(3);
  expect(await openCount(request)).toEqual({ count: 3 });
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('nav-requests')).toHaveText('Requests (3)');
  await expect(page.getByTestId('request-state-1')).toHaveText('Closed');
  await expect(page.getByTestId('request-days-1')).toHaveText('6.0 days from request to paper replaced');
  await expect(page.getByTestId('request-step-2-1')).toHaveText('2. Updated 2/2');
  await expect(page.getByTestId('request-step-3-1')).toHaveText('3. Paper replaced 2/2');
  await expect(page.getByTestId('request-step-2-1')).toHaveAttribute('data-done', 'true');
  await expect(page.getByTestId('request-step-3-1')).toHaveAttribute('data-done', 'true');
});

test('[ORA-307-1] Allow overlap and expose pushed-back cards and mutual overlap', async ({ request, page }) => {
  await freezeClock(request, fileAt);
  const flashing = await detail(request, 5);
  const saved = await json(await postRequest(request, { ...valid, stationId: 3, boardId: 1 }), 201);
  expect(saved.pushedBack).toEqual(['K-015']);
  expect(saved.request).toMatchObject({ code: 'R-6', alsoUnder: ['R-1'], reopenedBy: [], progress: progress(2, 0, 0) });
  const older = await detail(request, 1);
  const stopped = ['K-014', 'K-015'].map(code => ({ code, status: 'needs_update' }));
  expect(saved.request.cards).toEqual(stopped);
  expect(older.request).toMatchObject({ alsoUnder: ['R-6'], cards: stopped, progress: progress(2, 0, 0) });
  expect(await detail(request, 5)).toEqual(flashing);
  await gotoAs(page, 'board-changer', '#/requests?filed=6');
  await expect(page.getByTestId('request-filed')).toHaveText('Request R-6 filed: 2 cards stopped at Electronics › Soldering.');
  await expect(page.getByTestId('request-overlap-note'))
    .toHaveText('Also open under R-1: cards waiting there for their paper go back to "Needs update".');
  await expect(page.getByTestId('request-also-1')).toHaveText('Also open under R-6');
  await expect(page.getByTestId('request-step-2-1')).toHaveText('2. Updated 0/2');
  await expect(page.getByTestId('request-step-3-1')).toHaveText('3. Paper replaced 0/2');
  await page.getByTestId('request-link-6').click();
  await expect(page.getByTestId('detail-also-under'))
    .toHaveText('Also open under R-1. A card that waited for its paper there goes back to "Needs update", so progress here can go back too.');
});

test('[ORA-307-2] Reflag a previously closed request and suppress its elapsed days while open', async ({ request, page }) => {
  await freezeClock(request, fileAt);
  const saved = await json(await postRequest(request, { ...valid, hallId: 2, stationId: 10, boardId: 7 }), 201);
  expect(saved.pushedBack).toEqual([]);
  expect(saved.request).toMatchObject({
    code: 'R-6', alsoUnder: [], cards: [{ code: 'K-145', status: 'needs_update' }],
  });
  expect((await detail(request, 4)).request).toMatchObject({
    state: 'open', closedAt: null, daysToReplace: null, alsoUnder: [], reopenedBy: ['R-6'], progress: progress(1, 0, 0),
  });
  expect(await openCount(request)).toEqual({ count: 6 });
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('request-reopened-4')).toHaveText('Flagged again by R-6');
  await expect(page.getByTestId('request-days-4')).toHaveCount(0);
  await page.getByTestId('request-link-4').click();
  await expect(page.getByTestId('detail-reopened-by')).toHaveText('Flagged again by R-6: the same cards are waiting again.');
});

test('[ORA-308-1] Confirm with the tick as station responsible and append request-linked history', async ({ request, page }) => {
  await freezeClock(request, confirmAt);
  const before = (await detail(request, 1)).cards.find(card => card.code === 'K-015');
  await gotoAs(page, 'station-responsible', '#/requests/1/confirm', { hall: 1 });
  const tick = page.getByTestId('confirm-tick-K-015');
  await expect(tick).toHaveAccessibleName('STOP card taken down at every position, the new card hangs');
  await expect(page.getByTestId('confirm-done-K-014')).toHaveText('Paper in place.');
  await tick.check();
  await page.getByTestId('confirm-replacement-K-015').click();
  await expect(page.getByTestId('confirm-ok')).toHaveText('K-015 confirmed: paper in place.');
  await expect(page.getByTestId('confirm-closed')).toHaveText('R-1 closed: all its cards are back in use.');
  await expect(page.getByTestId('confirm-done-K-015')).toHaveText('Paper in place.');
  const after = (await detail(request, 1)).cards.find(card => card.code === 'K-015');
  expect(after).toEqual({
    ...before, status: 'current', history: [...before.history, { at: confirmAt, revision: 2, status: 'current' }],
  });
});

test('[ORA-308-2] Refuse confirmation without a literal true tick and leave history intact', async ({ request, page }) => {
  const before = await snapshot(request);
  for (const stopCardDown of [undefined, false, 'true', 1]) {
    await refusal(await confirm(request, 'K-015', { stopCardDown }), 400, confirmTickError);
  }
  await gotoAs(page, 'santa', '#/requests/1/confirm');
  await expect(page.getByTestId('confirm-tick-K-015')).not.toBeChecked();
  await page.getByTestId('confirm-replacement-K-015').click();
  await expect(page.getByTestId('confirm-error-K-015')).toHaveText(confirmTickError);
  await expect(page.getByTestId('confirm-row-K-015').getByTestId('status-needs-replacement')).toBeVisible();
  expect(await snapshot(request)).toEqual(before);
});

test('[ORA-308-3] Enforce hall scope and fail safely for current cards and unknown codes and requests', async ({ request }) => {
  const before = await snapshot(request);
  for (const headers of [filer, asRole('anyone'), ...wrongHall]) {
    await refusal(await confirm(request, 'K-015', { stopCardDown: true }, headers), 403, 'Forbidden');
    await refusal(await request.get('/api/requests/1/paper', { headers }), 403, 'Forbidden');
  }
  await refusal(await confirm(request, 'K-100'), 409, alreadyCurrent);
  await refusal(await confirm(request, 'K-999'), 404, 'Card not found');
  for (const id of ['999', 'abc']) {
    await refusal(await request.get(`/api/requests/${id}/paper`, { headers: santa }), 404, 'Request not found');
  }
  expect(await snapshot(request)).toEqual(before);
});

for (const [index, role] of [[4, 'hall-responsible'], [5, 'halls-admin']]) {
  test(`[ORA-308-${index}] Allow confirmation as ${role} and discard actor metadata`, async ({ request }) => {
    const headers = role === 'hall-responsible' ? hallOwner : asRole(role);
    await freezeClock(request, confirmAt);
    const { cards } = await paper(request, 1, headers);
    expect(cards).toEqual([
      { code: 'K-014', title: 'Solder the connector', status: 'current', revision: 2 },
      { code: 'K-015', title: 'Inspect the joints', status: 'needs_replacement', revision: 2 },
    ]);
    expect(await json(await confirm(request, 'K-015', {
      stopCardDown: true, confirmer: 'privacy sentinel', name: 'privacy sentinel',
      author: 'privacy sentinel', shift: 'privacy sentinel', time: 'privacy sentinel',
    }, headers))).toEqual({ status: 'current', code: 'K-015', revision: 2, closedRequests: ['R-1'] });
    const after = await paper(request, 1);
    expectKeys(after, ['request', 'cards']);
    expectRequestShape(after.request);
    expect(after.cards).toEqual([cards[0], { ...cards[1], status: 'current' }]);
    const history = (await detail(request, 1)).cards.find(card => card.code === 'K-015').history;
    expect(history.at(-1)).toEqual({ at: confirmAt, revision: 2, status: 'current' });
  });
}

test('[ORA-309-1] Offer no sign-off for a card that needs a digital update and refuse a direct call', async ({ request, page }) => {
  const before = await detail(request, 2);
  await gotoAs(page, 'station-responsible', '#/requests/2/confirm', { hall: 1 });
  await expect(page.getByTestId('confirm-wait-K-021')).toHaveText('Update the digital card first: a STOP card still hangs.');
  await expect(page.getByTestId('confirm-tick-K-021')).toHaveCount(0);
  await expect(page.getByTestId('confirm-replacement-K-021')).toHaveCount(0);
  for (const data of [{ stopCardDown: true }, {}]) {
    await refusal(await confirm(request, 'K-021', data, hallOwner), 409, updateFirst);
  }
  expect(await detail(request, 2)).toEqual(before);
});

test.describe('375px office pages', () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
  for (const [id, role, hash, visible] of [
    ['305-5', 'board-changer', '#/requests', 'request-row-1'],
    ['301-4', 'board-changer', '#/requests/new', 'request-form'],
    ['302-3', 'board-changer', '#/requests/1', 'detail-cards'],
    ['308-6', 'santa', '#/requests/1/confirm', 'confirm-cards'],
  ]) {
    test(`[ORA-${id}] Render ${hash} without page overflow at 375px`, async ({ page }) => {
      await gotoAs(page, role, hash);
      await expect(page.getByTestId(visible)).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    });
  }
});
