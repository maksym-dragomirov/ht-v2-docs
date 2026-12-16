import { expect, test } from '@playwright/test';
import { asRole, freezeClock, gotoAs, resetDb, SEED } from '../helpers.mjs';

const { flashing, boardIntake, soldering, lathe, finalCheck } = SEED.stations;
const { electronics, woodcraft } = SEED.halls;
const now = '2026-12-15T10:00:00Z';
const today = '2026-12-15';
const topics = ['Places and materials', 'How the work goes', 'When something is wrong'];
const cableQuestion = 'Where are the spare programmer cables?';
const breakQuestion = 'Should the programmer be switched off during a break?';
const retryQuestion = 'Where does a board that failed to flash go?';
const retryAnswer = 'Put it in the red «Retry» tray on the right. Do not flash it a second time yourself.';
const freshQuestion = 'Where do I put the board after flashing?';
const answer = 'Yes. Switch it off at the wall socket during every break.';
const readBackError = 'Tick that the answer was read back to the veteran and the veteran confirmed it.';
const privacyError = 'Remove the name, shift or time: the guide must not point at anyone.';
const duplicateError = 'This question is already in the binder. Find it with the search.';
const emptyPrint = 'Nothing to print: no question is closed or printed.';
const hands = 'A veteran shows this at the station. Call them.';
const handsPl = 'To pokazuje weteran przy stanowisku. Zawołaj go.';
const handsUk = 'Це показує ветеран біля станції. Покличте його.';
const emptyTalk = { changed: '', missing: '', wrong: '' };
const countsPath = '/api/guide/ask-counts';
const route = (station = flashing) => '/stations/' + station + '/guide';
const api = station => '/api' + route(station);
const qPath = (id, station) => api(station) + '/questions/' + id;
const questionsPath = api() + '/questions';
const talkPath = station => api(station) + '/review/talk';
const ids = rows => rows.map(row => row.id);
const hallActor = asRole('hall-responsible', { hall: electronics });

test.describe.configure({ mode: 'default', retries: 0 });
test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, now);
});

function call(request, method, path, data, headers = asRole('santa')) {
  return request.fetch(path, { method, headers, data });
}
async function json(responsePromise, status = 200) {
  const response = await responsePromise;
  expect(response.status(), response.url()).toBe(status);
  return response.json();
}
async function refusal(response, status, error) {
  expect(await json(response, status)).toEqual({ error });
}
async function question(request, id, station) {
  return (await json(call(request, 'GET', qPath(id, station)))).question;
}
async function countRows(request) {
  return (await json(call(request, 'GET', countsPath))).counts;
}
async function expectDecember(request, newCount, repeat) {
  expect(await countRows(request)).toEqual([
    { hallId: electronics, hall: 'Electronics', month: '2026-10', new: 14, repeat: 5 },
    { hallId: electronics, hall: 'Electronics', month: '2026-11', new: 7, repeat: 16 },
    { hallId: electronics, hall: 'Electronics', month: '2026-12', new: newCount, repeat },
  ]);
}
function createQuestion(request, texts, topic = topics[1]) {
  return call(request, 'POST', questionsPath, { topic, texts }, hallActor);
}
function saveAnswer(request, id, overrides = {}, station) {
  return call(request, 'POST', qPath(id, station) + '/answer', { answer, readBack: true, ...overrides }, hallActor);
}
async function open(page, suffix = '', station = flashing, hall = electronics) {
  await gotoAs(page, 'hall-responsible', '#' + route(station) + suffix, { hall });
}
async function mobile(page, readyTestId) {
  await expect(page.getByTestId(readyTestId)).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}
function noPersonalFields(value) {
  for (const [key, child] of Object.entries(value ?? {})) {
    expect(key).not.toMatch(/^(?:name|user(?:name|Id)?|author(?:Name|Id)?|asker(?:Name|Id)?|reader(?:Name|Id)?|shift(?:Id|Name)?|time(?:OfDay)?|askedAt|createdAt|savedAt|readBack)$/i);
    if (child && typeof child === 'object') noPersonalFields(child);
  }
}

