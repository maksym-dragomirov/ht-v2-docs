import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb } from '../helpers.mjs';

test.describe.configure({ mode: 'default', retries: 0 });
test.beforeEach(({ request }) => resetDb(request));

const soldering = 3;
const testing = 7;
const cutting = 10;
const lathe = 11;
const card = 'K-014';
const safeText = 'The connector jig wobbles when pressed.';
const combinedTime = 'at 14:30 on the night shift the guard closes badly';
const messages = {
  ok: 'Note left. Thank you.',
  short: 'Describe briefly what happened (a few words at least).',
  long: 'The note is too long (1000 characters at most).',
  time: 'Do not give a time or a shift: the note must be anonymous.',
  name: 'Do not name a person: the note must be anonymous.',
  extra: 'Only the note text is accepted.',
  small: 'Notes are not offered at this station: with so few people a note could point to one of them.',
  unassigned: 'No responsible assigned. Nobody reads these notes.',
};

const testingSeedNote = {
  id: 2, code: 'K-136', title: 'Where rejects go', month: '2026-12',
  text: 'The reject tray was moved. The card shows the old place, and a board nearly went in with the good ones.',
  handled: false,
};
const latheSeedNote = {
  id: 3, code: 'K-146', title: 'Guard check', month: '2026-11',
  text: 'The guard closes differently from the card: you have to press until it clicks.',
  handled: false,
};

const offerPath = code => '/api/notes/offer/' + code;
const leavePath = code => '/api/cards/' + code + '/notes';
const listPath = station => '/api/stations/' + station + '/notes';
const handlePath = id => '/api/notes/' + id + '/dealt-with';
const leaveHash = code => '#/cards/' + code + '/note';
const listHash = station => '#/stations/' + station + '/notes';

async function expectJson(response, status, body) {
  expect(response.status(), response.url()).toBe(status);
  expect(await response.json()).toEqual(body);
}

async function listNotes(request, station) {
  const response = await request.get(listPath(station), { headers: asRole('santa') });
  expect(response.status(), response.url()).toBe(200);
  return response.json();
}

async function leaveNote(request, code, text, headers = asRole('anyone')) {
  const response = await request.post(leavePath(code), { data: { text }, headers });
  await expectJson(response, 201, { ok: true, message: messages.ok });
  expect(response.headers()).not.toHaveProperty('set-cookie');
}

async function refuseNote(request, body, error) {
  const before = await listNotes(request, soldering);
  const response = await request.post(leavePath(card), { data: body, headers: asRole('anyone') });
  await expectJson(response, 400, { error });
  expect(await listNotes(request, soldering)).toEqual(before);
}

async function markDealtWith(request, id, headers = asRole('santa')) {
  const response = await request.post(handlePath(id), { data: {}, headers });
  await expectJson(response, 200, { id, handled: true });
}

async function expectNoPageOverflow(page) {
  await expect.poll(() => page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  })).toBeLessThanOrEqual(0);
}

test('[ORA-501-1] Anonymous submission stores the trimmed note and frozen UTC month', async ({ request }) => {
  const headers = {};
  const before = await listNotes(request, soldering);
  expect(before.notes.map(note => note.id)).toEqual([1]);
  await freezeClock(request, '2027-01-31T23:59:59Z');
  await leaveNote(request, card, '  ' + safeText + '  ', headers);
  await freezeClock(request, '2027-02-01T00:00:00Z');
  const secondText = 'The inspection fixture fails to lock.';
  await leaveNote(request, 'K-015', secondText, headers);
  const after = await listNotes(request, soldering);
  expect(after).toEqual({
    ...before,
    openCount: 3,
    notes: [
      { id: expect.any(Number), code: 'K-015', title: 'Inspect the joints', month: '2027-02', text: secondText, handled: false },
      { id: expect.any(Number), code: card, title: 'Solder the connector', month: '2027-01', text: safeText, handled: false },
      ...before.notes,
    ],
  });
  expect(new Set(after.notes.map(note => note.id)).size).toBe(3);
  expect((await listNotes(request, testing)).notes).toEqual([testingSeedNote]);
});

