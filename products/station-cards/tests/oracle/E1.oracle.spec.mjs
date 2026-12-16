import { expect, test } from '@playwright/test';
import { asRole, gotoAs, resetDb } from '../helpers.mjs';

test.describe.configure({ mode: 'default', retries: 0 });
test.beforeEach(({ request }) => resetDb(request));

const admin = 'halls-admin';
const scopedRoles = ['hall-responsible', 'station-responsible'];
const forbiddenRoles = ['board-changer', 'anyone', ...scopedRoles];
const api = (request, method, path, data, role = admin, hall) =>
  request.fetch(path, { method, data, headers: asRole(role, { hall }) });

async function json(responsePromise, status = 200, expected) {
  const response = await responsePromise;
  expect(response.status(), response.url()).toBe(status);
  const body = await response.json();
  if (expected !== undefined) expect(body).toEqual(expected);
  return body;
}

const refusal = (res, status, error) => json(res, status, { error });
const forbid = res => refusal(res, 403, 'Forbidden');
const open = (page, hash, role = admin, hall) => gotoAs(page, role, hash, { hall });
const tile = (page, kind, id) => page.getByTestId(`${kind}-tile-${id}`);
const stationTile = (id, hallId, name, responsible, workers, cards, redBell, yellowBell, openNotes, guideSheets) =>
  ({ id, hallId, name, responsible, workers, cards, redBell, yellowBell, openNotes, guideSheets });
const halls = [
  { id: 1, name: 'Electronics', icon: 'chip', stations: 9, redBell: 4, yellowBell: 4 },
  { id: 2, name: 'Woodcraft', icon: 'saw', stations: 3, redBell: 0, yellowBell: 0 },
  { id: 3, name: 'Textiles', icon: 'sew', stations: 3, redBell: 0, yellowBell: 0 },
  { id: 4, name: 'Books & Games', icon: 'book', stations: 3, redBell: 0, yellowBell: 0 },
  { id: 5, name: 'Assembly & Wrapping', icon: 'gift', stations: 3, redBell: 0, yellowBell: 0 },
  { id: 6, name: 'Repair & Refurbish', icon: 'gear', stations: 3, redBell: 0, yellowBell: 0 }
];
const soldering = stationTile(3, 1, 'Soldering', 'setup technician', 3, 7, 2, 1, 1, 3);
const fitting = stationTile(2, 1, 'Component fitting', 'setup technician', 4, 8, 0, 0, 0, 2);
const intake = stationTile(1, 1, 'Board intake', 'intake technician', 4, 4, 0, 0, 0, 2);
const lathe = stationTile(11, 2, 'Lathe', null, 2, 2, 0, 0, 1, 0);
const names = { en: 'English', fr: 'Français', pl: 'Polski', uk: 'Українська' };
const langs = (...codes) => codes.map(code => ({ code, name: names[code] }));
const languageOptions = langs('fr', 'pl', 'uk');

async function smallPage(page, hash, landmark) {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, hash);
  await expect(page.getByTestId(landmark)).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
}

async function bell(scope, color, count) {
  const badge = scope.getByTestId(`bell-${color}`);
  if (count === 0) {
    await expect(badge).toHaveCount(0);
  } else {
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText(new RegExp(`(?:^|[^0-9])${count}(?:[^0-9]|$)`));
  }
}

async function vacant(scope) {
  const warning = scope.getByTestId('station-responsible');
  await expect(warning).toHaveText('No responsible assigned');
  await expect(warning).toHaveClass(/\bvacant\b/);
  await expect(warning).toHaveCSS('color', 'rgb(138, 90, 0)');
  await expect(warning).toHaveCSS('font-weight', '700');
}

async function stationLinks(scope, id, noteCount) {
  await expect(scope.getByTestId('link-station-cards')).toHaveAttribute('href', `#/stations/${id}/cards`);
  await expect(scope.getByTestId('link-station-guide')).toHaveAttribute('href', `#/stations/${id}/guide`);
  const note = scope.getByTestId('link-station-notes');
  if (noteCount) {
    await expect(note).toHaveAttribute('href', `#/stations/${id}/notes`);
    await expect(note).toHaveText(`Near-miss notes: ${noteCount}`);
    await expect(note.getByTestId('open-notes-count')).toHaveText(String(noteCount));
  } else {
    await expect(note).toHaveCount(0);
  }
}

