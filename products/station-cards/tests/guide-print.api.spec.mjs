import { expect, test } from '@playwright/test';
import { asRole, freezeClock, resetDb } from './helpers.mjs';

const EN_5 = {
  question: 'Where does a board that failed to flash go?',
  answer: 'Put it in the red «Retry» tray on the right. Do not flash it a second time yourself.',
};
const SANTA = { headers: asRole('santa') };
const FOOTER_5 = 'Checked by: setup technician, 2026-12-12. Printed 2026-12-15 10:00.';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

async function getJson(request, path) {
  const response = await request.get(path, SANTA);
  return { status: response.status(), body: await response.json() };
}

test('[AC-6091] preview labels the sheet and shows no print stamp yet', async ({ request }) => {
  const { body: q5 } = await getJson(request, '/api/stations/4/guide/questions/5');
  const { pl, uk } = q5.question.translations;
  const { status, body } = await getJson(request, '/api/stations/4/guide/print?question=5');
  expect(status).toBe(200);
  expect(body).toMatchObject({ mode: 'sheet', printed: false, station: { id: 4, name: 'Flashing', sheetPrintedAt: null } });
  expect(body.sheets).toHaveLength(1);
  const [sheet] = body.sheets;
  expect(sheet).toMatchObject({ heading: 'Flashing · When something is wrong', question: EN_5.question, footer: FOOTER_5 });
  expect(sheet.blocks.map(b => b.code)).toEqual(['en', 'pl', 'uk']);
  expect(sheet.blocks[0]).toMatchObject({ label: 'English', answer: EN_5.answer });
  expect(sheet.blocks[1]).toMatchObject({ label: 'Polish', question: pl.question, answer: pl.answer, kind: 'machine', caption: '(Polish, machine translation)' });
  expect(sheet.blocks[1].question).not.toBe(EN_5.question);
  expect(sheet.blocks[2]).toMatchObject({ label: 'Ukrainian', question: uk.question, answer: uk.answer, kind: 'machine', caption: '(Ukrainian, machine translation)' });
});

test('[AC-6091] printing question 5 stamps the question and the station', async ({ request }) => {
  const before = await getJson(request, '/api/stations/4/guide/print');
  expect(before.body.station.sheetPrintedAt).toBeNull();
  const response = await request.post('/api/stations/4/guide/print', { ...SANTA, data: { question: 5 } });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toMatchObject({ mode: 'sheet', printed: true, printedAt: '2026-12-15 10:00', station: { sheetPrintedAt: '2026-12-15T10:00:00Z' } });
  expect(body.sheets[0].footer).toBe(FOOTER_5);
  const { body: q5 } = await getJson(request, '/api/stations/4/guide/questions/5');
  expect(q5.question).toMatchObject({ state: 'printed', printedAt: '2026-12-15' });
});

test('[AC-6092] a corrected Polish answer is labelled corrected and Ukrainian stays machine', async ({ request }) => {
  const fix = await request.post('/api/stations/4/guide/questions/5/answer', {
    ...SANTA,
    data: { answer: EN_5.answer, readBack: true, translations: { pl: { answer: 'Połóż ją na tacy Retry.' } } },
  });
  expect(fix.ok()).toBeTruthy();
  const { body } = await getJson(request, '/api/stations/4/guide/print?question=5');
  const [, pl, uk] = body.sheets[0].blocks;
  expect(pl).toMatchObject({ code: 'pl', answer: 'Połóż ją na tacy Retry.', kind: 'corrected', caption: '(Polish, corrected translation)' });
  expect(uk).toMatchObject({ code: 'uk', kind: 'machine', caption: '(Ukrainian, machine translation)' });
});

test('[AC-6092] a language with no stored text prints the English as machine translation', async ({ request }) => {
  const { status, body } = await getJson(request, '/api/stations/1/guide/print?question=9');
  expect(status).toBe(200);
  const [sheet] = body.sheets;
  expect(sheet.blocks.map(b => b.code)).toEqual(['en', 'fr', 'pl', 'uk']);
  const en = sheet.blocks[0];
  const fr = sheet.blocks.find(b => b.code === 'fr');
  expect(fr).toMatchObject({ label: 'French', question: sheet.question, answer: en.answer, kind: 'machine', caption: '(French, machine translation)' });
  for (const block of sheet.blocks) {
    expect(block.answer.trim()).not.toBe('');
    expect(block.answer).not.toContain('Translation to come.');
  }
});