test('[ORA-501-2] Halls administrators can leave an anonymous note at 375 px without persisting form state', async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const before = await listNotes(request, soldering);
  await gotoAs(page, 'anyone', leaveHash(card));
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByTestId('note-form')).toHaveCount(0);
  await gotoAs(page, 'halls-admin', leaveHash(card));
  await expect(page.getByTestId('note-card-title')).toHaveText('K-014 · Solder the connector');
  await expect(page.getByTestId('note-privacy')).toHaveText(
    'No name. The note keeps only the card and the month: no shift, no time, nothing about who wrote it. ' +
    'Only the setup technician reads it, to fix the card.',
  );
  await expect(page.getByTestId('link-back-card')).toHaveAttribute('href', '#/cards/' + card);
  await expect(page.getByTestId('nav-note-leave')).toHaveCount(0);
  const field = page.getByTestId('field-text');
  const url = page.url();
  const storage = () => page.evaluate(() => ({ session: { ...sessionStorage }, local: { ...localStorage } }));
  // The role is set by gotoAs. Compare form activity against that established state.
  const storedState = await storage();
  await field.fill('The unused draft should disappear on reload.');
  expect(await storage()).toEqual(storedState);
  await page.reload();
  await expect(field).toHaveValue('');
  await expect(page).toHaveURL(url);
  const formState = await storage();
  await field.fill(safeText);
  await expectNoPageOverflow(page);
  const posted = page.waitForResponse(response => (
    new URL(response.url()).pathname === leavePath(card) && response.request().method() === 'POST'
  ));
  await page.getByTestId('leave-note').click();
  const response = await posted;
  expect(response.request().postDataJSON()).toEqual({ text: safeText });
  await expectJson(response, 201, { ok: true, message: messages.ok });
  await expect(page.getByTestId('banner')).toHaveText(messages.ok);
  await expect(field).toHaveValue('');
  await expect(page.getByTestId('form-error-text')).toHaveCount(0);
  await expect(page).toHaveURL(url);
  expect(await storage()).toEqual(formState);
  expect(formState).toEqual(storedState);
  const after = await listNotes(request, soldering);
  expect(after.notes).toEqual([
    { id: expect.any(Number), code: card, title: 'Solder the connector', month: '2026-12', text: safeText, handled: false },
    ...before.notes,
  ]);
  expect(after.openCount).toBe(2);
});

const readerRoles = [
  ['santa', undefined],
  ['halls-admin', undefined],
  ['hall-responsible', 1],
  ['station-responsible', 1],
];
const otherHallRoles = [
  ['hall-responsible', 2],
  ['station-responsible', 2],
];

test('[ORA-501-3] The offer exposes only the printed card context to permitted senders', async ({ request }) => {
  for (const [role, hall] of [...readerRoles, ['anyone', undefined]]) {
    await test.step(role, async () => {
      const headers = asRole(role, { hall });
      await expectJson(await request.get(offerPath(card), { headers }), 200, {
        code: card, title: 'Solder the connector', stationId: soldering, station: 'Soldering',
        hallId: 1, hall: 'Electronics', responsible: 'setup technician', offered: true, reason: null,
      });
      await leaveNote(request, card, safeText, headers);
    });
  }
  expect((await listNotes(request, soldering)).openCount).toBe(6);
});

test('[ORA-501-4] Forbidden senders cannot get an offer or submit a note', async ({ request }) => {
  const before = await listNotes(request, soldering);
  for (const [role, hall] of [['board-changer', undefined], ...otherHallRoles]) {
    const headers = asRole(role, { hall });
    await expectJson(await request.get(offerPath(card), { headers }), 403, { error: 'Forbidden' });
    await expectJson(await request.post(leavePath(card), { headers, data: { text: safeText } }), 403, { error: 'Forbidden' });
    expect(await listNotes(request, soldering)).toEqual(before);
  }
});