test('[ORA-101-1] List all six halls at 375 px', async ({ request, page }) => {
  for (const role of ['santa', admin]) {
    await json(api(request, 'GET', '/api/halls', undefined, role), 200, { halls });
  }
  await smallPage(page, '#/halls', 'hall-tile-1');
  await expect(page.getByTestId(/^hall-tile-\d+$/)).toHaveCount(halls.length);
  for (const hall of halls) {
    const panel = tile(page, 'hall', hall.id);
    await expect(panel).toHaveAttribute('href', `#/halls/${hall.id}`);
    await expect(panel.getByRole('heading', { name: hall.name, exact: true })).toBeVisible();
    await expect(panel.getByTestId('stations-count')).toHaveText(`${hall.stations} stations`);
    await expect(panel.locator('img')).toHaveAttribute('src', `/static/icons/${hall.icon}.svg`);
  }
  await expect(page.getByTestId('legend')).toHaveText('A red bell on a hall: open board change requests · A yellow bell: open questions in the station guides');
});

test('[ORA-101-2] Show hall bells for open requests and questions only', async ({ page }) => {
  await open(page, '#/halls');
  for (const hall of halls) {
    const panel = tile(page, 'hall', hall.id);
    await expect(panel).toBeVisible();
    await bell(panel, 'red', hall.redBell);
    await bell(panel, 'yellow', hall.yellowBell);
  }
});

