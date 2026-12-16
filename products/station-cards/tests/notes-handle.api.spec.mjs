import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const SANTA = asRole('santa');
const K132 = 'The button test jig is loose again';
const station = async (request, id) => (await request.get(`/api/stations/${id}/notes`, { headers: SANTA })).json();
const postNote = (request, code, text) => request.post(`/api/cards/${code}/notes`, { data: { text }, headers: asRole('anyone') });

test('[AC-5041] open notes come first and a handled note drops below them', async ({ request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  await postNote(request, 'K-132', K132);
  const first = await station(request, 7);
  const newId = first.notes.find(n => n.code === 'K-132').id;
  expect(first.notes.length).toBe(2);
  expect(first.openCount).toBe(2);
  expect(first.notes.every(n => n.handled === false)).toBe(true);
  const post = await request.post(`/api/notes/${newId}/dealt-with`, { headers: SANTA });
  expect(post.status()).toBe(200);
  expect(await post.json()).toEqual({ id: newId, handled: true });
  const later = await station(request, 7);
  expect(later.notes[0]).toMatchObject({ id: 2, handled: false });
  expect(later.notes[1]).toMatchObject({ id: newId, handled: true });
  expect(later.openCount).toBe(1);
});

test('[AC-5041] repeating dealt-with keeps 200 and newer months sort first', async ({ request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  await postNote(request, 'K-132', K132);
  const oldId = (await station(request, 7)).notes.find(n => n.code === 'K-132').id;
  await request.post(`/api/notes/${oldId}/dealt-with`, { headers: SANTA });
  const again = await request.post(`/api/notes/${oldId}/dealt-with`, { headers: SANTA });
  expect(again.status()).toBe(200);
  await freezeClock(request, '2027-01-05T09:00:00Z');
  await postNote(request, 'K-133', 'Battery test reads low after each charge');
  await postNote(request, 'K-132', K132);
  const newer = (await station(request, 7)).notes.find(n => n.code === 'K-132' && n.month === '2027-01').id;
  await request.post(`/api/notes/${newer}/dealt-with`, { headers: SANTA });
  const list = await station(request, 7);
  const k133 = list.notes.find(n => n.code === 'K-133').id;
  expect(list.notes[0]).toMatchObject({ id: k133, month: '2027-01', handled: false });
  expect(list.notes[1]).toMatchObject({ id: 2, handled: false });
  expect(list.notes[2]).toMatchObject({ id: newer, month: '2027-01', handled: true });
  expect(list.notes.slice(2).every(n => n.handled)).toBe(true);
  expect(list.openCount).toBe(2);
});

test('[AC-5042] Lathe has no responsible and does not offer notes', async ({ request }) => {
  const body = await station(request, 11);
  expect(Object.keys(body).sort()).toEqual(['notes', 'offerReason', 'offered', 'openCount', 'responsible', 'station']);
  expect(body).toMatchObject({
    responsible: null,
    offered: false,
    openCount: 1,
    offerReason: 'Notes are not offered at this station: with so few people a note could point to one of them.'
  });
  expect(body.notes).toHaveLength(1);
  expect(body.notes[0]).toMatchObject({ id: 3, code: 'K-146', handled: false });
});

test('[AC-5042] Board intake has no notes and Testing names its responsible', async ({ request }) => {
  expect(await station(request, 1)).toMatchObject({ notes: [], openCount: 0 });
  expect(await station(request, 7)).toMatchObject({ responsible: 'quality technician', offered: true, offerReason: null });
});
