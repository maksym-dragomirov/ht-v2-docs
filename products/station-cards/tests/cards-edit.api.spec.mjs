import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

const three = { en: 'a\nb\nc', pl: 'p1\np2\np3', uk: 'u1\nu2\nu3' };
const k100 = { en: 'a\nb\nc', pl: 'a\nb\nc', uk: 'a\nb\nc' };
const card = async (request, code, lang = 'en') =>
  (await request.get(`/api/cards/${code}?language=${lang}`, { headers: asRole('santa') })).json();
const history = async (request, code) =>
  (await request.get(`/api/cards/${code}/history`, { headers: asRole('santa') })).json();

test('[AC-2031] saving K-021 at revision 1 gives revision 2 needing replacement', async ({ request }) => {
  const before = await history(request, 'K-021');
  const save = await request.put('/api/cards/K-021', { headers: asRole('santa'), data: { revision: 1, steps: three } });
  expect(save.status()).toBe(200);
  expect(await save.json()).toEqual({ code: 'K-021', revision: 2, status: 'needs_replacement', stepCount: 3 });
  for (const [language, steps] of Object.entries(three)) {
    expect(await card(request, 'K-021', language)).toMatchObject({
      revision: 2, status: 'needs_replacement', text: { stored: true, steps: steps.split('\n') },
    });
  }
  const after = await history(request, 'K-021');
  expect(after.rows).toHaveLength(before.rows.length + 1);
  expect(after.rows[0]).toMatchObject({ revision: 2, status: 'needs_replacement', request: 'R-2' });
});

test('[AC-2031] K-014 and K-015 at revision 2 become revision 3 with no request', async ({ request }) => {
  for (const code of ['K-014', 'K-015']) {
    const before = await history(request, code);
    const save = await request.put(`/api/cards/${code}`, { headers: asRole('santa'), data: { revision: 2, steps: three } });
    expect(save.status(), code).toBe(200);
    expect(await save.json()).toMatchObject({ code, revision: 3, status: 'needs_replacement' });
    const after = await history(request, code);
    expect(after.rows).toHaveLength(before.rows.length + 1);
    expect(after.rows[0]).toMatchObject({ revision: 3, status: 'needs_replacement', request: null });
  }
});

test('[AC-2032] blank lines and padding are dropped before counting', async ({ request }) => {
  const steps = { en: 'one\ntwo\nthree\nfour', pl: '  jeden \n\n dwa\n trzy \ncztery\n  \n', uk: 'a\nb\nc\nd' };
  const save = await request.put('/api/cards/K-021', { headers: asRole('santa'), data: { revision: 1, steps } });
  expect(save.status()).toBe(200);
  expect(await save.json()).toMatchObject({ revision: 2, stepCount: 4 });
  expect((await card(request, 'K-021', 'pl')).text.steps).toEqual(['jeden', 'dwa', 'trzy', 'cztery']);
});

test('[AC-2041] invalid edits answer 400 and save nothing', async ({ request }) => {
  const bad = [
    { steps: { en: ' ', pl: 'a', uk: 'a' }, error: 'The English instruction cannot be empty.' },
    { steps: { en: 'a\nb\nc\nd', pl: 'a\nb\nc', uk: 'a\nb\nc\nd' }, error: 'Every language must have as many steps as the English (4).' },
  ];
  for (const { steps, error } of bad) {
    const before = await card(request, 'K-021');
    const h0 = await history(request, 'K-021');
    const r = await request.put('/api/cards/K-021', { headers: asRole('santa'), data: { revision: before.revision, steps } });
    expect(r.status(), error).toBe(400);
    expect(await r.json()).toEqual({ error });
    expect(await card(request, 'K-021')).toMatchObject({ revision: before.revision, status: before.status });
    expect((await history(request, 'K-021')).rows).toHaveLength(h0.rows.length);
  }
});

test('[AC-2041] K-100 without French is refused and with French is accepted', async ({ request }) => {
  const before = await card(request, 'K-100');
  const refused = await request.put('/api/cards/K-100', { headers: asRole('santa'), data: { revision: before.revision, steps: k100 } });
  expect(refused.status()).toBe(400);
  expect(await refused.json()).toEqual({ error: 'Every language must have as many steps as the English (3).' });
  expect(await card(request, 'K-100')).toMatchObject({ revision: before.revision });
  const saved = await request.put('/api/cards/K-100', { headers: asRole('santa'), data: { revision: before.revision, steps: { ...k100, fr: 'a\nb\nc' } } });
  expect(saved.status()).toBe(200);
  expect((await card(request, 'K-100', 'fr')).text.stored).toBe(true);
});
