import { existsSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb } from '../helpers.mjs';

const now = '2026-12-15T10:00:00Z';
const santa = asRole('santa');
const soldering = '/api/stations/3/cards';
const cardPath = code => '/api/cards/' + code;
const stationRoute = '#/stations/3/cards';
const cardRoute = code => '#/cards/' + code;
const langs = ['en', 'pl', 'uk'];
const forbidden = [
  ['board changer', asRole('board-changer')],
  ['anyone', asRole('anyone')],
  ['missing role', {}],
  ['hall responsible from another hall', asRole('hall-responsible', { hall: 2 })],
  ['station responsible from another hall', asRole('station-responsible', { hall: 2 })],
];
const polishTitle = 'Lutowanie złącza';
const polishSteps = [
  'Sprawdź oznaczenie płytki: rev D ma dwie kropki',
  'Sprawdź orientację złącza: klucz po lewej',
  'Porównaj wynik ze wzorem',
];
const oldText = {
  en: ['Solder the connector', 'Check the EL-01 (Controller) marking', 'Solder the connector: follow the sample',
    "Compare the result with the sample. If it differs, call the station's responsible"],
  pl: [polishTitle, 'Sprawdź oznaczenie EL-01', 'Lutowanie złącza: zgodnie ze wzorem',
    'Porównaj wynik ze wzorem. Jeśli się różni, wezwij odpowiedzialnego'],
  uk: ["Паяння роз'єму", 'Звір маркування плати EL-01', "Паяння роз'єму: дій як на зразку",
    'Звір результат зі зразком. Не збігається — клич відповідального'],
};
const fallbackTitle = 'Check the packaging';
const fallbackSteps = [
  'Check the EL-05 (Sensor board) marking', 'Check the packaging: follow the sample',
  "Compare the result with the sample. If it differs, call the station's responsible",
];
const groups = [
  ['EL-01', 'Controller', ['K-014', 'K-015']],
  ['EL-02', 'Power', ['K-021']],
  ['EL-03', 'Glowbot panel', ['K-112', 'K-113', 'K-114', 'K-115']],
];
const events = {
  current: 'Current (paper in place)',
  needs_update: 'Board changed, STOP card hangs',
  needs_replacement: 'New revision, paper waiting to be replaced',
};
const machine = 'Machine translation of the English. Not checked by a person.';
const untranslated = 'Printing is not available: this language has no stored translation of the card.';
const outOfDate = 'Printing is not available: first update the card for the new board.';
const emptyEnglish = 'The English instruction cannot be empty.';
const countError = n => 'Every language must have as many steps as the English (' + n + ').';
const steps = {
  en: ['Check the fixture', 'Align the terminal', 'Check the fit', 'Set aside the sample'],
  pl: ['Sprawdź uchwyt', 'Ustaw zacisk', 'Sprawdź dopasowanie', 'Odłóż próbkę'],
  uk: ['Перевір тримач', 'Вирівняй клему', 'Перевір посадку', 'Відклади зразок'],
};
const lines = n => Object.fromEntries(langs.map(lang => [lang, steps[lang].slice(0, n).join('\n')]));
const newCard = {
  stationId: 3, boardId: 1, titles: { en: 'Check the cable', pl: 'Sprawdź kabel' }, steps: lines(1),
};

test.describe.configure({ mode: 'default', retries: 0 });
test.beforeEach(({ request }) => resetDb(request));

async function api(request, method, path, status = 200, data, headers = santa) {
  const response = await request.fetch(path, { method, headers, data });
  const result = await response.json();
  expect(response.status(), method + ' ' + path + ' → ' + JSON.stringify(result)).toBe(status);
  expectNoActor(result);
  return result;
}

function expectNoActor(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    expect(key).not.toMatch(/author|actor|workerName|shift|user|performedBy|editedBy|printedBy|createdBy|retiredBy|^(time|timestamp|createdAt|updatedAt|retiredAt|editedAt|authorName)$/i);
    expectNoActor(child);
  }
}

async function refused(request, method, path, status, error, data, headers) {
  expect(await api(request, method, path, status, data, headers)).toEqual({ error });
}

const get = (request, path) => api(request, 'GET', path);
const history = (request, code) => get(request, cardPath(code) + '/history');
const revision = (request, code, rev) => get(request, cardPath(code) + '/revisions/' + rev);
const open = (page, hash) => gotoAs(page, 'station-responsible', hash, { hall: 1 });
const save = (request, code, rev, text = lines(3)) => api(request, 'PUT', cardPath(code), 200, {
  revision: rev, steps: text,
});