test('[ORA-601-1] enforce fixed topics and answer-state rules', async ({ request }) => {
  const meta = await json(call(request, 'GET', api() + '/meta'));
  expect(meta.topics).toEqual(topics);
  const { questions } = await json(call(request, 'GET', api()));
  expect(questions.map(({ id, topic, state }) => [id, topic, state])).toEqual([
    [1, topics[0], 'printed'], [2, topics[2], 'printed'], [3, topics[1], 'printed'],
    [4, topics[2], 'printed'], [5, topics[2], 'closed'], [6, topics[1], 'open'],
  ]);
  for (const item of questions) {
    if (item.state === 'open') {
      expect(item).toMatchObject({ answer: null, checkedByRole: null, checkedAt: null, printedAt: null });
    } else {
      expect(item.answer.length).toBeGreaterThan(0);
      expect(item.checkedByRole).toBe('setup technician');
      expect(item.checkedAt).toMatch(/^2026-\d{2}-\d{2}$/);
    }
    noPersonalFields(item);
  }
  await refusal(createQuestion(request, { en: freshQuestion }, 'Other'), 400, 'Pick a topic.');
  expect((await json(call(request, 'GET', api()))).questions).toEqual(questions);
});

test('[ORA-601-2] deny every guide route to forbidden roles and out-of-hall actors', async ({ request }) => {
  const routes = [
    ['GET', api()], ['GET', api() + '/meta'], ['GET', api() + '/hands'], ['GET', qPath(1)],
    ['POST', questionsPath, { topic: topics[0], texts: { en: freshQuestion } }],
    ['POST', qPath(6) + '/answer', { answer, readBack: true }],
    ['POST', qPath(1) + '/repeat', {}], ['GET', api() + '/print'],
    ['POST', api() + '/print', { question: 5 }], ['GET', api() + '/review'],
    ['PUT', talkPath(), { wrong: 'Replace the drawer label.' }],
    ['POST', qPath(1) + '/confirm', {}], ['DELETE', qPath(1) + '?confirm=yes'],
  ];
  const binder = await json(call(request, 'GET', api()));
  const review = await json(call(request, 'GET', api() + '/review'));
  const blocked = [
    asRole('board-changer'), asRole('anyone'),
    asRole('hall-responsible', { hall: woodcraft }), asRole('station-responsible', { hall: woodcraft }),
  ];
  for (const [method, path, body] of routes) {
    for (const headers of blocked) await refusal(call(request, method, path, body, headers), 403, 'Forbidden');
  }
  for (const role of ['board-changer', 'anyone', 'halls-admin', 'hall-responsible', 'station-responsible']) {
    await refusal(call(request, 'GET', countsPath, undefined, asRole(role, { hall: electronics })), 403, 'Forbidden');
  }
  await refusal(call(request, 'GET', countsPath, undefined, {}), 403, 'Forbidden');
  for (const suffix of ['/meta', '/print', '/review']) {
    await refusal(call(request, 'GET', api(999) + suffix), 404, 'Station not found');
  }
  for (const headers of [asRole('halls-admin'), asRole('station-responsible', { hall: electronics })]) {
    expect(await json(call(request, 'GET', api(), undefined, headers))).toEqual(binder);
  }
  expect(await json(call(request, 'GET', api()))).toEqual(binder);
  expect(await json(call(request, 'GET', api() + '/review'))).toEqual(review);
  expect((await json(call(request, 'GET', api() + '/print'))).station.sheetPrintedAt).toBeNull();
  await expectDecember(request, 2, 9);
});

test('[ORA-602-1] keep the typed answer on refusal and close after read-back', async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, '/questions/6');
  await mobile(page, 'field-answer-uk');
  const field = page.getByTestId('field-answer-en');
  const checkbox = page.getByTestId('field-readback');
  await expect(page.getByTestId('field-role')).toHaveValue('setup technician');
  expect((await json(call(request, 'GET', api(lathe) + '/meta'))).defaultRole).toBe('shift lead');
  await expect(checkbox).not.toBeChecked();
  await field.fill(answer);
  await page.getByTestId('save-answer').click();
  await expect(page.getByTestId('form-error-answer')).toHaveText(readBackError);
  await expect(field).toHaveValue(answer);
  expect(await question(request, 6)).toMatchObject({ state: 'open', answer: null, checkedAt: null });
  await checkbox.check();
  await page.getByTestId('save-answer').click();
  await expect(page.getByTestId('banner-saved')).toContainText(
    'Answer saved. The question "' + breakQuestion + '" is closed: print the sheet and the new contents page.',
  );
  await expect(page.getByTestId('answer-state')).toHaveText('Closed');
  const saved = await question(request, 6);
  expect(saved).toMatchObject({ question: breakQuestion, state: 'closed', answer, checkedByRole: 'setup technician', checkedAt: today });
  noPersonalFields(saved);
});

