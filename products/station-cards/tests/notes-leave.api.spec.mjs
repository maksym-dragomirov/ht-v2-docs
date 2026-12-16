import { test, expect } from '@playwright/test';
import { asRole, resetDb } from './helpers.mjs';

const OFFER_REASON = 'Notes are not offered at this station: with so few people a note could point to one of them.';
const TEXT = 'The jig was loose at the bench.';
const post = (request, code, data, role = 'anyone') => request.post(`/api/cards/${code}/notes`, { headers: asRole(role), data });

test.beforeEach(({ request }) => resetDb(request));

test('[AC-5011] an anonymous note is accepted and K-014 is offered with its responsible', async ({ request }) => {
  const res = await post(request, 'K-014', { text: 'The tip is not the one on the card any more.' });
  expect(res.status()).toBe(201);
  expect(await res.json()).toEqual({ ok: true, message: 'Note left. Thank you.' });
  const offer = await request.get('/api/notes/offer/K-014', { headers: asRole('santa') });
  expect(offer.status()).toBe(200);
  expect(await offer.json()).toEqual({ code: 'K-014', title: 'Solder the connector', stationId: 3, station: 'Soldering', hallId: 1, hall: 'Electronics', responsible: 'setup technician', offered: true, reason: null });
});
// Unverified side effect: the stored row (no author, time or shift) is checked in the unit suite; no public read exists in this slice.

test('[AC-5021] a note under 10 characters after trimming is refused, 10 are accepted', async ({ request }) => {
  for (const text of ['Hot', '  123456789  ']) {
    const res = await post(request, 'K-014', { text }, 'santa');
    expect(res.status(), text).toBe(400);
    expect(await res.json()).toEqual({ error: 'Describe briefly what happened (a few words at least).' });
  }
  expect((await post(request, 'K-014', { text: '  1234567890  ' }, 'santa')).status()).toBe(201);
});

test('[AC-5031] a time or a named person is refused, a bare name passes', async ({ request }) => {
  const time = await post(request, 'K-014', { text: 'at 14:30 on the night shift the guard closes badly' }, 'santa');
  expect(time.status()).toBe(400);
  expect(await time.json()).toEqual({ error: 'Do not give a time or a shift: the note must be anonymous.' });
  const name = await post(request, 'K-014', { text: 'Ask veteran Halvard about the jig' }, 'santa');
  expect(name.status()).toBe(400);
  expect(await name.json()).toEqual({ error: 'Do not name a person: the note must be anonymous.' });
  expect((await post(request, 'K-014', { text: 'Ask Halvard about the jig' }, 'santa')).status()).toBe(201);
});

test('[AC-5051] a station with 2 workers is not offered and refuses posts with the reason', async ({ request }) => {
  const small = await request.get('/api/notes/offer/K-116', { headers: asRole('santa') });
  expect(await small.json()).toMatchObject({ offered: false, reason: OFFER_REASON });
  for (const code of ['K-116', 'K-146']) {
    const res = await post(request, code, { text: TEXT });
    expect(res.status(), code).toBe(409);
    expect(await res.json()).toEqual({ error: OFFER_REASON });
  }
  for (const code of ['K-014', 'K-150']) {
    const offer = await request.get(`/api/notes/offer/${code}`, { headers: asRole('santa') });
    expect(await offer.json()).toMatchObject({ offered: true, reason: null });
  }
});
