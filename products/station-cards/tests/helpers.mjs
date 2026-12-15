// Platform-supplied test helpers. Locked: epics import these and add their own helpers in
// their own files. No dependencies, so unit tests can import it too.

/** Facts about the demo seed (seed/001_demo.sql), from the prototype. */
export const SEED = {
  counts: { halls: 6, stations: 24, cards: 65, requests: 5 },
  halls: { electronics: 1, woodcraft: 2, textiles: 3, books: 4, assembly: 5, repair: 6 },
  // Electronics' nine stations are ids 1-9; Lathe (11), Stuffing (15) and Ribbons and bows have no responsible.
  stations: {
    boardIntake: 1, componentFitting: 2, soldering: 3, flashing: 4, moduleAssembly: 5,
    calibration: 6, testing: 7, boardRepair: 8, finalCheck: 9, cutting: 10, lathe: 11
  },
  stationsWithoutResponsible: ['Lathe', 'Stuffing', 'Ribbons and bows'],
  cards: { solderConnector: 'K-014', inspectJoints: 'K-015', fitTerminal: 'K-021' },
  boards: { controller: 'EL-01', power: 'EL-02', radio: 'EL-04', sensor: 'EL-05', sound: 'EL-06' },
  // R-4 (Woodcraft, WC-01 at Cutting) is closed: 2.1 days from request to paper replaced.
  requests: { open: [1, 2, 3, 5], closed: 4, closedDays: 2.1 },
  // Starting bells: red = cards not current, yellow = open guide questions.
  bells: {
    electronicsRed: 4, electronicsYellow: 4,
    stationsRed: { soldering: 2, flashing: 1, boardRepair: 3 }
  },
  notes: 4,
  guideQuestions: 26
};

export const ROLES = ['santa', 'board-changer', 'halls-admin', 'hall-responsible', 'station-responsible', 'anyone'];

/** Headers that make a request act as `role` (x-hall only for hall-scoped roles). */
export function asRole(role, { hall } = {}) {
  const headers = { 'x-role': role };
  if (hall !== undefined && hall !== null) headers['x-hall'] = String(hall);
  return headers;
}

async function post(request, path, data) {
  const response = await request.post(path, { data });
  if (!response.ok()) throw new Error(`${path} failed with ${response.status()}`);
  return response.json();
}

/** Drop and recreate the database from migrations and seed, and unfreeze the clock. Call in beforeEach. */
export const resetDb = request => post(request, '/api/test/reset');

/** Freeze the server clock (ctx.now()) at an ISO UTC time, e.g. '2026-12-15T10:00:00Z'. Pass null to unfreeze. */
export const freezeClock = (request, iso) => post(request, '/api/test/clock', { now: iso });

/** Open `hash` (e.g. '#/halls/1') acting as `role`. sessionStorage is set before the app loads. */
export async function gotoAs(page, role, hash = '#/', { hall } = {}) {
  await page.goto('/api/health'); // same origin, no app: lets us seed sessionStorage first
  await page.evaluate(([r, h]) => {
    sessionStorage.setItem('sc.role', r);
    if (h) sessionStorage.setItem('sc.hall', String(h)); else sessionStorage.removeItem('sc.hall');
  }, [role, hall ?? null]);
  await page.goto('/' + hash);
  await page.locator('body[data-ready="true"]').waitFor();
}