test('[ORA-102-1] Show station counts and links at 375 px', async ({ page, request }) => {
  const body = await json(api(request, 'GET', '/api/halls/1', undefined, 'hall-responsible', 1));
  expect(Object.keys(body).sort()).toEqual(['hall', 'stations']);
  expect(body.hall).toEqual(halls[0]);
  expect(body.stations.map(station => station.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  expect(body.stations[2]).toEqual(soldering);
  expect(body.stations[1]).toEqual(fitting);
  for (const station of body.stations) {
    expect(Object.keys(station).sort()).toEqual(Object.keys(soldering).sort());
  }
  await smallPage(page, '#/halls/1', 'station-tile-3');
  await expect(page.getByTestId(/^station-tile-\d+$/)).toHaveCount(9);
  const panel = tile(page, 'station', 3);
  await expect(panel.getByTestId('link-station-page')).toHaveText('Soldering');
  await expect(panel.getByTestId('link-station-page')).toHaveAttribute('href', '#/stations/3');
  await expect(panel.getByText('Workers: 3', { exact: true })).toBeVisible();
  await expect(panel.getByTestId('workers-count')).toHaveText('3');
  await expect(panel.getByTestId('link-station-cards')).toHaveText('Cards: 7');
  await expect(panel.getByTestId('cards-count')).toHaveText('7');
  await expect(panel.getByTestId('station-responsible')).toHaveText('Responsible: setup technician');
  await expect(panel.getByTestId('link-station-guide')).toHaveText('Station guide: 3 sheets · 1 open question');
  await expect(panel.getByTestId('guide-sheets-count')).toHaveText('3');
  await expect(panel.getByTestId('open-questions-count')).toHaveText('1');
  await stationLinks(panel, 3, 1);
  await bell(panel, 'red', 2);
  await bell(panel, 'yellow', 1);
  await expect(page.getByTestId('legend')).toHaveText('A red bell on a station: cards under a STOP card, or paper cards to replace · A yellow bell: open questions in the station guide');
  const empty = tile(page, 'station', 2);
  await stationLinks(empty, 2, 0);
  await expect(empty.getByTestId('link-station-guide')).toHaveText('Station guide: 2 sheets');
  await expect(empty.getByTestId('open-questions-count')).toHaveCount(0);
  await bell(empty, 'red', 0);
  await bell(empty, 'yellow', 0);
});

test('[ORA-102-2] Deny register access and enforce both hall scopes', async ({ page, request }) => {
  for (const path of ['/api/halls', '/api/halls/1']) {
    await forbid(request.get(path));
    for (const role of ['board-changer', 'anyone']) {
      await forbid(api(request, 'GET', path, undefined, role));
    }
  }
  for (const role of scopedRoles) {
    await json(api(request, 'GET', '/api/halls', undefined, role, 1), 200, { halls: [halls[0]] });
    await json(api(request, 'GET', '/api/halls', undefined, role, 99), 200, { halls: [] });
    const body = await json(api(request, 'GET', '/api/halls/1', undefined, role, 1));
    expect(body.stations.find(s => s.id === 3)).toEqual(soldering);
    await forbid(api(request, 'GET', '/api/halls/2', undefined, role, 1));
    await open(page, '#/halls', role, 1);
    await expect(tile(page, 'hall', 1)).toBeVisible();
    await expect(page.getByTestId(/^hall-tile-\d+$/)).toHaveCount(1);
    await open(page, '#/halls/2', role, 1);
    await expect(page).toHaveURL(/#\/halls\/1$/);
    await expect(tile(page, 'station', 3).getByTestId('open-notes-count')).toHaveText('1');
    await open(page, '#/stations/3', role, 1);
    await stationLinks(page.getByTestId('page-station'), 3, 1);
  }
  for (const id of ['abc', 999]) {
    await refusal(api(request, 'GET', `/api/halls/${id}`), 404, 'Hall not found');
  }
});

test('[ORA-103-1] Show the warning wherever E1 lists a vacant station', async ({ page, request }) => {
  for (const [hall, id] of [[2, 11], [3, 15], [5, 21]]) {
    const body = await json(api(request, 'GET', `/api/halls/${hall}`, undefined, 'hall-responsible', hall));
    const station = body.stations.find(s => s.id === id);
    expect(station.responsible).toBeNull();
    if (id === 11) expect(station).toEqual(lathe);
    await open(page, `#/halls/${hall}`, 'hall-responsible', hall);
    await vacant(tile(page, 'station', id));
  }
  await open(page, '#/stations/11', 'hall-responsible', 2);
  await vacant(page.getByTestId('page-station'));
  const detail = await json(api(request, 'GET', '/api/stations/11', undefined, 'hall-responsible', 2));
  expect(detail).toEqual({ station: { ...lathe, hall: 'Woodcraft', languages: langs('en', 'pl') }, languageOptions });
});

test('[ORA-103-2] Show station hand-off links and counts at 375 px', async ({ page }) => {
  await smallPage(page, '#/stations/3', 'station-languages');
  const detail = page.getByTestId('page-station');
  await expect(detail.getByRole('heading', { name: 'Soldering', exact: true })).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Electronics', exact: true })).toHaveAttribute('href', '#/halls/1');
  await expect(detail.getByTestId('station-responsible')).toHaveText('Responsible: setup technician');
  await expect(detail.getByTestId('workers-count')).toHaveText('3');
  await expect(detail.getByTestId('link-station-guide')).toHaveText('Station guide: 3 sheets · 1 open question');
  await stationLinks(detail, 3, 1);
  await bell(detail, 'red', 2);
  await bell(detail, 'yellow', 1);
  await open(page, '#/stations/2');
  await expect(detail.getByRole('heading', { name: 'Component fitting', exact: true })).toBeVisible();
  await stationLinks(detail, 2, 0);
  await expect(detail.getByTestId('open-questions-count')).toHaveCount(0);
});

test('[ORA-104-1] Save station languages and keep English selected', async ({ request, page }) => {
  const path = '/api/stations/3';
  const langPath = path + '/languages';
  const detail = languages => ({ station: { ...soldering, hall: 'Electronics', languages }, languageOptions });
  await json(api(request, 'GET', path), 200, detail(langs('en', 'pl', 'uk')));
  await open(page, '#/stations/3');
  const list = page.getByTestId('station-languages');
  const field = code => page.getByTestId(`field-language-${code}`);
  const save = page.getByTestId('save-languages');
  await expect(list).toHaveText('English, Polski, Українська');
  await expect(field('en')).toBeChecked();
  await expect(field('en')).toBeDisabled();
  await expect(field('pl')).toBeChecked();
  await expect(field('uk')).toBeChecked();
  await expect(field('fr')).not.toBeChecked();
  await field('fr').check();
  await save.click();
  await expect(page.getByTestId('banner')).toHaveText('Languages saved.');
  await expect(list).toHaveText('English, Français, Polski, Українська');
  await json(api(request, 'GET', path), 200, detail(langs('en', 'fr', 'pl', 'uk')));
  for (const code of ['fr', 'pl', 'uk']) await field(code).uncheck();
  await save.click();
  await expect(list).toHaveText('English');
  await expect(field('en')).toBeChecked();
  await json(api(request, 'GET', path), 200, detail(langs('en')));
  await json(api(request, 'PUT', langPath, { languages: ['uk', 'fr', 'uk'] }, 'santa'), 200, { languages: langs('en', 'fr', 'uk') });
  await open(page, '#/stations/3', 'santa');
  await expect(list).toHaveText('English, Français, Українська');
  await expect(page.getByTestId('languages-form')).toBeVisible();
  await json(api(request, 'GET', '/api/stations/1'), 200, {
    station: { ...intake, hall: 'Electronics', languages: langs('en', 'fr', 'pl', 'uk') }, languageOptions
  });
});

test('[ORA-104-2] Expose anonymous headcount with no worker records', async ({ page, request }) => {
  await open(page, '#/stations/1');
  await expect(page.getByText('Workers: 4', { exact: true })).toBeVisible();
  await expect(page.getByTestId('workers-count')).toHaveText('4');
  await expect(page.getByTestId('workers-note')).toHaveText('Workers are only counted here: no names, and the languages are set for the station, not for each worker.');
  await expect(page.getByTestId('page-station')).not.toContainText(/ELF-(1001|1038|1852|1889)\b/);
  for (const id of [1, 3]) {
    await refusal(api(request, 'GET', `/api/stations/${id}/workers`), 404, 'Not found');
  }
  for (const role of scopedRoles) {
    await open(page, '#/stations/1', role, 1);
    await expect(page.getByTestId('station-languages')).toHaveText('English, Français, Polski, Українська');
    await expect(page.getByTestId('languages-form')).toHaveCount(0);
    await expect(page.getByTestId(/^field-language-/)).toHaveCount(0);
    await expect(page.getByTestId('save-languages')).toHaveCount(0);
  }
});

test('[ORA-104-3] Refuse scoped writes and invalid language bodies atomically', async ({ request }) => {
  const path = '/api/stations/3';
  const langPath = path + '/languages';
  const before = await json(api(request, 'GET', path));
  for (const role of forbiddenRoles) {
    const hall = scopedRoles.includes(role) ? 1 : undefined;
    if (hall) {
      await json(api(request, 'GET', path, undefined, role, hall), 200, before);
      await forbid(api(request, 'GET', '/api/stations/10', undefined, role, hall));
      await forbid(api(request, 'GET', path, undefined, role));
      await forbid(api(request, 'PUT', '/api/stations/10/languages', { languages: [] }, role, hall));
    } else {
      await forbid(api(request, 'GET', path, undefined, role));
    }
    await forbid(api(request, 'PUT', langPath, { languages: [] }, role, hall));
    await json(api(request, 'GET', path), 200, before);
  }
  for (const [body, error] of [
    [{}, 'languages must be a list of language codes'],
    [{ languages: 'pl' }, 'languages must be a list of language codes'],
    [{ languages: ['fr', 1] }, 'languages must be a list of language codes'],
    [{ languages: ['fr', 'en'] }, 'English is always included'],
    [{ languages: ['fr', 'xx'] }, 'Unknown language: xx'],
    ...['name', 'author', 'actor', 'shift', 'time', 'createdAt', 'workerName'].map(
      key => [{ languages: [], [key]: 'sentinel' }, `Unknown field: ${key}`])
  ]) {
    await refusal(api(request, 'PUT', langPath, body), 400, error);
    await json(api(request, 'GET', path), 200, before);
  }
  for (const id of ['abc', 999]) {
    const missing = `/api/stations/${id}`;
    await refusal(api(request, 'GET', missing), 404, 'Station not found');
    await refusal(api(request, 'PUT', missing + '/languages', { languages: [] }), 404, 'Station not found');
  }
});

// E1 accepts both administrators. The UI cases exercise halls-admin and the
// API lifecycles below use Santa as well as halls-admin.
const adminPath = kind => '/api/admin/' + kind;
const adminWrite = (request, method, kind, id, data, role = admin) =>
  api(request, method, adminPath(kind) + (id === null ? '' : '/' + id), data, role);

async function lists(request) {
  const keys = {
    halls: ['id', 'name', 'icon', 'retired', 'stations'],
    stations: ['id', 'hallId', 'hall', 'name', 'responsibleId', 'responsible', 'cards', 'workers', 'retired'],
    boards: ['id', 'code', 'name', 'retired', 'cards'],
    roles: ['id', 'name', 'stations']
  };
  const snapshot = {};
  for (const kind of Object.keys(keys)) {
    const body = await json(api(request, 'GET', adminPath(kind), undefined, 'santa'));
    expect(Object.keys(body)).toEqual([kind]);
    for (const row of body[kind]) expect(Object.keys(row).sort()).toEqual(keys[kind].sort());
    snapshot[kind] = body[kind];
  }
  return snapshot;
}

const duplicateHall = 'A hall with this name already exists';
const duplicateBoard = 'A board with this code already exists';
const duplicateStation = 'This hall already has a station with this name';
const roleRule = 'A role is a job title, not a person: use letters, spaces and hyphens only';
const boardCodeRule = 'Board code looks like EL-01: 2 to 4 capital letters, a hyphen and 2 or 3 digits';
const busyBoard = 'This board still has 19 cards. Retire or move them first.';
const busyStation = 'This station still has 7 cards. Retire or move them first.';

const message = (page, type, text) =>
  expect(page.getByTestId('admin-messages').getByTestId(type)).toHaveText(text);

test('[ORA-105-1] Add edit retire and restore a board at 375 px', async ({ request, page }) => {
  const seeded = await lists(request);
  expect(seeded.boards).toHaveLength(14);
  expect(seeded.boards[2]).toEqual({ id: 3, code: 'EL-03', name: 'Glowbot panel', retired: false, cards: 19 });
  await smallPage(page, '#/admin/catalogue', 'board-row-3');
  const board = { id: 15, code: 'TT-01', name: '<b>Bench</b>', retired: false, cards: 0 };
  const path = adminPath('boards');
  const input = page.getByTestId('field-board-name');
  await page.getByTestId('field-board-code').fill('TT-01');
  await input.fill('  <b>Bench</b>  ');
  const saved = page.waitForResponse(response => new URL(response.url()).pathname === path && response.request().method() === 'POST');
  await page.getByTestId('save-board').click();
  await json(saved, 201, { board });
  await message(page, 'banner', 'Board added.');
  const row = page.getByTestId('board-row-15');
  await expect(row.getByText('<b>Bench</b>', { exact: true })).toBeVisible();
  await expect(row.getByTestId('board-cards-15')).toHaveText('0');
  await page.getByTestId('edit-board-15').click();
  await input.fill('Bench panel');
  await page.getByTestId('save-board').click();
  await message(page, 'banner', 'Board saved.');
  await expect(row.getByText('Bench panel', { exact: true })).toBeVisible();

  await page.getByTestId('retire-board-3').click();
  await message(page, 'error', busyBoard);
  await expect(page.getByTestId('board-row-3').getByText('Active', { exact: true })).toBeVisible();
  await page.getByTestId('retire-board-15').click();
  await message(page, 'banner', 'Board retired.');
  await expect(row.getByText('Retired', { exact: true })).toBeVisible();
  const retired = { ...board, name: 'Bench panel', retired: true };
  await json(adminWrite(request, 'DELETE', 'boards', 15, undefined, 'santa'), 200, { board: retired });
  await refusal(adminWrite(request, 'POST', 'boards', null, { code: 'TT-01', name: 'Other' }), 409, duplicateBoard);
  await page.getByTestId('restore-board-15').click();
  await message(page, 'banner', 'Board restored.');
  await expect(row.getByText('Active', { exact: true })).toBeVisible();
  await refusal(adminWrite(request, 'DELETE', 'boards', 2), 409, 'This board still has 1 card. Retire or move it first.');
  expect((await lists(request)).boards).toEqual([...seeded.boards, { ...retired, retired: false }]);
});

test('[ORA-105-2] Edit a job title and delete only an unused role', async ({ request, page }) => {
  const seeded = (await lists(request)).roles;
  expect(seeded).toEqual([
    { id: 1, name: 'setup technician', stations: 7 }, { id: 2, name: 'repair technician', stations: 3 },
    { id: 3, name: 'quality technician', stations: 2 }, { id: 4, name: 'intake technician', stations: 1 },
    { id: 5, name: 'shift lead', stations: 8 }
  ]);
  await open(page, '#/admin/catalogue');
  await expect(page.getByTestId('role-hint')).toHaveText("A role is a job title, like setup technician. Never a person's name.");
  const input = page.getByTestId('field-role-name');
  await input.fill('night inspector');
  await page.getByTestId('save-role').click();
  await message(page, 'banner', 'Role added.');
  const row = page.getByTestId('role-row-6');
  await expect(row.getByText('night inspector', { exact: true })).toBeVisible();
  await expect(row.getByTestId('role-stations-6')).toHaveText('0');
  expect((await lists(request)).roles).toEqual([...seeded, { id: 6, name: 'night inspector', stations: 0 }]);
  await page.getByTestId('edit-role-6').click();
  await input.fill('bench inspector');
  await page.getByTestId('save-role').click();
  await message(page, 'banner', 'Role saved.');
  await expect(row.getByText('bench inspector', { exact: true })).toBeVisible();
  await refusal(adminWrite(request, 'DELETE', 'roles', 5), 409, 'This role is still assigned to 8 stations. Assign them another role first.');
  await refusal(adminWrite(request, 'DELETE', 'roles', 4), 409, 'This role is still assigned to 1 station. Assign it another role first.');
  const deleted = page.waitForResponse(response =>
    new URL(response.url()).pathname === '/api/admin/roles/6' && response.request().method() === 'DELETE');
  await page.getByTestId('delete-role-6').click();
  expect((await deleted).status()).toBe(204);
  await message(page, 'banner', 'Role deleted.');
  await expect(row).toHaveCount(0);
  expect((await lists(request)).roles).toEqual(seeded);
});

test('[ORA-105-3] Add an empty hall and station from administration at 375 px', async ({ request, page }) => {
  await smallPage(page, '#/admin', 'admin-hall-row-1');
  await expect(page.getByTestId('nav-admin')).toBeVisible();
  await expect(page.getByTestId('link-admin-catalogue')).toHaveAttribute('href', '#/admin/catalogue');
  await page.getByTestId('field-hall-name').fill('<i>Auxiliary</i>');
  await page.getByTestId('field-hall-icon').selectOption('gear');
  await page.getByTestId('save-hall').click();
  await message(page, 'banner', 'Hall added.');
  await expect(page.getByTestId('admin-hall-row-7').getByText('<i>Auxiliary</i>', { exact: true })).toBeVisible();
  const hall = { id: 7, name: '<i>Auxiliary</i>', icon: 'gear', stations: 0, retired: false };
  expect((await lists(request)).halls.at(-1)).toEqual(hall);
  await json(adminWrite(request, 'PUT', 'halls', 7, { icon: 'saw' }), 200, { hall: { ...hall, icon: 'saw' } });
  await open(page, '#/halls/7');
  await expect(page.getByTestId('no-stations')).toHaveText('No stations in this hall yet.');
  await open(page, '#/halls');
  await expect(tile(page, 'hall', 7).getByTestId('stations-count')).toHaveText('0 stations');

  await open(page, '#/admin');
  await page.getByTestId('field-station-hall').selectOption('1');
  await page.getByTestId('field-station-name').fill('Test bench');
  await page.getByTestId('save-station').click();
  await message(page, 'banner', 'Station added.');
  await expect(page.getByTestId('link-station-page-25')).toHaveAttribute('href', '#/stations/25');
  const station = { id: 25, hallId: 1, hall: 'Electronics', name: 'Test bench', responsibleId: null,
    responsible: null, cards: 0, workers: 0, retired: false };
  expect((await lists(request)).stations.at(-1)).toEqual(station);
  await open(page, '#/halls/1');
  const panel = tile(page, 'station', 25);
  await expect(panel.getByTestId('cards-count')).toHaveText('0');
  await vacant(panel);
  const stationPath = '/api/stations/25';
  const emptyDetail = stationTile(25, 1, 'Test bench', null, 0, 0, 0, 0, 0, 0);
  await json(api(request, 'GET', stationPath), 200, {
    station: { ...emptyDetail, hall: 'Electronics', languages: langs('en') }, languageOptions
  });
  await json(adminWrite(request, 'PUT', 'stations', 25, { responsibleId: 1 }), 200, {
    station: { ...station, responsibleId: 1, responsible: 'setup technician' }
  });
  await open(page, '#/halls/1');
  await expect(panel.getByTestId('station-responsible')).toHaveText('Responsible: setup technician');
  await json(adminWrite(request, 'PUT', 'stations', 25, { responsibleId: null }), 200, { station });
  await open(page, '#/halls/1');
  await vacant(panel);
  await open(page, '#/halls');
  await expect(tile(page, 'hall', 1).getByTestId('stations-count')).toHaveText('10 stations');
});

test('[ORA-105-4] Refuse retirement while stations or cards remain', async ({ request, page }) => {
  const before = await lists(request);
  for (const [kind, id, error] of [
    ['stations', 3, busyStation],
    ['stations', 10, 'This station still has 1 card. Retire or move it first.'],
    ['halls', 1, 'This hall still has 9 stations. Retire them first.']
  ]) {
    await refusal(adminWrite(request, 'DELETE', kind, id), 409, error);
    expect(await lists(request)).toEqual(before);
  }
  await open(page, '#/admin');
  await page.getByTestId('retire-station-3').click();
  await message(page, 'error', busyStation);
  await expect(page.getByTestId('admin-station-row-3').getByText('Active', { exact: true })).toBeVisible();
  await open(page, '#/halls/1');
  await expect(tile(page, 'station', 3).getByTestId('cards-count')).toHaveText('7');
});

test('[ORA-105-5] Retire and restore an empty station and its hall', async ({ request, page }) => {
  const hall = { id: 7, name: 'Auxiliary', icon: null, stations: 0, retired: false };
  await json(adminWrite(request, 'POST', 'halls', null, { name: hall.name }, 'santa'), 201, { hall });
  const station = { id: 25, hallId: 7, hall: hall.name, name: 'Test bench', responsibleId: 1,
    responsible: 'setup technician', cards: 0, workers: 0, retired: false };
  await json(adminWrite(request, 'POST', 'stations', null, { hallId: 7, name: station.name, responsibleId: 1 }, 'santa'), 201, { station });
  await refusal(adminWrite(request, 'DELETE', 'halls', 7), 409, 'This hall still has 1 station. Retire it first.');
  await open(page, '#/halls');
  await expect(tile(page, 'hall', 7).getByTestId('stations-count')).toHaveText('1 station');
  await open(page, '#/admin');
  await page.getByTestId('field-station-hall').selectOption('7');
  await page.getByTestId('retire-station-25').click();
  await message(page, 'banner', 'Station retired.');
  await page.getByTestId('field-station-hall').selectOption('7');
  await expect(page.getByTestId('admin-station-row-25').getByText('Retired', { exact: true })).toBeVisible();
  await json(adminWrite(request, 'DELETE', 'stations', 25), 200, { station: { ...station, retired: true } });
  await refusal(api(request, 'GET', '/api/stations/25'), 404, 'Station not found');
  await refusal(api(request, 'PUT', '/api/stations/25/languages', { languages: [] }), 404, 'Station not found');
  await refusal(adminWrite(request, 'POST', 'stations', null, { hallId: 7, name: station.name }), 409, duplicateStation);
  await open(page, '#/halls/7');
  await expect(page.getByTestId('no-stations')).toHaveText('No stations in this hall yet.');
  await expect(tile(page, 'station', 25)).toHaveCount(0);
  await json(adminWrite(request, 'DELETE', 'halls', 7), 200, { hall: { ...hall, retired: true } });
  await json(api(request, 'GET', '/api/halls'), 200, { halls });
  await refusal(api(request, 'GET', '/api/halls/7'), 404, 'Hall not found');
  await refusal(adminWrite(request, 'POST', 'halls', null, { name: hall.name }), 409, duplicateHall);
  await refusal(adminWrite(request, 'POST', 'stations', null, { hallId: 7, name: 'Other' }), 400, 'Unknown hall');
  await refusal(adminWrite(request, 'PUT', 'stations', 25, { retired: false }), 409, 'Restore its hall first.');
  const retired = await lists(request);
  expect(retired.stations.at(-1)).toEqual({ ...station, retired: true });
  expect(retired.roles[0]).toEqual({ id: 1, name: 'setup technician', stations: 8 });

  await open(page, '#/admin', 'santa');
  await expect(page.getByTestId('nav-admin')).toBeVisible();
  await expect(page.getByTestId('admin-hall-row-7').getByText('Retired', { exact: true })).toBeVisible();
  await page.getByTestId('restore-hall-7').click();
  await message(page, 'banner', 'Hall restored.');
  await page.getByTestId('field-station-hall').selectOption('7');
  await page.getByTestId('restore-station-25').click();
  await message(page, 'banner', 'Station restored.');
  expect((await lists(request)).stations.at(-1)).toEqual(station);
  await open(page, '#/halls/7');
  await expect(tile(page, 'station', 25).getByTestId('station-responsible')).toHaveText('Responsible: setup technician');
});

test('[ORA-105-6] Deny every administration route for unauthorized roles', async ({ request, page }) => {
  const before = await lists(request);
  for (const role of forbiddenRoles) {
    const hall = scopedRoles.includes(role) ? 1 : undefined;
    for (const [kind, create] of [
      ['halls', { name: 'New hall' }], ['stations', { hallId: 1, name: 'New bench' }],
      ['boards', { code: 'TT-01', name: 'New board' }], ['roles', { name: 'bench inspector' }]
    ]) {
      const path = adminPath(kind);
      await forbid(api(request, 'GET', path, undefined, role, hall));
      await forbid(api(request, 'POST', path, create, role, hall));
      await forbid(api(request, 'PUT', path + '/1', { name: 'Edited title' }, role, hall));
      await forbid(api(request, 'DELETE', path + '/1', undefined, role, hall));
      expect(await lists(request)).toEqual(before);
    }
  }
  for (const role of scopedRoles) {
    for (const [hash, root] of [['#/admin', 'page-admin'], ['#/admin/catalogue', 'page-admin-catalogue']]) {
      await open(page, hash, role, 1);
      await expect(page).toHaveURL(/#\/halls\/1$/);
      await expect(tile(page, 'station', 3)).toBeVisible();
      await expect(page.getByTestId(root)).toHaveCount(0);
      await expect(page.getByTestId('nav-admin')).toHaveCount(0);
    }
  }
});

test('[ORA-105-7] Refuse malformed and identifying catalogue inputs without storing them', async ({ request }) => {
  const kinds = [
    ['boards', { code: 'TT-01', name: 'Test' }, 'Board'],
    ['roles', { name: 'bench inspector' }, 'Role']
  ];
  const cases = [
    ['boards', { code: 'TT-01' }, 400, 'Board name is required'],
    ['boards', { name: 'Test' }, 400, 'Board code is required'],
    ['boards', { code: 'EL-01', name: 'Test' }, 409, duplicateBoard],
    ...['el-01', 'EL-1', 'E-01', 'ELECT-01'].map(code => ['boards', { code, name: 'Test' }, 400, boardCodeRule]),
    ...['anna@elf.pl', 'ELF-1001', 'Role 2', 'x'].map(name => ['roles', { name }, 400, roleRule]),
    ['roles', { name: 'SHIFT LEAD' }, 409, 'This role already exists']
  ];
  await rejectedAdminInputs(request, kinds, cases);
  const before = await lists(request);
  const response = await request.post(adminPath('boards'), {
    headers: { ...asRole(admin), 'content-type': 'text/plain' }, data: 'not JSON'
  });
  expect(response.status()).toBe(415);
  expect(await lists(request)).toEqual(before);
});

test('[ORA-105-8] Refuse invalid hall and station changes without storing them', async ({ request }) => {
  await rejectedAdminInputs(request, [
    ['halls', { name: 'New hall' }, 'Hall'],
    ['stations', { hallId: 1, name: 'New bench' }, 'Station']
  ], [
    ['halls', { name: 'New hall', icon: 'zzz' }, 400, 'Unknown icon'],
    ['halls', { name: 'Electronics' }, 409, duplicateHall],
    ['stations', { hallId: 99, name: 'New bench' }, 400, 'Unknown hall'],
    ['stations', { hallId: 1, name: 'New bench', responsibleId: 99 }, 400, 'Unknown responsible role'],
    ['stations', { hallId: 1, name: 'Soldering' }, 409, duplicateStation]
  ]);
  const before = await lists(request);
  await refusal(adminWrite(request, 'PUT', 'stations', 3, { hallId: 2 }), 400, 'Unknown field: hallId');
  await refusal(api(request, 'GET', '/api/admin/stations?hallId=abc'), 400, 'Invalid hall');
  expect(await lists(request)).toEqual(before);
});

async function rejectedAdminInputs(request, kinds, cases) {
  const before = await lists(request);
  for (const [kind, data, status, error] of cases) {
    await refusal(adminWrite(request, 'POST', kind, null, data), status, error);
    expect(await lists(request)).toEqual(before);
  }
  for (const [kind, valid, label] of kinds) {
    for (const [name, error] of [
      [' ', `${label} name is required`],
      ['x'.repeat(61), `${label} name must be at most 60 characters`],
      ['title\u0001here', `${label} name contains characters that are not allowed`]
    ]) {
      const message = label === 'Role' ? error.replace('Role name', 'Role') : error;
      await refusal(adminWrite(request, 'POST', kind, null, { ...valid, name }), 400, message);
    }
    for (const field of ['author', 'actor', 'shift', 'time', 'createdAt', 'workerName']) {
      const extra = { [field]: 'sentinel' };
      await refusal(adminWrite(request, 'POST', kind, null, { ...valid, ...extra }), 400, `Unknown field: ${field}`);
      await refusal(adminWrite(request, 'PUT', kind, 1, { name: valid.name, ...extra }), 400, `Unknown field: ${field}`);
    }
    await refusal(adminWrite(request, 'PUT', kind, 1, {}), 400, 'Nothing to change');
    if (kind !== 'roles') {
      await refusal(adminWrite(request, 'PUT', kind, 1, { retired: true }), 400, 'Use DELETE to retire');
    }
    for (const id of ['abc', 999]) {
      await refusal(adminWrite(request, 'PUT', kind, id, { name: valid.name }), 404, `${label} not found`);
      await refusal(adminWrite(request, 'DELETE', kind, id), 404, `${label} not found`);
    }
    expect(await lists(request)).toEqual(before);
  }
}