test('[AC-6093] the whole binder prints contents and five sheets and leaves question 6 open', async ({ request }) => {
  const response = await request.post('/api/stations/4/guide/print', { ...SANTA, data: {} });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toMatchObject({ mode: 'binder', printed: true, printedAt: '2026-12-15 10:00' });
  expect(body.sheets.map(s => s.id)).toEqual([1, 2, 3, 4, 5]);
  expect(body.contents.title).toBe('Station guide: Flashing');
  expect(body.contents.footer).toBe('Contents printed 2026-12-15 10:00. Replace the earlier contents page.');
  expect(body.contents.topics.map(t => [t.topic, t.items.map(i => i.id)])).toEqual([
    ['Places and materials', [1]],
    ['How the work goes', [3]],
    ['When something is wrong', [2, 4, 5]],
  ]);
  expect(body.contents.topics[0].translations).toEqual({ pl: 'Miejsca i materiały', uk: 'Місця й матеріали' });
  expect(body.contents.topics[2].translations.pl).toBe('Gdy coś jest nie tak');
  expect(Object.keys(body.contents.topics[0].items[0].translations)).toEqual(['pl', 'uk']);
  for (const id of [1, 2, 3, 4, 5]) {
    const { body: q } = await getJson(request, `/api/stations/4/guide/questions/${id}`);
    expect(q.question).toMatchObject({ state: 'printed', printedAt: '2026-12-15' });
  }
  const { body: q6 } = await getJson(request, '/api/stations/4/guide/questions/6');
  expect(q6.question.state).toBe('open');
});

test('[AC-6094] nothing to print is refused and a refused print changes nothing', async ({ request }) => {
  const lathe = await getJson(request, '/api/stations/11/guide/print');
  expect(lathe.status).toBe(409);
  expect(lathe.body).toEqual({ error: 'Nothing to print: no question is closed or printed.' });
  const lathePost = await request.post('/api/stations/11/guide/print', { ...SANTA, data: {} });
  expect(lathePost.status()).toBe(409);
  expect(await lathePost.json()).toEqual({ error: 'Nothing to print: no question is closed or printed.' });
  const open = await request.post('/api/stations/4/guide/print', { ...SANTA, data: { question: 6 } });
  expect(open.status()).toBe(409);
  expect(await open.json()).toEqual({ error: 'Only a closed or printed question can be printed.' });
  const { body: q6 } = await getJson(request, '/api/stations/4/guide/questions/6');
  expect(q6.question.state).toBe('open');
  const { body: flashing } = await getJson(request, '/api/stations/4/guide/print');
  expect(flashing.station.sheetPrintedAt).toBeNull();
});

test('[AC-6091] the contents page groups printed questions 1 to 5 under their topics', async ({ request }) => {
  const response = await request.post('/api/stations/4/guide/print', { ...SANTA, data: { question: 5 } });
  expect(response.status()).toBe(200);
  const { contents } = await response.json();
  expect(contents.topics.map(t => [t.topic, t.items.map(i => i.id)])).toEqual([
    ['Places and materials', [1]],
    ['How the work goes', [3]],
    ['When something is wrong', [2, 4, 5]],
  ]);
});

test('[AC-6093] contents items carry the stored Polish and Ukrainian questions', async ({ request }) => {
  const response = await request.post('/api/stations/4/guide/print', { ...SANTA, data: {} });
  expect(response.status()).toBe(200);
  const { contents } = await response.json();
  const item = contents.topics[0].items[0];
  expect(item.id).toBe(1);
  const { body: q1 } = await getJson(request, '/api/stations/4/guide/questions/1');
  expect(q1.question.translations.pl.question).not.toBe(q1.question.question);
  expect(item.translations.pl).toBe(q1.question.translations.pl.question);
  expect(item.translations.uk).toBe(q1.question.translations.uk.question);
});

test('[AC-6093] binder contents carry Polish and Ukrainian for every topic and all five questions', async ({ request }) => {
  const response = await request.post('/api/stations/4/guide/print', { ...SANTA, data: {} });
  expect(response.status()).toBe(200);
  const { contents } = await response.json();
  expect(contents.topics.map(t => [t.topic, t.translations])).toEqual([
    ['Places and materials', { pl: 'Miejsca i materiały', uk: 'Місця й матеріали' }],
    ['How the work goes', { pl: 'Kolejność pracy', uk: 'Порядок роботи' }],
    ['When something is wrong', { pl: 'Gdy coś jest nie tak', uk: 'Коли щось не так' }],
  ]);
  const items = contents.topics.flatMap(t => t.items);
  expect(items.map(i => i.id).sort()).toEqual([1, 2, 3, 4, 5]);
  for (const item of items) {
    const { status, body } = await getJson(request, `/api/stations/4/guide/questions/${item.id}`);
    expect(status).toBe(200);
    const { pl, uk } = body.question.translations;
    for (const text of [pl.question, uk.question]) {
      expect(text.trim()).not.toBe('');
      expect(text).not.toBe(body.question.question);
    }
    expect(item.translations).toEqual({ pl: pl.question, uk: uk.question });
  }
});
