import { expect, test } from '@playwright/test';
import { asRole, freezeClock, resetDb } from './helpers.mjs';

const board = asRole('board-changer');
const valid = { hallId: 1, stationId: 7, boardId: 5, reason: 'Sensor board rev C, new connector', stopCardTicked: true };
const TICK = 'Tick that a STOP card hangs in place of the old card at every position.';
const list = async request => (await request.get('/api/requests', { headers: board })).json();
const post = (request, data) => request.post('/api/requests', { headers: board, data });
const options = (request, path) => request.get(path, { headers: board });

test.beforeEach(({ request }) => resetDb(request));

test('[AC-3031] saving files R-6 at the frozen time with three cards', async ({ request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  const response = await post(request, valid);
  expect(response.status()).toBe(201);
  const { request: item, pushedBack } = await response.json();
  expect(item).toMatchObject({ id: 6, code: 'R-6', createdAt: '2026-12-15T10:00:00Z', state: 'open' });
  expect(item.cards.map(c => c.code)).toEqual(['K-131', 'K-132', 'K-133']);
  expect(Array.isArray(pushedBack)).toBe(true);
  expect((await list(request)).requests).toHaveLength(6);
});

test('[AC-3012] Testing lists only EL-05 and EL-06, each with 3 cards', async ({ request }) => {
  const body = await (await options(request, '/api/request-options/boards?stationId=7')).json();
  expect(body.boards.map(b => b.code)).toEqual(['EL-05', 'EL-06']);
  expect(body.boards[0].label).toBe('EL-05 · Sensor board (3 cards)');
  expect(body.boards[1].label).toContain('(3 cards)');
});

test('[AC-3012] Soldering labels EL-02 with the singular card count', async ({ request }) => {
  const body = await (await options(request, '/api/request-options/boards?stationId=3')).json();
  expect(body.boards.map(b => b.label)).toContain('EL-02 · Power (1 card)');
});

test('[AC-3012] halls list 6 halls and Electronics lists 9 stations', async ({ request }) => {
  const halls = await (await options(request, '/api/request-options/halls')).json();
  const stations = await (await options(request, '/api/request-options/stations?hallId=1')).json();
  expect(halls.halls).toHaveLength(6);
  expect(stations.stations).toHaveLength(9);
});

test('[AC-3012] option routes refuse a missing hall or station', async ({ request }) => {
  const noHall = await options(request, '/api/request-options/stations');
  expect(noHall.status()).toBe(400);
  expect(await noHall.json()).toEqual({ error: 'Choose a hall.' });
  const noStation = await options(request, '/api/request-options/boards');
  expect(noStation.status()).toBe(400);
  expect(await noStation.json()).toEqual({ error: 'Choose a station.' });
});

const tickRows = [
  ['a missing tick', { hallId: 1, stationId: 7, boardId: 5, reason: valid.reason }, TICK],
  ['a string tick', { ...valid, stopCardTicked: 'true' }, TICK],
  ['a numeric tick', { ...valid, stopCardTicked: 1 }, TICK],
  ['an extra field', { ...valid, filedBy: 'x' }, 'Unexpected field.'],
];
for (const [name, data, message] of tickRows) {
  test(`[AC-3032] refuses ${name} and saves nothing`, async ({ request }) => {
    const response = await post(request, data);
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: message });
    const after = await list(request);
    expect(after.requests).toHaveLength(5);
    expect(after.openCount).toBe(4);
  });
}

const rows41 = [
  ['no hall', { ...valid, hallId: null }, 'Choose a hall.'],
  ['no station', { ...valid, stationId: null }, 'Choose a station.'],
  ['no board', { ...valid, boardId: null }, 'Choose a board.'],
  ['a short reason', { ...valid, reason: 'abcd' }, 'Describe what changed (a few words at least).'],
  ['station 7 with hall 2', { ...valid, hallId: 2 }, 'Choose a station.'],
  ['WC-01 at Lathe', { hallId: 2, stationId: 11, boardId: 7, reason: valid.reason, stopCardTicked: true }, 'This station has no cards for this board.'],
];
for (const [name, data, message] of rows41) {
  test(`[AC-3041] refuses ${name} and saves nothing`, async ({ request }) => {
    const response = await post(request, data);
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: message });
    expect((await list(request)).requests).toHaveLength(5);
  });
}