test('[ORA-501-5] Unknown cards cannot be looked up or receive notes', async ({ request }) => {
  const before = await listNotes(request, soldering);
  const headers = asRole('anyone');
  await expectJson(await request.get(offerPath('K-999'), { headers }), 404, { error: 'Card not found' });
  await expectJson(await request.post(leavePath('K-999'), { headers, data: { text: safeText } }), 404, { error: 'Card not found' });
  expect(await listNotes(request, soldering)).toEqual(before);
});

for (const [index, [key, value]] of [
  ['author', 'Example person'], ['name', 'Example person'], ['shift', 'evening'],
  ['time', '17:00'], ['month', '2000-01'], ['card', 'K-015'], ['id', 800],
  ['handled', true], ['reader', 'Example person'],
].entries()) {
  test('[ORA-501-' + (index + 6) + '] Rejects extra field ' + key + ' without storing the note', async ({ request }) => {
    await refuseNote(request, { text: safeText, [key]: value }, messages.extra);
  });
}

test('[ORA-501-15] Rejects non-object JSON and non-JSON note submissions', async ({ request }) => {
  const before = await listNotes(request, soldering);
  const headers = asRole('anyone');
  const array = await request.post(leavePath(card), { headers, data: [safeText] });
  expect(array.status()).toBe(400);
  const plainText = await request.post(leavePath(card), {
    headers: { ...headers, 'content-type': 'text/plain' }, data: safeText,
  });
  expect(plainText.status()).toBe(415);
  expect(await listNotes(request, soldering)).toEqual(before);
});

for (const [index, [description, text]] of [
  ['Hot', 'Hot'],
  ['nine characters surrounded by spaces', '  123456789  '],
  ['nine Unicode code points', '🛠'.repeat(9)],
  ['whitespace', '          '],
  ['an empty string', ''],
  ['missing text', undefined],
  ['a number', 42],
  ['null', null],
  ['an array value', ['abcdefghij']],
  ['a timestamp in a short note', '14:30'],
].entries()) {
  test('[ORA-502-' + (index + 1) + '] Rejects ' + description + ' as too short', async ({ request }) => {
    await refuseNote(request, text === undefined ? {} : { text }, messages.short);
  });
}

test('[ORA-502-11] Accepts both trimmed length limits and counts Unicode code points', async ({ request }) => {
  const before = await listNotes(request, soldering);
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const texts = ['1234567890', '🛠'.repeat(10), 'a'.repeat(1000), '🛠'.repeat(1000)];
  for (const text of texts) {
    await leaveNote(request, card, ' ' + text + ' ');
  }
  expect((await listNotes(request, soldering)).notes).toEqual([
    ...texts.map(text => ({
      id: expect.any(Number), code: card, title: 'Solder the connector', month: '2026-12', text, handled: false,
    })),
    ...before.notes,
  ]);
});

test('[ORA-502-12] Rejects above 1000 code points before checking time or shift', async ({ request }) => {
  await refuseNote(request, { text: 'a'.repeat(1001) }, messages.long);
  await refuseNote(request, { text: '🛠'.repeat(1000) + ' 14:30' }, messages.long);
});

test('[ORA-502-13] The form keeps Hot and clears the error after a correction', async ({ page, request }) => {
  const before = await listNotes(request, soldering);
  await gotoAs(page, 'santa', leaveHash(card));
  const backLink = page.getByTestId('link-back-card');
  if (existsSync(new URL('../../app/ui/cards-list.page.mjs', import.meta.url))) {
    await expect(backLink).toHaveAttribute('href', '#/cards/' + card);
  }
  const field = page.getByTestId('field-text');
  const submit = page.getByTestId('leave-note');
  await field.fill('Hot');
  await submit.click();
  await expect(page.getByTestId('form-error-text')).toHaveText(messages.short);
  await expect(field).toHaveValue('Hot');
  await expect(page.getByTestId('banner')).toHaveCount(0);
  expect(await listNotes(request, soldering)).toEqual(before);
  await field.fill(safeText);
  await submit.click();
  await expect(page.getByTestId('banner')).toHaveText(messages.ok);
  await expect(page.getByTestId('form-error-text')).toHaveCount(0);
  await expect(field).toHaveValue('');
});