test('[ORA-602-2] reject invalid answer writes without altering the question', async ({ request }) => {
  const before = await question(request, 6);
  const cases = [
    [{ readBack: false }, readBackError],
    [{ answer: '  abcd  ' }, "Enter the veteran's answer (at least 5 characters)."],
    [{ role: 'Halvard' }, 'Pick the role of the veteran who checked it.'],
    [{ translations: { pl: { question: freshQuestion, answer } } }, 'Only the answer can be corrected here.'],
  ];
  for (const [body, message] of cases) await refusal(saveAnswer(request, 6, body), 400, message);
  await refusal(saveAnswer(request, 9), 404, 'Question not found');
  expect(await question(request, 6)).toEqual(before);
  const saved = await json(saveAnswer(request, 6, { answer: '  Ready  ' }));
  expect(saved.question).toMatchObject({ answer: 'Ready', state: 'closed', checkedByRole: 'setup technician', checkedAt: today });
  expect(saved.reprintWarning).toBe(false);
  noPersonalFields(saved);
});

test('[ORA-602-3] changing a printed answer preserves its old print date and drops stale machine answers', async ({ request }) => {
  const revised = 'In the blue drawer under the programmer table.';
  const saved = await json(saveAnswer(request, 1, { answer: revised }));
  expect(saved).toMatchObject({
    reprintWarning: true,
    question: {
      question: cableQuestion, answer: revised, state: 'closed', checkedAt: today, printedAt: '2026-10-06',
      translations: { pl: { answer: revised, kind: 'machine' }, uk: { answer: revised, kind: 'machine' } },
    },
  });
});

test('[ORA-603-1] the hands-on button fills every language and saves fixed text', async ({ page, request }) => {
  const fixed = await json(call(request, 'GET', api(boardIntake) + '/hands'));
  expect(fixed).toEqual({ en: hands, translations: { fr: hands, pl: handsPl, uk: handsUk } });
  await open(page, '/questions/9', boardIntake);
  await expect(page.getByTestId('field-answer-en')).not.toHaveValue(hands);
  await page.getByTestId('answer-hands').click();
  for (const [code, text] of Object.entries({ en: hands, ...fixed.translations })) {
    await expect(page.getByTestId('field-answer-' + code)).toHaveValue(text);
  }
  await page.getByTestId('field-readback').check();
  await page.getByTestId('save-answer').click();
  await expect(page.getByTestId('banner-saved')).toBeVisible();
  const saved = await question(request, 9, boardIntake);
  expect(saved.answer).toBe(hands);
  const result = await json(saveAnswer(request, 9, {
    hands: true, answer: 'Ask veteran Halvard', translations: { fr: { answer: 'on the night shift' } },
  }, boardIntake));
  expect(result.question.answer).toBe(hands);
  for (const [code, text] of Object.entries(fixed.translations)) {
    expect(result.question.translations[code]).toMatchObject({ answer: text, kind: 'machine' });
  }
  expect(saved.translations).toEqual(result.question.translations);
});

test('[ORA-604-1] reject trigger names and shift or time patterns and retain typed text', async ({ request, page }) => {
  const rejected = [
    'Ask veteran Halvard', 'Ask the new elf Pip', 'Ask newcomer Mira', 'Ask elf Saga',
    'at 14:30', 'at 6.15', 'version 2.10', 'on my shift', 'yesterday', 'TONIGHT', 'this morning',
    ...['night', 'evening', 'morning', 'day', 'early', 'late'].map(shift => shift + ' shift'),
    ...['the', 'this', 'that'].map(shift => 'on ' + shift + ' shift'),
  ];
  for (const text of rejected) {
    await refusal(createQuestion(request, { en: 'Where is the tray? ' + text }), 400, privacyError);
  }
  await open(page, '/new');
  await page.getByTestId('field-question-en').fill('Ask veteran Halvard');
  await page.getByTestId('record-question').click();
  await expect(page.getByTestId('form-error-question')).toHaveText(privacyError);
  await expect(page.getByTestId('field-question-en')).toHaveValue('Ask veteran Halvard');
  expect(ids((await json(call(request, 'GET', api()))).questions)).toEqual([1, 2, 3, 4, 5, 6]);
  await expectDecember(request, 2, 9);
  expect((await json(createQuestion(request, { en: 'Ask Halvard' }), 201)).question.question).toBe('Ask Halvard');
});

test('[ORA-604-2] apply privacy checks to every text surface without partial writes', async ({ request }) => {
  const binder = await json(call(request, 'GET', api()));
  for (const code of ['en', 'pl', 'uk']) {
    const texts = { en: freshQuestion, [code]: 'Where does it go on the night shift?' };
    await refusal(createQuestion(request, texts), 400, privacyError);
  }
  await refusal(saveAnswer(request, 6, { answer: 'Ask veteran Halvard' }), 400, privacyError);
  await refusal(saveAnswer(request, 6, { answer: 'Check on the night shift' }), 400, privacyError);
  for (const code of ['pl', 'uk']) {
    await refusal(saveAnswer(request, 6, { translations: { [code]: { answer: 'Check on the night shift' } } }), 400, privacyError);
  }
  for (const field of Object.keys(emptyTalk)) {
    await refusal(call(request, 'PUT', talkPath(), { [field]: 'Review it on the night shift' }), 400, privacyError);
  }
  expect(await json(call(request, 'GET', api()))).toEqual(binder);
  expect((await json(call(request, 'GET', api() + '/review'))).talk).toBeNull();
  await expectDecember(request, 2, 9);
});

