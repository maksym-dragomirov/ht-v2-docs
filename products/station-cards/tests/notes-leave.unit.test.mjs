import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../app/server.mjs';
import { validateNoteText, parseMinWorkers, isNoteOffered, MESSAGES } from '../app/modules/notes-leave.api.mjs';

const app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: true });
after(() => app.close());

const TEXT = 'The jig was loose at the bench.';
const call = (method, path, body) => fetch(app.url + path, {
  method,
  headers: { 'content-type': 'application/json', 'x-role': 'anyone' },
  body: body === undefined ? undefined : JSON.stringify(body)
});
const clock = now => call('POST', '/api/test/clock', { now });
const noteCount = () => app.db.get('SELECT COUNT(*) AS n FROM near_miss_note').n;

test('[AC-5011] stores card, month and trimmed text only', async () => {
  await clock('2026-12-15T10:00:00Z');
  const before = noteCount();
  const res = await call('POST', '/api/cards/K-014/notes', { text: '  The tip is not the one on the card any more.  ' });
  assert.equal(res.status, 201);
  assert.equal(noteCount(), before + 1);
  const card = app.db.get('SELECT id FROM card WHERE code = ?', 'K-014').id;
  const row = app.db.get('SELECT card_id, month, text, handled FROM near_miss_note ORDER BY rowid DESC LIMIT 1');
  assert.deepEqual({ ...row }, { card_id: card, month: '2026-12', text: 'The tip is not the one on the card any more.', handled: 0 });
  await clock('2027-01-31T23:59:59Z');
  await call('POST', '/api/cards/K-014/notes', { text: 'Second note about the jig at the bench.' });
  assert.equal(app.db.get('SELECT month FROM near_miss_note ORDER BY rowid DESC LIMIT 1').month, '2027-01');
  assert.deepEqual(app.db.all('PRAGMA table_info(near_miss_note)').map(c => c.name), ['id', 'card_id', 'month', 'text', 'handled']);
});

test('[AC-5012] refused posts and extra keys store nothing', async () => {
  const before = noteCount();
  for (const key of ['author', 'shift', 'time', 'month', 'card', 'id']) {
    const res = await call('POST', '/api/cards/K-014/notes', { text: TEXT, [key]: 'x' });
    assert.equal(res.status, 400, key);
    assert.deepEqual(await res.json(), { error: MESSAGES.extra });
  }
  const refused = [
    ['/api/cards/K-014/notes', { text: 'Hot' }, 400],
    ['/api/cards/K-014/notes', { text: 'at 14:30 on the night shift the guard closes badly' }, 400],
    ['/api/cards/K-116/notes', { text: TEXT }, 409],
    ['/api/cards/K-999/notes', { text: TEXT }, 404]
  ];
  for (const [path, body, status] of refused) {
    assert.equal((await call('POST', path, body)).status, status, path);
  }
  assert.equal(noteCount(), before);
});

test('[AC-5021] length is checked after trimming at 9, 10 and 1000 characters', () => {
  for (const value of ['Hot', '  123456789  ', '          ', '', null, 42, undefined, ['abcdefghij']]) {
    assert.deepEqual(validateNoteText(value), { ok: false, message: MESSAGES.short }, JSON.stringify(value));
  }
  assert.deepEqual(validateNoteText('1234567890'), { ok: true, text: '1234567890' });
  assert.deepEqual(validateNoteText('  1234567890  '), { ok: true, text: '1234567890' });
  assert.deepEqual(validateNoteText('a'.repeat(1000)), { ok: true, text: 'a'.repeat(1000) });
  assert.deepEqual(validateNoteText(`  ${'a'.repeat(1000)}  `), { ok: true, text: 'a'.repeat(1000) });
  assert.deepEqual(validateNoteText('a'.repeat(1001)), { ok: false, message: MESSAGES.long });
});