const refusedPatterns = [
  '14:30', '6.15', 'night shift', 'on my shift', 'yesterday', 'tonight', 'this morning',
  '9:05', 'Night Shift', 'evening shift', 'morning shift', 'day shift', 'early shift',
  'late shift', 'on the shift', 'on this shift', 'on that shift', 'YESTERDAY', '0.25 mm',
];

for (const [index, pattern] of refusedPatterns.entries()) {
  test('[ORA-503-' + (index + 1) + '] Refuses the time or shift pattern ' + pattern, async ({ request }) => {
    await refuseNote(request, { text: 'The jig was loose ' + pattern + '.' }, messages.time);
  });
}

test('[ORA-503-20] The form keeps the refused time and name text for revision', async ({ page, request }) => {
  const before = await listNotes(request, soldering);
  await gotoAs(page, 'halls-admin', leaveHash(card));
  const field = page.getByTestId('field-text');
  for (const [text, message] of [
    [combinedTime, messages.time],
    ['Ask veteran Halvard about the jig', messages.name],
  ]) {
    await field.fill(text);
    await page.getByTestId('leave-note').click();
    await expect(page.getByTestId('form-error-text')).toHaveText(message);
    await expect(field).toHaveValue(text);
    await expect(page.getByTestId('banner')).toHaveCount(0);
    expect(await listNotes(request, soldering)).toEqual(before);
  }
});

test('[ORA-503-21] The API refuses combined time text and gives time errors priority over names', async ({ request }) => {
  await refuseNote(request, { text: combinedTime }, messages.time);
  await refuseNote(request, { text: 'Ask veteran Halvard at 14:30 about the jig' }, messages.time);
});

test('[ORA-503-22] All four trigger words can identify a name, including Unicode names', async ({ request }) => {
  for (const text of [
    'Ask veteran Halvard about the jig',
    'The newcomer Mira dropped the jig',
    'The new elf Pine dropped the jig',
    'Veteran Halvard knows the jig is loose',
    'Elf Łukasz dropped the jig',
  ]) {
    await test.step(text, () => refuseNote(request, { text }, messages.name));
  }
});

test('[ORA-503-23] Bare names and ordinary uses of shift words and numbers pass', async ({ request }) => {
  for (const text of [
    'Ask Halvard about the jig',
    'The veteran shows this at the jig',
    'the veteran halvard says the jig is loose',
    'Any elf at the station sees the jig is loose',
    'The jig was loose, the shift key sticks',
    'Good morning, the jig was loose',
    'The jig was loose in step 12 and step 3',
    'The jig was loose, see card version 1.5',
  ]) {
    await test.step(text, () => leaveNote(request, card, text));
  }
  expect((await listNotes(request, soldering)).openCount).toBe(9);
});