async function mobile(page) {
  await page.setViewportSize({ width: 375, height: 700 });
}

async function fits(page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
}

async function fillSteps(page, values) {
  for (const [lang, value] of Object.entries(values)) {
    await page.getByTestId('field-steps-' + lang).fill(value);
  }
}

async function snapshot(request, code) {
  const path = cardPath(code);
  const card = await get(request, path);
  const [status, audit, translations, storedRevision] = await Promise.all([
    get(request, path + '/status'), history(request, code),
    Promise.all(card.languages.map(({ code: lang }) => get(request, path + '?language=' + lang))),
    revision(request, code, card.revision),
  ]);
  return { card, status, audit, translations, storedRevision };
}

function historyRow(id, at, revision, status, requestId) {
  return { id, at, revision, status, event: events[status], requestId, request: requestId === null ? null : 'R-' + requestId };
}

test('[ORA-201-1] Group the station cards by board and mark both outdated statuses', async ({ request, page }) => {
  const list = await get(request, soldering);
  expect(list.station).toEqual({ id: 3, name: 'Soldering', hallId: 1, hall: 'Electronics' });
  expect(list.count).toBe(7);
  expect(list.boards.map(({ code, name, cards }) => [code, name, cards.map(card => card.code)])).toEqual(groups);
  const options = list.boardOptions.map(({ code }) => code);
  expect(options).toHaveLength(14);
  expect(options).toEqual([...options].sort());
  expect(options).toContain('WC-01');
  await mobile(page);
  await open(page, stationRoute);
  await expect(page.getByTestId('cards-count')).toHaveText('7');
  const side = page.getByTestId('card-list');
  for (const [board, name, codes] of groups) {
    const group = side.getByTestId('board-group-' + board);
    await expect(group.getByRole('heading', { name: board + ' · ' + name })).toBeVisible();
    for (const code of codes) {
      const row = group.getByTestId('card-row-' + code);
      await expect(row).toHaveAttribute('href', cardRoute(code));
      const bell = row.getByTestId('card-bell-' + code);
      if (code === 'K-015') await expect(bell).toHaveAccessibleName('Replace the paper card');
      else if (code === 'K-021') await expect(bell).toHaveAccessibleName('Needs update');
      else await expect(bell).toHaveCount(0);
    }
  }
  await expect(side.getByTestId(/^card-row-/)).toHaveCount(7);
  await expect(side.getByTestId(/^card-bell-/)).toHaveCount(2);
  await fits(page);
});

test('[ORA-201-2] Open the first card and navigate from the side list', async ({ page }) => {
  await open(page, stationRoute);
  await expect(page.getByTestId('card-title')).toHaveText('Solder the connector');
  await expect(page.getByTestId('card-row-K-014')).toHaveAttribute('aria-current', 'true');
  await page.getByTestId('card-row-K-021').click();
  await expect(page.getByTestId('card-title')).toHaveText('Fit the terminal');
  await expect(page.getByTestId('link-card-history')).toHaveAttribute('href', '#/cards/K-021/history');
  await expect(page.getByTestId('link-leave-note')).toHaveAttribute('href', '#/cards/K-021/note');
});

test('[ORA-201-3] Reject another station’s card in the station route and missing records', async ({ request, page }) => {
  await open(page, stationRoute + '?card=K-100');
  await expect(page.getByTestId('card-not-found').getByRole('heading')).toHaveText('Not found');
  await refused(request, 'GET', '/api/cards/K-999', 404, 'Card not found');
  await refused(request, 'GET', '/api/stations/999/cards', 404, 'Station not found');
});

