// Roles, permission matrix and page-level matrix. Pure data and functions, shared by the server
// (app/permissions.mjs re-exports it) and the browser (served as /shared/permissions.mjs).
// Decision D-P03: sign-in is out of scope (ROQ-21); the role arrives in a header.

export const ROLES = ['santa', 'board-changer', 'halls-admin', 'hall-responsible', 'station-responsible', 'anyone'];
export const ROLE_LABELS = {
  santa: 'Santa',
  'board-changer': 'Board changer',
  'halls-admin': 'Halls administrator',
  'hall-responsible': 'Hall responsible',
  'station-responsible': 'Station responsible',
  anyone: 'Anyone at the station'
};
/** Roles limited to one hall (x-hall header). */
export const SCOPED_ROLES = ['hall-responsible', 'station-responsible'];

export const PERMS = {
  'PERM-01': 'Read register, cards, queues, guide, stations',
  'PERM-02': 'Edit card, confirm replacement, read and handle notes, answer guide questions',
  'PERM-03': 'File change request, list requests',
  'PERM-04': 'Read the report',
  'PERM-05': 'Leave a near-miss note'
};
/** Values a route may declare as `perm`. PERM-06 (redirects) is UI-only; PERM-07 is this check. */
export const ROUTE_PERMS = [...Object.keys(PERMS), 'public'];

// 'all' = every hall, 'own' = the hall in x-hall. Station responsible is treated like a halls
// administrator scoped to one hall in this build (requirements section 8; ROQ-05, ROQ-21).
const OWN = { 'hall-responsible': 'own', 'station-responsible': 'own' };
const MATRIX = {
  'PERM-01': { santa: 'all', 'halls-admin': 'all', ...OWN },
  'PERM-02': { santa: 'all', 'halls-admin': 'all', ...OWN },
  'PERM-03': { santa: 'all', 'board-changer': 'all' },
  'PERM-04': { santa: 'all' },
  'PERM-05': { santa: 'all', 'halls-admin': 'all', ...OWN, anyone: 'all' }
};

const same = (a, b) => String(a) === String(b);

/**
 * May `role` do `perm`? `hallId` is the hall of the resource (omit when not known yet);
 * `actorHall` is the actor's own hall (x-hall). Scoped roles need an actorHall and, when a
 * hallId is given, it must be that hall.
 */
export function can(role, perm, { hallId, actorHall } = {}) {
  if (perm === 'public') return true;
  const level = MATRIX[perm]?.[role];
  if (level === 'all') return true;
  if (level === 'own') return actorHall != null && (hallId == null || same(hallId, actorHall));
  return false;
}

// Page sections reserved for the epics. A page's section is `page.section` or the first segment
// of its route. Sections not listed here are checked by `perm` only.
const ALL_SECTIONS = ['halls', 'stations', 'workers', 'admin', 'cards', 'cards-queue', 'requests', 'report'];
const OFFICE = ['halls', 'stations', 'workers', 'cards', 'cards-queue'];
const SECTIONS = {
  santa: ALL_SECTIONS,
  'board-changer': ['requests'],
  'halls-admin': [...OFFICE, 'admin'],
  'hall-responsible': OFFICE,
  'station-responsible': OFFICE,
  anyone: []
};

/** Page-level matrix: which reserved sections a role may open, and where it lands. */
export function pagesFor(role, hall) {
  const sections = SECTIONS[role] ?? [];
  let landing = '#/halls';
  if (role === 'board-changer') landing = '#/requests';
  else if (role === 'anyone') landing = '#/home';
  else if (SCOPED_ROLES.includes(role)) landing = hall != null ? `#/halls/${hall}` : '#/halls';
  return { sections: [...sections], landing };
}

/** May this role open a page? `page` = { id, route, perm, section? }; `hallId` = a hall in the URL if any. */
export function canOpenPage(role, hall, page, hallId) {
  if (page.perm === 'public') return true;
  if (!can(role, page.perm, { hallId, actorHall: hall })) return false;
  const route = Array.isArray(page.route) ? page.route[0] : page.route;
  const section = page.section ?? route.split('/')[1];
  return !ALL_SECTIONS.includes(section) || pagesFor(role, hall).sections.includes(section);
}