test('[ORA-605-1] untouched languages follow English and a corrected field survives a later change', async ({ page, request }) => {
  await open(page, '/questions/6');
  const en = page.getByTestId('field-answer-en');
  const pl = page.getByTestId('field-answer-pl');
  const uk = page.getByTestId('field-answer-uk');
  const corrected = 'Wyłącz programator podczas przerwy.';
  const revised = 'Switch off the programmer during every break.';
  await en.fill(answer);
  for (const field of [pl, uk]) {
    await expect(field).toHaveAttribute('data-following', 'true');
    await expect(field).toHaveValue(answer);
  }
  await pl.fill(corrected);
  await en.fill(revised);
  await expect(pl).toHaveAttribute('data-following', 'false');
  await expect(pl).toHaveValue(corrected);
  await expect(uk).toHaveValue(revised);
  await page.getByTestId('field-readback').check();
  await page.getByTestId('save-answer').click();
  await expect(page.getByTestId('kind-pl')).toHaveText('Corrected translation');
  await json(saveAnswer(request, 6));
  expect((await question(request, 6)).translations).toMatchObject({
    pl: { answer: corrected, kind: 'corrected' }, uk: { answer, kind: 'machine' },
  });
});

test('[ORA-605-2] equal or blank translations follow future English and retyped machine text stays machine', async ({ request }) => {
  const seededMachine = 'W szarej szufladzie pod stołem programatora, lewa przegroda.';
  const seededEnglish = 'In the grey drawer under the programmer table, left section.';
  const unchanged = await json(saveAnswer(request, 1, {
    answer: seededEnglish, translations: { pl: { answer: seededMachine } },
  }));
  expect(unchanged.question.translations.pl).toMatchObject({ answer: seededMachine, kind: 'machine' });
  const { question: created } = await json(createQuestion(request, { en: freshQuestion }), 201);
  await json(saveAnswer(request, created.id, { translations: { pl: { answer }, uk: { answer: '  ' } } }));
  const revised = 'Check under the programmer table.';
  const changed = await json(saveAnswer(request, created.id, { answer: revised }));
  for (const code of ['pl', 'uk']) {
    expect(changed.question.translations[code]).toEqual({ question: freshQuestion, answer: revised, kind: 'machine' });
  }
});

test('[ORA-606-1] search every word across stored questions and answers with Unicode case folding', async ({ request }) => {
  const cases = [
    ['', [1, 2, 3, 4, 5, 6]], ['cable', [1, 2]], ['  CABLE  drawer ', [1]],
    ['SZUFLADZIE', [1]], ['KABLE', [1]], ['LEŻĄ drawer', [1]], ['after flashing', []],
  ];
  for (const [search, expected] of cases) {
    const result = await json(call(request, 'GET', api() + '?q=' + encodeURIComponent(search)));
    expect(ids(result.questions)).toEqual(expected);
    expect(result.binderCount).toBe(5);
  }
  const inactiveLanguage = await json(call(request, 'GET', api(finalCheck) + '?q=' + encodeURIComponent('JAKOŚCI')));
  expect(inactiveLanguage.languages.map(language => language.code)).toEqual(['en', 'uk']);
  expect(ids(inactiveLanguage.questions)).toEqual([26]);
  await expectDecember(request, 2, 9);
});