test('[AC-5031] a time, shift or named person is refused; a bare name passes', () => {
  const timeWords = ['14:30', '6.15', '9:05', 'night shift', 'Night Shift', 'evening shift', 'morning shift', 'day shift', 'early shift', 'late shift', 'on the shift', 'on my shift', 'on this shift', 'on that shift', 'yesterday', 'YESTERDAY', 'tonight', 'this morning', '0.25 mm'];
  for (const x of timeWords) {
    assert.deepEqual(validateNoteText(`The jig was loose ${x}.`), { ok: false, message: MESSAGES.time }, x);
  }
  assert.deepEqual(validateNoteText('at 14:30 on the night shift the guard closes badly'), { ok: false, message: MESSAGES.time });
  const names = ['Ask veteran Halvard about the jig', 'The newcomer Mira dropped the jig', 'The new elf Pine dropped the jig', 'Veteran Halvard knows the jig is loose', 'Elf Łukasz dropped the jig'];
  for (const t of names) {
    assert.deepEqual(validateNoteText(t), { ok: false, message: MESSAGES.name }, t);
  }
  assert.deepEqual(validateNoteText('Ask veteran Halvard at 14:30 about the jig'), { ok: false, message: MESSAGES.time });
  const passes = ['Ask Halvard about the jig', 'The veteran shows this at the jig', 'the veteran halvard says the jig is loose', 'Any elf at the station sees the jig is loose', 'The jig was loose, the shift key sticks', 'Good morning, the jig was loose', 'The jig was loose in step 12 and step 3', 'The jig was loose, see card version 1.5'];
  for (const t of passes) {
    assert.equal(validateNoteText(t).ok, true, t);
  }
});

test('[AC-5051] threshold parsing and offer rule at the boundaries', () => {
  assert.equal(parseMinWorkers('3'), 3);
  for (const v of [null, undefined, '', 'x', '-1', '3.5']) assert.equal(parseMinWorkers(v), 3, String(v));
  assert.equal(parseMinWorkers(' 4 '), 4);
  assert.equal(parseMinWorkers('0'), 0);
  assert.equal(parseMinWorkers(5), 5);
  const cases = [[3, 3, true], [4, 3, true], [2, 3, false], [0, 3, false], [1, 1, true], [0, 0, true], [null, 3, false], [undefined, 3, false], ['3', 3, false]];
  for (const [workers, min, want] of cases) {
    assert.equal(isNoteOffered(workers, min), want, `${workers} vs ${min}`);
  }
});

test('[AC-5051] a station below notes_min_workers refuses posts; lowering the setting opens it', async () => {
  const before = noteCount();
  const refused = await call('POST', '/api/cards/K-116/notes', { text: TEXT });
  assert.equal(refused.status, 409);
  assert.equal(noteCount(), before);
  app.db.run(`UPDATE config SET value = '2' WHERE key = 'notes_min_workers'`);
  try {
    const accepted = await call('POST', '/api/cards/K-116/notes', { text: TEXT });
    assert.equal(accepted.status, 201);
  } finally {
    app.db.run(`UPDATE config SET value = '3' WHERE key = 'notes_min_workers'`);
  }
  assert.equal(noteCount(), before + 1);
});

test('[AC-5012] forbidden senders and an unknown card store nothing', async () => {
  const before = noteCount();
  const senders = [
    ['/api/cards/K-014/notes', 'board-changer', null, 403],
    ['/api/cards/K-014/notes', 'hall-responsible', 2, 403],
    ['/api/cards/K-999/notes', 'anyone', null, 404]
  ];
  for (const [path, role, hall, status] of senders) {
    const headers = { 'content-type': 'application/json', 'x-role': role };
    if (hall) headers['x-hall'] = String(hall);
    const res = await fetch(app.url + path, { method: 'POST', headers, body: JSON.stringify({ text: TEXT }) });
    assert.equal(res.status, status, `${role} ${path}`);
    assert.equal(noteCount(), before, `${role} ${path} stored a note`);
  }
});