test('[ORA-504-1] Open notes precede handled notes with month, card and ID tie breakers', async ({ request }) => {
  expect((await listNotes(request, testing)).notes).toEqual([testingSeedNote]);
  const decemberFirst = 'The button test jig moves on contact.';
  const decemberSecond = 'The jig clamp slips under pressure.';
  const november = 'The battery contacts do not line up.';
  const januaryOpen = 'The probe must be reseated to make contact.';
  const januaryHandled = 'The test button jams against the cover.';
  const decemberHandled = 'The battery fixture springs back under load.';
  for (const [now, code, text] of [
    ['2026-12-15T10:00:00Z', 'K-132', decemberFirst],
    ['2026-12-14T10:00:00Z', 'K-132', decemberSecond],
    ['2026-11-15T10:00:00Z', 'K-133', november],
    ['2027-01-05T09:00:00Z', 'K-133', januaryOpen],
    ['2027-01-05T09:00:00Z', 'K-132', januaryHandled],
    ['2026-12-19T10:00:00Z', 'K-133', decemberHandled],
  ]) {
    await freezeClock(request, now);
    await leaveNote(request, code, text);
  }
  const created = (await listNotes(request, testing)).notes;
  const idOf = text => created.find(note => note.text === text).id;
  expect(idOf(decemberFirst)).toBeLessThan(idOf(decemberSecond));
  await markDealtWith(request, idOf(decemberHandled));
  await markDealtWith(request, idOf(januaryHandled));
  const list = await listNotes(request, testing);
  expect(list).toEqual({
    station: { id: testing, name: 'Testing', hallId: 1, hall: 'Electronics' },
    responsible: 'quality technician', offered: true, offerReason: null, openCount: 5,
    notes: [
      { id: idOf(januaryOpen), code: 'K-133', title: 'Battery test', month: '2027-01', text: januaryOpen, handled: false },
      { id: idOf(decemberFirst), code: 'K-132', title: 'Button test', month: '2026-12', text: decemberFirst, handled: false },
      { id: idOf(decemberSecond), code: 'K-132', title: 'Button test', month: '2026-12', text: decemberSecond, handled: false },
      testingSeedNote,
      { id: idOf(november), code: 'K-133', title: 'Battery test', month: '2026-11', text: november, handled: false },
      { id: idOf(januaryHandled), code: 'K-132', title: 'Button test', month: '2027-01', text: januaryHandled, handled: true },
      { id: idOf(decemberHandled), code: 'K-133', title: 'Battery test', month: '2026-12', text: decemberHandled, handled: true },
    ],
  });
});

test('[ORA-504-2] The notes page handles an open note and stays usable at 375 px', async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await freezeClock(request, '2027-01-05T09:00:00Z');
  const otherText = 'The button test fixture left the plug loose.';
  await leaveNote(request, 'K-132', otherText);
  const other = (await listNotes(request, testing)).notes.find(note => note.text === otherText);
  await markDealtWith(request, other.id);
  await gotoAs(page, 'station-responsible', listHash(testing), { hall: 1 });
  await expect(page.getByRole('heading', { name: 'Near misses at Testing', exact: true })).toBeVisible();
  await expect(page.getByTestId('notes-privacy-note')).toContainText('Only the quality technician reads these notes.');
  await expect(page.getByTestId('banner-no-responsible')).toHaveCount(0);
  await expect(page.getByTestId('notes-not-offered')).toHaveCount(0);
  const rows = page.getByTestId(/^note-row-\d+$/);
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toHaveAttribute('data-testid', 'note-row-2');
  const openRow = page.getByTestId('note-row-2');
  await expect(openRow.getByTestId('note-text-2')).toHaveText(testingSeedNote.text);
  await expect(openRow.getByTestId('note-meta-2')).toHaveText('2026-12 · K-136 · Where rejects go');
  await expect(openRow.getByTestId('note-card-link-2')).toHaveAttribute('href', '#/cards/K-136');
  await expect(page.getByTestId('open-notes-count')).toHaveText('1');
  await expectNoPageOverflow(page);
  await openRow.getByTestId('mark-dealt-with').click();
  await expect(openRow).toHaveClass(/\bdone\b/);
  await expect(openRow).toHaveCSS('opacity', '0.6');
  await expect(openRow.getByTestId('status-dealt-with')).toHaveText('dealt with');
  await expect(openRow.getByRole('button')).toHaveCount(0);
  await expect(page.getByTestId('open-notes-count')).toHaveText('0');
  await page.reload();
  await expect(openRow.getByTestId('status-dealt-with')).toBeVisible();
  await expect(openRow.getByRole('button')).toHaveCount(0);
  await expect(page.getByTestId('open-notes-count')).toHaveText('0');
});