test('[ORA-606-2] show station groups and use unmatched searches to prefill the new question', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page);
  await expect(page.getByTestId('group-open')).toHaveText('Open: waiting for the veteran (1)');
  await expect(page.getByTestId('group-closed')).toHaveText('Closed: answered, to be printed (1)');
  await expect(page.getByTestId('group-printed')).toHaveText('Printed: in the binder (4)');
  await expect(page.getByTestId('question-meta-1')).toHaveText('Places and materials · checked by the setup technician, 2026-10-06');
  await expect(page.getByTestId('question-answer-6')).toHaveCount(0);
  await expect(page.getByTestId('print-question-5')).toHaveAttribute('href', '#' + route() + '/print?question=5');
  await expect(page.getByTestId('answer-link-6')).toHaveAttribute('href', '#' + route() + '/questions/6');
  await page.getByTestId('guide-lang-pl').click();
  await expect(page.getByTestId('question-text-1')).toHaveText('Gdzie leżą zapasowe kable programatora?');
  await mobile(page, 'field-question-uk');
  const search = page.getByTestId('field-search');
  const en = page.getByTestId('field-question-en');
  const message = page.getByTestId('search-none');
  await search.fill('after flashing');
  await expect(message).toHaveText('Not in the binder. Write the new question down below.');
  await expect(page.locator('[data-testid^="question-row-"]')).toHaveCount(0);
  await expect(en).toHaveValue('after flashing');
  await search.fill('calibration sticker');
  await expect(en).toHaveValue('calibration sticker');
  await en.fill(freshQuestion);
  await search.fill('cable');
  await expect(page.getByTestId('question-row-1')).toBeVisible();
  await search.fill('spare lanterns');
  await expect(message).toBeVisible();
  await expect(en).toHaveValue(freshQuestion);
});

test('[ORA-607-1] count each press for a printed sheet by hall and UTC month', async ({ page, request }) => {
  await expectDecember(request, 2, 9);
  await open(page);
  await page.getByTestId('field-search').fill('cable');
  const repeat = page.getByTestId('repeat-1');
  await expect(repeat).toHaveText('Already in the binder: show the sheet');
  await repeat.click();
  await expect(page.getByTestId('banner-repeat')).toContainText(
    'Counted as "already in the binder". Show the newcomer the sheet "' + cableQuestion + '" under "Places and materials".',
  );
  await expectDecember(request, 2, 10);
  const repeated = await json(call(request, 'POST', qPath(1) + '/repeat', {}, hallActor));
  expect(repeated).toEqual({ counted: 'repeat', sheet: { id: 1, topic: topics[0], question: cableQuestion }, message: expect.any(String) });
  for (const id of [5, 6]) {
    await refusal(call(request, 'POST', qPath(id) + '/repeat', {}, hallActor), 409, 'Only a printed sheet can be shown as already in the binder.');
  }
  await refusal(call(request, 'POST', qPath(9) + '/repeat', {}, hallActor), 404, 'Question not found');
  await expectDecember(request, 2, 11);
  await freezeClock(request, '2027-01-01T00:00:00Z');
  await json(call(request, 'POST', qPath(13, soldering) + '/repeat', {}, hallActor));
  expect((await countRows(request)).slice(-2)).toEqual([
    { hallId: electronics, hall: 'Electronics', month: '2026-12', new: 2, repeat: 11 },
    { hallId: electronics, hall: 'Electronics', month: '2027-01', new: 0, repeat: 1 },
  ]);
});

test('[ORA-608-1] record English as open and increment only the new-ask total', async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, '/new?text=after%20flashing');
  await mobile(page, 'field-question-uk');
  const en = page.getByTestId('field-question-en');
  const submit = page.getByTestId('record-question');
  await expect(en).toHaveValue('after flashing');
  await en.clear();
  await expect(submit).toBeDisabled();
  await en.fill(freshQuestion);
  await page.getByTestId('field-topic').selectOption({ label: topics[1] });
  await submit.click();
  await expect(page.getByTestId('banner-recorded')).toContainText(
    'Recorded. The question waits for the veteran: take it in the batch at the end of the shift, or at once together with the newcomer if they are standing without work.',
  );
  for (const code of ['en', 'pl', 'uk']) await expect(page.getByTestId('field-question-' + code)).toHaveValue('');
  const { questions } = await json(call(request, 'GET', api()));
  expect(questions).toHaveLength(7);
  const row = questions.find(item => item.question === freshQuestion);
  expect(row).toMatchObject({
    stationId: flashing, topic: topics[1], state: 'open', answer: null, checkedByRole: null, checkedAt: null, printedAt: null,
  });
  noPersonalFields(row);
  await expectDecember(request, 3, 9);
});