test('[ORA-201-4] Enforce hall scope and role permissions on every E2 endpoint', async ({ request, page }) => {
  const routes = [
    ['GET', soldering], ['GET', '/api/cards/K-014'], ['GET', '/api/cards/K-021/status'],
    ['GET', '/api/cards/K-014/history'], ['GET', '/api/cards/K-014/revisions/1'],
    ['POST', '/api/cards/K-014/print', {}], ['PUT', '/api/cards/K-021', { revision: 1, steps: lines(3) }],
    ['POST', '/api/cards', newCard], ['POST', '/api/cards/K-021/retire', {}],
  ];
  const before = await snapshot(request, 'K-021');
  const list = await get(request, soldering);
  for (const [label, headers] of forbidden) {
    await test.step(label, async () => {
      for (const [method, path, data] of routes) {
        await refused(request, method, path, 403, 'Forbidden', data, headers);
      }
    });
  }
  expect(await snapshot(request, 'K-021')).toEqual(before);
  expect(await get(request, soldering)).toEqual(list);
  await api(request, 'GET', soldering, 200, undefined, asRole('halls-admin'));
  await api(request, 'GET', '/api/cards/K-021/status', 200, undefined, asRole('hall-responsible', { hall: 1 }));
  await gotoAs(page, 'station-responsible', stationRoute, { hall: 2 });
  // Integration-only: the redirect target is E1's hall page, absent on the E2 branch.
  if (existsSync(new URL('../../app/ui/register-halls.page.mjs', import.meta.url))) {
    await expect(page).not.toHaveURL(/#\/stations\/3\/cards$/);
  }
  await expect(page.getByTestId('card-row-K-014')).toHaveCount(0);
});

test('[ORA-202-1] Show exactly three language tabs and switch to numbered Polish text', async ({ request, page }) => {
  await open(page, cardRoute('K-014'));
  const tabs = page.getByTestId('language-tabs');
  await expect(tabs.getByRole('tab')).toHaveText(['English', 'Polski', 'Українська']);
  await tabs.getByTestId('language-tab-pl').click();
  await expect(tabs.getByTestId('language-tab-pl')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('card-title')).toHaveText(polishTitle);
  await expect(page.getByTestId('card-meta')).toHaveText('K-014 · EL-01 Controller · Revision 2');
  await expect(page.getByTestId('status-current')).toHaveText('Current');
  await expect(page.getByTestId('card-steps').locator('li')).toHaveText(polishSteps);
  expect(await get(request, '/api/cards/K-014?language=pl')).toEqual({
    code: 'K-014', title: 'Solder the connector', revision: 2, status: 'current',
    board: { id: 1, code: 'EL-01', name: 'Controller' },
    station: { id: 3, name: 'Soldering', hallId: 1, hall: 'Electronics' },
    languages: [{ code: 'en', name: 'English' }, { code: 'pl', name: 'Polski' }, { code: 'uk', name: 'Українська' }],
    language: 'pl', text: { title: polishTitle, steps: polishSteps, stored: true, machineTranslation: false, label: null },
  });
});

test('[ORA-202-2] Fall back to English for a language the station does not offer', async ({ request, page }) => {
  await open(page, cardRoute('K-014') + '?language=fr');
  await expect(page.getByTestId('language-tab-en')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('card-title')).toHaveText('Solder the connector');
  for (const language of ['fr', 'not-a-language']) {
    const card = await get(request, '/api/cards/K-014?language=' + language);
    expect(card.language).toBe('en');
    expect(card.text.steps[0]).toBe('Check the board marking: rev D has two dots');
  }
});

test('[ORA-202-3] Label the English copy when a station language has no stored translation', async ({ request, page }) => {
  const french = await get(request, '/api/cards/K-100?language=fr');
  expect(french.languages.map(item => item.code)).toEqual([...langs, 'fr']);
  expect(french.text).toEqual({ title: fallbackTitle, steps: fallbackSteps, stored: false, machineTranslation: true, label: machine });
  await open(page, cardRoute('K-100') + '?language=fr');
  await expect(page.getByTestId('language-tab-fr')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('machine-translation-label')).toHaveText(machine);
  await expect(page.getByTestId('card-title')).toHaveText(fallbackTitle);
  await expect(page.getByTestId('card-steps').locator('li')).toHaveText(fallbackSteps);
  await page.getByTestId('language-tab-pl').click();
  await expect(page.getByTestId('card-title')).toHaveText('Kontrola opakowania');
  await expect(page.getByTestId('machine-translation-label')).toHaveCount(0);
});

test('[ORA-203-1] Save an update through the form and append one request-linked history row', async ({ request, page }) => {
  await freezeClock(request, now);
  const prior = await history(request, 'K-021');
  await mobile(page);
  await open(page, cardRoute('K-021'));
  await page.getByTestId('edit-card').click();
  await expect(page.getByTestId('edit-heading')).toHaveText('Edit K-021 · Fit the terminal');
  await expect(page.getByTestId('edit-hint')).toHaveText('New revision: 2. One step per line.');
  await expect(page.getByTestId('save-card')).toHaveText('Save revision 2');
  await fits(page);
  await fillSteps(page, lines(3));
  await page.getByTestId('save-card').click();
  await expect(page.getByTestId('status-needs-replacement')).toBeVisible();
  await expect(page.getByTestId('card-meta')).toHaveText('K-021 · EL-02 Power · Revision 2');
  for (const lang of langs) {
    const updated = await get(request, '/api/cards/K-021?language=' + lang);
    expect(updated.text).toMatchObject({ stored: true, steps: steps[lang].slice(0, 3) });
  }
  const saved = await history(request, 'K-021');
  expect(saved.rows[0]).toEqual(historyRow(expect.any(Number), now, 2, 'needs_replacement', 2));
  expect(saved.rows.slice(1)).toEqual(prior.rows);
  const stored = await revision(request, 'K-021', 2);
  expect(stored.savedAt).toBe(now);
  expect(stored.languages.map(item => [item.code, item.steps])).toEqual(langs.map(lang => [lang, steps[lang].slice(0, 3)]));
});

test('[ORA-203-2] Trim padded lines and ignore blanks before counting or persisting', async ({ request }) => {
  const input = {
    ...lines(4), pl: ['  ' + steps.pl[0] + '  ', '', steps.pl[1], '   ', steps.pl[2], steps.pl[3]].join('\r\n'),
  };
  expect(await save(request, 'K-021', 1, input)).toEqual({
    code: 'K-021', revision: 2, status: 'needs_replacement', stepCount: 4,
  });
  const stored = await revision(request, 'K-021', 2);
  expect(stored.languages.map(item => [item.code, item.steps])).toEqual(langs.map(lang => [lang, steps[lang]]));
});

for (const [index, code] of ['K-014', 'K-015'].entries()) {
  test('[ORA-203-' + (index + 3) + '] Save ' + code + ' without attaching a request and keep revision 2', async ({ request }) => {
    await freezeClock(request, now);
    const old = await revision(request, code, 2);
    const audit = await history(request, code);
    expect(await save(request, code, 2)).toEqual({ code, revision: 3, status: 'needs_replacement', stepCount: 3 });
    const updated = await history(request, code);
    expect(updated.rows[0]).toEqual(historyRow(expect.any(Number), now, 3, 'needs_replacement', null));
    expect(updated.rows.slice(1)).toEqual(audit.rows);
    expect(await revision(request, code, 2)).toEqual({ ...old, currentRevision: 3, isCurrent: false });
  });
}

for (const [index, title, input, message] of [
  [1, 'blank English', { ...lines(4), en: ' \r\n  ' }, emptyEnglish],
  [2, 'four English steps and three Polish steps', { ...lines(4), pl: lines(3).pl }, countError(4)],
]) {
  test('[ORA-204-' + index + '] Refuse ' + title + ' without saving anything', async ({ request, page }) => {
    const before = await snapshot(request, 'K-021');
    await refused(request, 'PUT', '/api/cards/K-021', 400, message, { revision: 1, steps: input });
    await open(page, cardRoute('K-021') + '/edit');
    await fillSteps(page, input);
    await page.getByTestId('save-card').click();
    await expect(page.getByTestId('form-error-steps')).toHaveText(message);
    expect(await snapshot(request, 'K-021')).toEqual(before);
    await refused(request, 'GET', '/api/cards/K-021/revisions/2', 404, 'Revision not found');
  });
}

test('[ORA-204-3] Require the missing French translation and never prefill it with English', async ({ request, page }) => {
  const before = await snapshot(request, 'K-100');
  await open(page, cardRoute('K-100') + '/edit');
  await expect(page.getByTestId('field-steps-fr')).toHaveValue('');
  await expect(page.getByTestId('field-note-fr')).toHaveText('No translation stored yet: write it here.');
  await refused(request, 'PUT', '/api/cards/K-100', 400, countError(3), { revision: 1, steps: lines(3) });
  expect(await snapshot(request, 'K-100')).toEqual(before);
  const fr = 'Vérifier la fixation\nAligner la borne\nVérifier le montage';
  await save(request, 'K-100', 1, { ...lines(3), fr });
  expect((await get(request, '/api/cards/K-100?language=fr')).text).toMatchObject({
    stored: true, machineTranslation: false, steps: fr.split('\n'),
  });
});

test('[ORA-204-4] Reject stale revisions, unsupported languages and malformed or oversized edits', async ({ request }) => {
  const path = '/api/cards/K-014';
  const valid = { revision: 2, steps: lines(3) };
  await save(request, 'K-014', 2);
  const before = await snapshot(request, 'K-014');
  await refused(request, 'PUT', path, 409, 'This card changed while you were editing. Reload it and try again.', valid);
  const longCard = Array(31).fill('Check the sample').join('\n');
  for (const [data, error] of [
    [{ steps: valid.steps }, 'Send the revision you are editing.'],
    [{ revision: 3, steps: [] }, 'Send the steps for every language.'],
    [{ revision: 3, steps: { ...lines(3), de: 'Prüfen' } }, 'de is not a language of this station.'],
    [{ revision: 3, steps: { ...lines(3), en: 'a'.repeat(301) } }, 'A step can have at most 300 characters.'],
    [{ revision: 3, steps: { en: longCard, pl: longCard, uk: longCard } }, 'A card can have at most 30 steps.'],
  ]) await refused(request, 'PUT', path, 400, error, data);
  expect(await snapshot(request, 'K-014')).toEqual(before);
  await refused(request, 'GET', path + '/revisions/4', 404, 'Revision not found');
});

async function watchPrint(page) {
  await page.addInitScript(() => {
    window.__oraclePrintCalls = 0;
    window.print = () => { window.__oraclePrintCalls += 1; };
  });
}

test('[ORA-205-1] Print one selected-language sheet using the server clock and leave card state intact', async ({ request, page }) => {
  await freezeClock(request, now);
  const before = await snapshot(request, 'K-014');
  await watchPrint(page);
  await open(page, cardRoute('K-014') + '?language=pl');
  const area = page.getByTestId('print-area');
  await expect(area).toBeEmpty();
  await page.getByTestId('print-card').click();
  await expect(area.locator(':scope > *')).toHaveCount(1);
  const sheet = area.getByTestId('print-sheet');
  await expect(sheet.getByTestId('print-title')).toHaveText(polishTitle);
  await expect(sheet.getByTestId('print-steps').locator('li')).toHaveText(polishSteps);
  await expect(sheet.getByTestId('print-line')).toHaveText('K-014 · EL-01 · Soldering · Revision 2');
  await expect(sheet.getByTestId('print-printed')).toHaveText('Printed 2026-12-15 10:00');
  await expect(sheet.getByTestId('print-takedown')).toContainText('Take the old card down and throw it away');
  await expect(area.locator('img')).toHaveCount(0);
  expect(await page.evaluate(() => window.__oraclePrintCalls)).toBe(1);
  expect(await api(request, 'POST', '/api/cards/K-014/print', 200, { language: 'pl' })).toEqual({
    code: 'K-014', language: 'pl', title: polishTitle, steps: polishSteps, board: 'EL-01',
    station: 'Soldering', revision: 2, printedAt: now,
  });
  for (const data of [undefined, { language: 'fr' }]) {
    expect((await api(request, 'POST', '/api/cards/K-014/print', 200, data)).language).toBe('en');
  }
  expect(await snapshot(request, 'K-014')).toEqual(before);
  const pending = await snapshot(request, 'K-015');
  await api(request, 'POST', '/api/cards/K-015/print');
  expect(await snapshot(request, 'K-015')).toEqual(pending);
});

test('[ORA-205-2] Keep only one card visible in print media at the specified sizes', async ({ page }) => {
  await watchPrint(page);
  await open(page, cardRoute('K-014'));
  await page.getByTestId('print-card').click();
  const sheet = page.getByTestId('print-sheet');
  await expect(sheet).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(sheet).toBeVisible();
  await expect(page.getByTestId('card-title')).toBeHidden();
  await expect(page.locator('.print-area')).toHaveCount(1);
  const size = await sheet.evaluate(el => ({
    width: el.getBoundingClientRect().width, border: parseFloat(getComputedStyle(el).borderTopWidth),
  }));
  expect(size.width).toBeLessThanOrEqual(567);
  expect(size.border).toBeCloseTo(4, 1);
  const fontSize = el => parseFloat(getComputedStyle(el).fontSize);
  expect(await sheet.getByTestId('print-title').evaluate(fontSize)).toBeGreaterThanOrEqual(29.3);
  const items = sheet.getByTestId('print-steps').locator('li');
  await expect(items).toHaveCount(3);
  for (const item of await items.all()) expect(await item.evaluate(fontSize)).toBeGreaterThanOrEqual(21.3);
});

test('[ORA-206-1] Disable printing and show the reason for a stopped card', async ({ page }) => {
  await watchPrint(page);
  await open(page, cardRoute('K-116'));
  await expect(page.getByTestId('print-blocked-reason')).toHaveText(outOfDate);
  await expect(page.getByTestId('print-card')).toBeDisabled();
  await expect(page.getByTestId('print-area')).toBeEmpty();
  expect(await page.evaluate(() => window.__oraclePrintCalls)).toBe(0);
});

test('[ORA-206-2] Refuse direct printing for stopped and unstored-language cards without recording a change', async ({ page, request }) => {
  for (const [code, data, error] of [['K-116', undefined, outOfDate], ['K-100', { language: 'fr' }, untranslated]]) {
    const before = await snapshot(request, code);
    await refused(request, 'POST', cardPath(code) + '/print', 409, error, data);
    expect(await snapshot(request, code)).toEqual(before);
  }
  await open(page, cardRoute('K-100') + '?language=fr');
  await expect(page.getByTestId('print-blocked-reason')).toHaveText(untranslated);
  await expect(page.getByTestId('print-card')).toBeDisabled();
  await expect(page.getByTestId('print-area')).toBeEmpty();
  await expect(page.getByTestId('language-tab-en')).toBeVisible();
  await page.getByTestId('language-tab-en').click();
  await expect(page.getByTestId('print-card')).toBeEnabled();
});

test('[ORA-207-1] Explain the STOP card with the board, request and update action', async ({ request, page }) => {
  const reason = 'Different power terminal from the supplier, fixed from the top.';
  expect(await get(request, '/api/cards/K-021/status')).toEqual({
    code: 'K-021', status: 'needs_update', revision: 1, board: { code: 'EL-02', name: 'Power' },
    request: { id: 2, code: 'R-2', reason }, sampleImage: '/static/sample.svg',
  });
  await mobile(page);
  await open(page, cardRoute('K-021'));
  await expect(page.getByTestId('status-needs-update')).toHaveText('Needs update');
  await expect(page.getByTestId('notice-needs-update')).toContainText('The board changed: a STOP card hangs at the positions');
  await expect(page.getByTestId('notice-request')).toHaveText('Board EL-02, request R-2: ' + reason);
  await expect(page.getByTestId('edit-card')).toHaveText('Update card');
  await expect(page.getByTestId('edit-card')).toHaveAttribute('href', '#/cards/K-021/edit');
  await expect(page.getByTestId('confirm-form')).toHaveCount(0);
  await fits(page);
});

test('[ORA-207-2] Offer paper confirmation only while waiting for replacement', async ({ request, page }) => {
  expect((await get(request, '/api/cards/K-015/status')).request.code).toBe('R-1');
  expect((await get(request, '/api/cards/K-014/status')).request).toBeNull();
  await open(page, cardRoute('K-015'));
  await expect(page.getByTestId('notice-needs-replacement')).toContainText('Print revision 2 and replace the paper card');
  const form = page.getByTestId('confirm-form');
  await expect(form.getByTestId('field-stop-card-down')).not.toBeChecked();
  await expect(form.getByTestId('confirm-replacement')).toHaveText('Confirm replacement');
  await expect(page.getByTestId('edit-card')).toHaveText('Edit');
  await open(page, cardRoute('K-014'));
  await expect(page.getByTestId('edit-card')).toHaveText('Edit');
  await expect(page.getByTestId(/^notice-needs-/)).toHaveCount(0);
  await expect(form).toHaveCount(0);
});

for (const [index, code, sample] of [[1, 'K-014', '/static/sample.svg'], [2, 'K-105', null]]) {
  test('[ORA-208-' + index + '] Show the ' + (sample ? 'card’s sample beside its instructions' : 'missing-sample placeholder'), async ({ request, page }) => {
    expect((await get(request, cardPath(code) + '/status')).sampleImage).toBe(sample);
    await open(page, cardRoute(code));
    const body = page.getByTestId('card-body');
    await expect(body.getByTestId('card-steps')).toBeVisible();
    const panel = body.getByTestId('card-sample');
    if (sample) {
      const image = panel.getByTestId('sample-image');
      await expect(image).toBeVisible();
      await expect(image).toHaveAttribute('src', /\/static\/sample\.svg$/);
      await expect(image).toHaveAccessibleName('Sample picture of the finished card');
      await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    } else {
      await expect(panel.getByTestId('sample-placeholder')).toHaveText('No sample picture for this card.');
      await expect(panel.getByTestId('sample-image')).toHaveCount(0);
    }
  });
}

test('[ORA-209-1] Create a revision-one card with a new code, bell, stored translations and history', async ({ request, page }) => {
  await freezeClock(request, now);
  await mobile(page);
  await open(page, stationRoute);
  await page.getByTestId('new-card').click();
  await expect(page.getByTestId('new-card-heading')).toHaveText('New card at Soldering');
  await fits(page);
  await page.getByTestId('field-board').selectOption('1');
  for (const [lang, title] of Object.entries(newCard.titles)) {
    await page.getByTestId('field-title-' + lang).fill(title);
  }
  await fillSteps(page, newCard.steps);
  await page.getByTestId('save-new-card').click();
  await expect(page.getByTestId('card-meta')).toHaveText('K-162 · EL-01 Controller · Revision 1');
  await expect(page.getByTestId('status-needs-replacement')).toBeVisible();
  await expect(page.getByTestId('cards-count')).toHaveText('8');
  await expect(page.getByTestId('board-group-EL-01').getByTestId('card-row-K-162').getByTestId('card-bell-K-162')).toBeVisible();
  const created = await revision(request, 'K-162', 1);
  expect(created).toMatchObject({ isCurrent: true, savedAt: now, retired: false });
  expect(created.languages.map(item => [item.code, item.title, item.steps])).toEqual(
    langs.map(lang => [lang, newCard.titles[lang] ?? newCard.titles.en, steps[lang].slice(0, 1)]),
  );
  expect((await history(request, 'K-162')).rows).toEqual([
    historyRow(expect.any(Number), now, 1, 'needs_replacement', null),
  ]);
  expect((await get(request, soldering)).boards[0].cards.map(item => item.code)).toEqual(['K-014', 'K-015', 'K-162']);
  await api(request, 'POST', '/api/cards/K-162/retire');
  expect(await api(request, 'POST', '/api/cards', 201, newCard)).toEqual({
    code: 'K-163', revision: 1, status: 'needs_replacement',
  });
});

test('[ORA-209-2] Cancel retirement, then retire the only card and preserve its history and text', async ({ request, page }) => {
  const prior = await history(request, 'K-148');
  const stored = await revision(request, 'K-148', 1);
  await gotoAs(page, 'hall-responsible', cardRoute('K-148'), { hall: 2 });
  await page.getByTestId('retire-card').click();
  await expect(page.getByTestId('retire-confirm')).toContainText('Retire this card? It leaves every list and bell. Its history is kept.');
  await page.getByTestId('retire-card-cancel').click();
  await expect(page.getByTestId('retire-confirm')).toBeHidden();
  expect((await get(request, '/api/stations/12/cards')).count).toBe(1);
  await page.getByTestId('retire-card').click();
  await page.getByTestId('retire-card-confirm').click();
  await expect(page.getByTestId('empty-cards')).toHaveText('This station has no cards yet.');
  await expect(page.getByTestId('new-card')).toBeVisible();
  expect(await get(request, '/api/stations/12/cards')).toMatchObject({ count: 0, boards: [] });
  await refused(request, 'GET', '/api/cards/K-148', 404, 'Card not found');
  await refused(request, 'POST', '/api/cards/K-148/retire', 404, 'Card not found');
  expect(await history(request, 'K-148')).toEqual({ ...prior, retired: true });
  expect(await revision(request, 'K-148', 1)).toEqual({ ...stored, retired: true });
  const stopped = await history(request, 'K-021');
  expect(await api(request, 'POST', '/api/cards/K-021/retire')).toEqual({ code: 'K-021', retired: true });
  await open(page, stationRoute);
  await expect(page.getByTestId('cards-count')).toHaveText('6');
  await expect(page.getByTestId('card-row-K-021')).toHaveCount(0);
  await expect(page.getByTestId('card-bell-K-021')).toHaveCount(0);
  expect(await history(request, 'K-021')).toEqual({ ...stopped, retired: true });
});

test('[ORA-209-3] Reject invalid creations and leave the station inventory unchanged', async ({ request }) => {
  const prior = await get(request, soldering);
  for (const [overrides, status, error] of [
    [{ titles: { pl: 'Tytuł' } }, 400, 'The English title cannot be empty.'],
    [{ titles: { en: 'a'.repeat(121) } }, 400, 'A title can have at most 120 characters.'],
    [{ boardId: 9999 }, 400, 'Choose a board for the card.'],
    [{ stationId: 999 }, 404, 'Station not found'],
    [{ code: 'K-901' }, 400, 'Unknown field: code.'],
    [{ titles: { en: 'Cable', de: 'Kabel' } }, 400, 'de is not a language of this station.'],
    [{ steps: { ...lines(1), en: '' } }, 400, emptyEnglish],
    [{ steps: { ...lines(2), pl: lines(1).pl } }, 400, countError(2)],
  ]) await refused(request, 'POST', '/api/cards', status, error, { ...newCard, ...overrides });
  expect(await get(request, soldering)).toEqual(prior);
  await refused(request, 'GET', '/api/cards/K-162/history', 404, 'Card not found');
});

test('[ORA-209-4] Refuse identifying fields at every write boundary and keep card data unchanged', async ({ request }) => {
  const prior = await snapshot(request, 'K-014');
  const list = await get(request, soldering);
  for (const [method, path, body] of [
    ['PUT', '/api/cards/K-014', { revision: 2, steps: lines(3) }],
    ['POST', '/api/cards', newCard], ['POST', '/api/cards/K-014/retire', {}], ['POST', '/api/cards/K-014/print', {}],
  ]) {
    for (const field of ['name', 'author', 'shift', 'time']) {
      await refused(request, method, path, 400, 'Unknown field: ' + field + '.', { ...body, [field]: 'oracle-marker' });
    }
  }
  await refused(request, 'POST', '/api/cards/K-014/print', 400, 'language must be a language code.', { language: 5 });
  expect(await snapshot(request, 'K-014')).toEqual(prior);
  expect(await get(request, soldering)).toEqual(list);
  await refused(request, 'GET', '/api/cards/K-162/history', 404, 'Card not found');
});

test('[ORA-210-1] Return the full seeded status sequence newest first with event times and requests', async ({ request }) => {
  expect(await history(request, 'K-014')).toEqual({
    code: 'K-014', title: 'Solder the connector', retired: false, rows: [
      historyRow(74, '2026-12-11T13:40:00Z', 2, 'current', 1),
      historyRow(73, '2026-12-11T09:15:00Z', 2, 'needs_replacement', 1),
      historyRow(66, '2026-12-10T08:30:00Z', 1, 'needs_update', 1),
      historyRow(13, '2026-09-20T10:00:00Z', 1, 'current', null),
    ],
  });
});

test('[ORA-210-2] Expose no history mutation methods and keep every row intact', async ({ request }) => {
  const before = await history(request, 'K-014');
  for (const method of ['PUT', 'PATCH', 'DELETE', 'POST']) {
    await refused(request, method, '/api/cards/K-014/history', 404, 'Not found', { id: 74, revision: 9 });
  }
  expect(await history(request, 'K-014')).toEqual(before);
});

for (const [row, status, rev, when, ref] of [
  [0, 'needs_replacement', 2, '2026-12-12 10:05', 'R-1'],
  [1, 'needs_update', 1, '2026-12-10 08:30', 'R-1'],
  [2, 'current', 1, '2026-09-20 10:00', '—'],
]) {
  test('[ORA-211-' + (row + 1) + '] Show the history label and details for ' + status, async ({ page }) => {
    if (row === 0) await mobile(page);
    await open(page, cardRoute('K-015') + '/history');
    await expect(page.getByTestId('history-heading')).toHaveText('Change history of K-015');
    await expect(page.getByTestId('history-table').getByRole('columnheader')).toHaveText(['When', 'Revision', 'Event', 'Request']);
    const entry = page.getByTestId('history-row-' + row);
    await expect(entry.getByTestId('history-event-' + row)).toHaveText(events[status]);
    await expect(entry.getByTestId('history-when-' + row)).toHaveText(when);
    await expect(entry.getByTestId('history-request-' + row)).toHaveText(ref);
    const link = entry.getByTestId('history-revision-link-' + row);
    await expect(link).toHaveText(String(rev));
    await expect(link).toHaveAttribute('href', '#/cards/K-015/revisions/' + rev);
    if (row === 0) await fits(page);
  });
}

test('[ORA-212-1] Open revision 1 from its history row and show all original languages', async ({ request, page }) => {
  const old = await revision(request, 'K-014', 1);
  expect(old).toMatchObject({
    code: 'K-014', retired: false, revision: 1, currentRevision: 2, isCurrent: false, savedAt: '2026-09-20T10:00:00Z',
  });
  expect(old.languages.map(({ code, title, steps }) => [code, title, ...steps])).toEqual(
    langs.map(lang => [lang, ...oldText[lang]]),
  );
  await mobile(page);
  await open(page, cardRoute('K-014') + '/history');
  await page.getByTestId('history-revision-link-3').click();
  await expect(page.getByTestId('revision-heading')).toHaveText('Revision 1 of K-014');
  await expect(page.getByTestId('revision-old-note')).toHaveText('An older revision. The current one is revision 2.');
  await expect(page.getByTestId('revision-saved')).toHaveText('Saved 2026-09-20 10:00');
  for (const lang of langs) {
    const section = page.getByTestId('revision-language-' + lang);
    const [title, ...instructions] = oldText[lang];
    await expect(section.getByTestId('revision-title-' + lang)).toHaveText(title);
    await expect(section.getByTestId('revision-steps-' + lang).locator('li')).toHaveText(instructions);
  }
  await fits(page);
  await open(page, cardRoute('K-014') + '/revisions/2');
  await expect(page.getByTestId('revision-current-note')).toHaveText('This is the current revision.');
  for (const rev of ['3', '0', 'abc']) {
    await refused(request, 'GET', '/api/cards/K-014/revisions/' + rev, 404, 'Revision not found');
  }
  await open(page, cardRoute('K-014') + '/revisions/3');
  await expect(page.getByTestId('card-not-found')).toContainText('There is no such revision.');
});