test('[ORA-504-3] Lathe warns about the missing responsible role and Board intake is empty', async ({ page, request }) => {
  expect(await listNotes(request, lathe)).toEqual({
    station: { id: lathe, name: 'Lathe', hallId: 2, hall: 'Woodcraft' },
    responsible: null, offered: false, offerReason: messages.small, openCount: 1, notes: [latheSeedNote],
  });
  await gotoAs(page, 'santa', listHash(lathe));
  await expect(page.getByTestId('banner-no-responsible')).toHaveText(messages.unassigned);
  await expect(page.getByTestId('notes-not-offered')).toHaveText(messages.small);
  await expect(page.getByTestId('note-text-3')).toHaveText(latheSeedNote.text);
  expect(await listNotes(request, 1)).toMatchObject({ openCount: 0, notes: [] });
  await gotoAs(page, 'santa', listHash(1));
  await expect(page.getByTestId('notes-empty')).toHaveText('No notes.');
  await expect(page.getByTestId('open-notes-count')).toHaveText('0');
  await expect(page.getByTestId('banner-no-responsible')).toHaveCount(0);
});

for (const [index, [role, hall]] of readerRoles.entries()) {
  test('[ORA-504-' + (index + 4) + '] ' + role + ' can read and handle notes in the permitted hall', async ({ request }) => {
    const headers = asRole(role, { hall });
    const read = await request.get(listPath(testing), { headers });
    expect(read.status()).toBe(200);
    expect((await read.json()).notes).toEqual([testingSeedNote]);
    await markDealtWith(request, 2, headers);
    expect(await listNotes(request, testing)).toMatchObject({
      openCount: 0, notes: [{ ...testingSeedNote, handled: true }],
    });
  });
}

test('[ORA-504-8] Forbidden readers receive an opaque 403 and cannot change the note', async ({ request }) => {
  const before = await listNotes(request, testing);
  for (const [role, hall] of [...otherHallRoles, ['board-changer'], ['anyone']]) {
    const headers = asRole(role, { hall });
    await expectJson(await request.get(listPath(testing), { headers }), 403, { error: 'Forbidden' });
    await expectJson(await request.post(handlePath(2), { data: {}, headers }), 403, { error: 'Forbidden' });
    expect(await listNotes(request, testing)).toEqual(before);
  }
});

test('[ORA-504-9] Invalid or missing station and note IDs return 404', async ({ request }) => {
  const headers = asRole('santa');
  const before = await listNotes(request, testing);
  for (const id of ['9999', 'abc', '07', '7.0', '0']) {
    await expectJson(await request.get(listPath(id), { headers }), 404, { error: 'Station not found' });
  }
  for (const id of ['9999', 'abc', '02', '2.0', '0']) {
    await expectJson(await request.post(handlePath(id), { data: {}, headers }), 404, { error: 'Note not found' });
  }
  expect(await listNotes(request, testing)).toEqual(before);
});

test('[ORA-504-10] Handling is idempotent and notes have no edit, delete or reopen endpoint', async ({ request }) => {
  const headers = asRole('santa');
  const before = await listNotes(request, cutting);
  expect(before.openCount).toBe(0);
  expect(before.notes).toEqual([{
    id: 4, code: 'K-145', title: 'Mark the blank', month: '2026-10',
    text: 'The marking on the card is for the old blade. Noticed before cutting.', handled: true,
  }]);
  await markDealtWith(request, 4);
  await markDealtWith(request, 4);
  for (const method of ['PATCH', 'PUT']) {
    const data = { handled: false, text: safeText, month: '2027-01', card: 'K-014' };
    await expectJson(await request.fetch('/api/notes/4', { method, headers, data }), 404, { error: 'Not found' });
  }
  await expectJson(await request.delete('/api/notes/4', { headers }), 404, { error: 'Not found' });
  await expectJson(await request.post('/api/notes/4/reopen', { headers, data: {} }), 404, { error: 'Not found' });
  await expectJson(await request.get('/api/notes', { headers }), 404, { error: 'Not found' });
  expect(await listNotes(request, cutting)).toEqual(before);
});