test('[ORA-608-2] refuse empty, short, duplicate, foreign-language and Polish-only submissions atomically', async ({ page, request }) => {
  const polish = 'Gdzie odkładam płytkę po zaprogramowaniu?';
  const before = await json(call(request, 'GET', api()));
  const cases = [
    [{ en: ' ' }, 400, 'Write the question in at least one language.'],
    [{ en: ' 1234567 ' }, 400, 'Describe the question (a few words at least).'],
    [{ en: freshQuestion, pl: 'krótko' }, 400, 'Describe the question (a few words at least).'],
    [{ en: ' ' + cableQuestion.toUpperCase() + ' ' }, 409, duplicateError],
    [{ pl: polish }, 400, 'Write the question in English too.'],
    [{ en: freshQuestion, fr: 'Où placer cette carte ?' }, 400, 'Unknown language for this station.'],
  ];
  for (const [texts, status, message] of cases) await refusal(createQuestion(request, texts), status, message);
  await open(page, '/new');
  const pl = page.getByTestId('field-question-pl');
  await pl.fill(polish);
  await page.getByTestId('record-question').click();
  await expect(page.getByTestId('form-error-question')).toHaveText('Write the question in English too.');
  await expect(pl).toHaveValue(polish);
  expect(await json(call(request, 'GET', api()))).toEqual(before);
  await expectDecember(request, 2, 9);
  const { question: created, counted } = await json(createQuestion(request, { en: freshQuestion, pl: polish }), 201);
  expect(counted).toBe('new');
  expect(created).toMatchObject({ question: freshQuestion, state: 'open', translations: {
    pl: { question: polish, answer: null, kind: 'corrected' },
  } });
  expect(await question(request, created.id)).toEqual(created);
  await expectDecember(request, 3, 9);
});

test('[ORA-609-1] preview without writes and print the sheet and updated contents on separate pages', async ({ request, page }) => {
  const previewUrl = api() + '/print?question=5';
  const preview = await json(call(request, 'GET', previewUrl));
  expect(preview).toMatchObject({ mode: 'sheet', printed: false, station: { sheetPrintedAt: null } });
  expect(ids(preview.sheets)).toEqual([5]);
  expect(preview.sheets[0]).toMatchObject({
    heading: 'Flashing · When something is wrong', question: retryQuestion,
    footer: 'Checked by: setup technician, 2026-12-12. Printed 2026-12-15 10:00.',
  });
  expect(preview.sheets[0].blocks).toEqual([
    { code: 'en', label: 'English', answer: retryAnswer },
    {
      code: 'pl', label: 'Polish', question: 'Gdzie odłożyć płytkę, której nie udało się zaprogramować?',
      answer: 'Połóż ją na czerwonej tacy «Retry» po prawej. Nie programuj jej drugi raz sam.',
      kind: 'machine', caption: '(Polish, machine translation)',
    },
    {
      code: 'uk', label: 'Ukrainian', question: 'Куди дівати плату, яка не прошилась?',
      answer: 'Поклади в червоний лоток «Retry» праворуч. Вдруге сам не прошивай.',
      kind: 'machine', caption: '(Ukrainian, machine translation)',
    },
  ]);
  expect(await question(request, 5)).toMatchObject({ state: 'closed', printedAt: null });
  noPersonalFields(preview.sheets);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => {
    window.printCalls = 0;
    window.print = () => { window.printCalls += 1; };
  });
  await open(page, '/print?question=5');
  await mobile(page, 'sheet-question-5');
  const area = page.getByTestId('print-area');
  await expect(area.locator('.print-page')).toHaveCount(2);
  await expect(area.getByTestId('print-contents')).toHaveCSS('break-after', 'page');
  await expect(area.getByTestId('print-sheet-5')).toHaveCSS('break-after', 'page');
  await expect(area.getByTestId('sheet-footer-5')).toHaveText(preview.sheets[0].footer);
  expect(await page.evaluate(() => window.printCalls)).toBe(0);
  await page.getByTestId('print-now').click();
  await expect(page.getByTestId('banner-printed')).toContainText('The sheet and the new contents page are printed.');
  await expect.poll(() => page.evaluate(() => window.printCalls)).toBe(1);
  expect(await question(request, 5)).toMatchObject({ state: 'printed', printedAt: today });
  expect(await question(request, 1)).toMatchObject({ state: 'printed', printedAt: '2026-10-06' });
  const after = await json(call(request, 'GET', previewUrl));
  expect(after.station.sheetPrintedAt).toBe(now);
  expect(after.contents.topics.flatMap(group => ids(group.items))).toEqual([1, 3, 2, 4, 5]);
});

test('[ORA-609-2] label corrected translations and fill a missing language from English', async ({ request }) => {
  const corrected = 'Połóż ją na tacy Retry.';
  await json(saveAnswer(request, 5, { answer: retryAnswer, translations: { pl: { answer: corrected } } }));
  const result = await json(call(request, 'POST', api() + '/print', { question: 5 }));
  expect(result.sheets[0].blocks).toEqual(expect.arrayContaining([
    expect.objectContaining({ code: 'pl', answer: corrected, caption: '(Polish, corrected translation)' }),
    expect.objectContaining({ code: 'uk', caption: '(Ukrainian, machine translation)' }),
  ]));
  const intake = await json(call(request, 'POST', api(boardIntake) + '/print', { question: 9 }));
  expect(intake.sheets[0].blocks.map(block => block.code)).toEqual(['en', 'fr', 'pl', 'uk']);
  expect(intake.sheets[0].blocks[1]).toEqual({
    code: 'fr', label: 'French', question: 'What if a batch has boards of a different revision from the card?',
    answer: "Do not accept the batch. Set the tray apart and call the hall's responsible. The veteran explains what a new revision means.",
    kind: 'machine', caption: '(French, machine translation)',
  });
});