test('[ORA-505-1] A small station refuses posts from every eligible role without revealing headcount', async ({ request }) => {
  const before = await listNotes(request, 4);
  for (const [role, hall] of [...readerRoles, ['anyone', undefined]]) {
    const headers = asRole(role, { hall });
    await expectJson(await request.get(offerPath('K-116'), { headers }), 200, {
      code: 'K-116', title: 'Flash the controller', stationId: 4, station: 'Flashing',
      hallId: 1, hall: 'Electronics', responsible: 'setup technician', offered: false, reason: messages.small,
    });
    await expectJson(await request.post(leavePath('K-116'), { headers, data: { text: safeText } }), 409, { error: messages.small });
    expect(await listNotes(request, 4)).toEqual(before);
  }
});

test('[ORA-505-2] An anonymous sender sees the reason and no form at a small station', async ({ page }) => {
  await gotoAs(page, 'halls-admin', leaveHash('K-116'));
  await expect(page.getByTestId('note-not-offered')).toHaveText(messages.small);
  await expect(page.getByTestId('note-form')).toHaveCount(0);
  await gotoAs(page, 'halls-admin', leaveHash(card));
  await expect(page.getByTestId('note-form')).toBeVisible();
  await expect(page.getByTestId('note-not-offered')).toHaveCount(0);
});

test('[ORA-505-3] Lathe refuses new notes but an existing note is readable and handleable', async ({ request }) => {
  const before = await listNotes(request, lathe);
  const headers = asRole('anyone');
  await expectJson(await request.get(offerPath('K-146'), { headers }), 200, {
    code: 'K-146', title: 'Guard check', stationId: lathe, station: 'Lathe',
    hallId: 2, hall: 'Woodcraft', responsible: null, offered: false, reason: messages.small,
  });
  await expectJson(await request.post(leavePath('K-146'), { headers, data: { text: safeText } }), 409, { error: messages.small });
  expect(await listNotes(request, lathe)).toEqual(before);
  expect(before.notes).toEqual([latheSeedNote]);
  await markDealtWith(request, 3, asRole('station-responsible', { hall: 2 }));
  expect(await listNotes(request, lathe)).toEqual({
    ...before, openCount: 0, notes: [{ ...latheSeedNote, handled: true }],
  });
});

test('[ORA-505-4] The default floor matches the anonymous worker rows at all seeded stations', async ({ request }) => {
  // One representative card per station, partitioned by active worker rows in seed/001_demo.sql.
  const offered = ['K-100', 'K-104', 'K-014', 'K-121', 'K-131', 'K-150', 'K-156', 'K-157', 'K-160'];
  const blocked = [
    'K-116', 'K-127', 'K-137', 'K-142', 'K-145', 'K-146', 'K-148', 'K-149',
    'K-152', 'K-153', 'K-154', 'K-155', 'K-158', 'K-159', 'K-161',
  ];
  for (const [codes, flags] of [
    [offered, { offered: true, reason: null }],
    [blocked, { offered: false, reason: messages.small }],
  ]) {
    for (const code of codes) {
      await test.step(code, async () => {
        const response = await request.get(offerPath(code), { headers: asRole('anyone') });
        expect(response.status()).toBe(200);
        const info = await response.json();
        expect(info).toEqual({
          code, title: expect.any(String), stationId: expect.any(Number), station: expect.any(String),
          hallId: expect.any(Number), hall: expect.any(String), responsible: info.responsible, ...flags,
        });
        expect(info.responsible === null || typeof info.responsible === 'string').toBe(true);
      });
    }
  }
});