test('[ORA-609-3] print all closed and printed sheets in binder order and skip open questions', async ({ request, page }) => {
  const binder = await json(call(request, 'POST', api() + '/print', {}));
  expect(binder).toMatchObject({
    mode: 'binder', printed: true, printedAt: '2026-12-15 10:00', station: { sheetPrintedAt: now },
    contents: { title: 'Station guide: Flashing', footer: 'Contents printed 2026-12-15 10:00. Replace the earlier contents page.' },
  });
  expect(ids(binder.sheets)).toEqual([1, 2, 3, 4, 5]);
  expect(binder.contents.topics.map(group => [group.topic, ids(group.items)])).toEqual([
    [topics[0], [1]], [topics[1], [3]], [topics[2], [2, 4, 5]],
  ]);
  for (const item of binder.contents.topics.flatMap(group => [group, ...group.items])) {
    expect(item.translations).toEqual({ pl: expect.stringMatching(/\S/), uk: expect.stringMatching(/\S/) });
  }
  const { questions } = await json(call(request, 'GET', api()));
  expect(questions.map(row => [row.id, row.state, row.printedAt])).toEqual([
    ...[1, 2, 3, 4, 5].map(id => [id, 'printed', today]), [6, 'open', null],
  ]);
  await open(page, '/print');
  await expect(page.getByTestId('print-now')).toHaveText('Print the whole binder');
  await expect(page.getByTestId('contents-item-5')).toContainText(retryQuestion);
});

test('[ORA-609-4] disable an empty binder and refuse to print open questions atomically', async ({ request, page }) => {
  const before = await question(request, 6);
  await refusal(call(request, 'GET', api(lathe) + '/print'), 409, emptyPrint);
  await refusal(call(request, 'POST', api(lathe) + '/print', {}), 409, emptyPrint);
  await refusal(call(request, 'POST', api() + '/print', { question: 6 }), 409, 'Only a closed or printed question can be printed.');
  await refusal(call(request, 'GET', api(boardIntake) + '/print?question=1'), 404, 'Question not found');
  expect(await question(request, 6)).toEqual(before);
  expect((await json(call(request, 'GET', api() + '/print'))).station.sheetPrintedAt).toBeNull();
  await open(page, '', lathe, woodcraft);
  await expect(page.getByTestId('print-binder')).toBeDisabled();
  await expect(page.getByText('None.', { exact: true })).toHaveCount(3);
  await open(page, '/print', lathe, woodcraft);
  await expect(page.getByTestId('print-empty')).toHaveText(emptyPrint);
  await expect(page.getByTestId('print-now')).toBeDisabled();
});

test('[ORA-610-1] save a talk from the review form and refuse an empty replacement', async ({ request, page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, '/review');
  await mobile(page, 'review-table');
  await expect(page.getByTestId('review-season')).toHaveText('Talk with the veteran, season 2026');
  const changed = page.getByTestId('field-changed');
  const text = 'The programmer was replaced.';
  await changed.fill(text);
  await page.getByTestId('save-talk').click();
  await expect(page.getByTestId('banner-talk')).toContainText('Talk saved.');
  const error = "Write down at least one of the veteran's answers.";
  await refusal(call(request, 'PUT', talkPath(), { changed: '  ' }, hallActor), 400, error);
  const review = await json(call(request, 'GET', api() + '/review'));
  expect(review).toMatchObject({ station: { id: flashing }, season: '2026', talk: { ...emptyTalk, changed: text } });
  await page.reload();
  await expect(changed).toHaveValue(text);
});

test('[ORA-610-2] replace a talk within its season and isolate stations and September boundaries', async ({ request }) => {
  const flash = { ...emptyTalk, changed: 'The programmer was replaced.' };
  const solder = { ...emptyTalk, missing: 'Add a page on the extractor.' };
  const replacement = { ...emptyTalk, wrong: 'The spare trays moved.' };
  const january = { ...emptyTalk, changed: 'The blue drawer is labelled.' };
  expect(await json(call(request, 'PUT', talkPath(), flash))).toEqual({ season: '2026', talk: flash, message: 'Talk saved.' });
  await json(call(request, 'PUT', talkPath(soldering), solder));
  await json(call(request, 'PUT', talkPath(), replacement));
  expect((await json(call(request, 'GET', api() + '/review'))).talk).toEqual(replacement);
  await freezeClock(request, '2027-01-10T09:00:00Z');
  expect(await json(call(request, 'PUT', talkPath(), january))).toEqual({ season: '2026', talk: january, message: 'Talk saved.' });
  expect((await json(call(request, 'GET', api(soldering) + '/review'))).talk).toEqual(solder);
  await freezeClock(request, '2026-08-31T23:59:59Z');
  expect(await json(call(request, 'GET', api() + '/review'))).toMatchObject({ season: '2025', talk: null });
  await freezeClock(request, '2026-09-01T00:00:00Z');
  expect(await json(call(request, 'GET', api() + '/review'))).toMatchObject({ season: '2026', talk: january });
});

test('[ORA-610-3] keep review notes private and reject invalid replacements', async ({ request }) => {
  const saved = { ...emptyTalk, missing: 'Add a diagram of the drawer.' };
  await json(call(request, 'PUT', talkPath(), saved));
  await refusal(call(request, 'PUT', talkPath(), { changed: 'Ask veteran Halvard' }), 400, privacyError);
  await refusal(call(request, 'PUT', talkPath(), { missing: 'Check it at 14:30' }), 400, privacyError);
  await refusal(call(request, 'PUT', talkPath(), { wrong: 'Check it on the night shift' }), 400, privacyError);
  const { talk, rows } = await json(call(request, 'GET', api() + '/review'));
  expect(talk).toEqual(saved);
  noPersonalFields(rows);
});

test('[ORA-611-1] confirm a printed sheet and correct it through the review link', async ({ request, page }) => {
  const before = await question(request, 1);
  await open(page, '/review');
  await expect(page.getByTestId('review-checked-1')).toHaveText('2026-10-06');
  await expect(page.getByTestId('confirm-6')).toHaveCount(0);
  await page.getByTestId('confirm-1').click();
  await expect(page.getByTestId('review-checked-1')).toHaveText(today);
  expect(await question(request, 1)).toEqual({ ...before, checkedAt: today });
  await refusal(call(request, 'POST', qPath(6) + '/confirm', {}, hallActor), 409, 'An open question has no answer to confirm.');
  expect(await question(request, 6)).toMatchObject({ state: 'open', checkedAt: null });
  const correct = page.getByTestId('correct-1');
  await expect(correct).toHaveAttribute('href', '#' + route() + '/questions/1');
  await correct.click();
  await expect(page.getByTestId('note-printed')).toBeVisible();
  await page.getByTestId('field-answer-en').fill(answer);
  await page.getByTestId('field-readback').check();
  await page.getByTestId('save-answer').click();
  await expect(page.getByTestId('banner-reprint')).toContainText('The sheet is already in the binder. Print it again and replace it.');
  await expect(page.getByTestId('answer-state')).toHaveText('Closed');
  expect(await question(request, 1)).toMatchObject({ state: 'closed', answer, printedAt: '2026-10-06' });
});

test('[ORA-611-2] require a second press to remove, with cancellation and server enforcement', async ({ page, request }) => {
  await open(page, '/review');
  await page.getByTestId('remove-3').click();
  await expect(page.getByTestId('remove-yes-3')).toHaveText('Remove for good');
  expect((await question(request, 3)).state).toBe('printed');
  await page.getByTestId('remove-no-3').click();
  await expect(page.getByTestId('remove-yes-3')).toHaveCount(0);
  await page.getByTestId('remove-3').click();
  await page.getByTestId('remove-yes-3').click();
  await expect(page.getByTestId('review-row-3')).toHaveCount(0);
  await expect(page.getByTestId('banner-review')).toContainText(
    '"May I change the firmware version myself?" is removed from the binder. It will not be in the next print.',
  );
  await refusal(call(request, 'GET', qPath(3)), 404, 'Question not found');
  const preview = await json(call(request, 'GET', api() + '/print'));
  expect(ids(preview.sheets)).toEqual([1, 2, 4, 5]);
  await refusal(call(request, 'DELETE', qPath(6)), 400, 'Press Remove for good to confirm.');
  expect((await question(request, 6)).state).toBe('open');
  expect(await json(call(request, 'DELETE', qPath(6) + '?confirm=yes'))).toMatchObject({ removed: 6 });
  await refusal(call(request, 'GET', qPath(6)), 404, 'Question not found');
  await refusal(call(request, 'DELETE', qPath(9) + '?confirm=yes'), 404, 'Question not found');
});
