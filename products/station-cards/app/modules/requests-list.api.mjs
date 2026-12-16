// Change request list. Derived state only: request_closure and request_card views, nothing stored.
const STEP_STOP = 'Board changed, STOP cards up';

export const requestCode = id => 'R-' + id;

export const roundDays = days => (days === null || days === undefined ? null : Math.round(days * 10) / 10);

export function buildProgress(cards) {
  const total = cards.length;
  const updated = cards.filter(c => c.status !== 'needs_update').length;
  const replaced = cards.filter(c => c.status === 'current').length;
  return {
    total,
    steps: [
      { step: 1, label: STEP_STOP, done: true, informational: true },
      { step: 2, label: 'Updated', count: updated, total, done: updated === total },
      { step: 3, label: 'Paper replaced', count: replaced, total, done: replaced === total }
    ]
  };
}

const LIST_SQL = `
  SELECT cr.id, cr.created_at AS createdAt, cr.reason,
         rc.station_id AS stationId, s.name AS stationName,
         rc.hall_id AS hallId, h.name AS hallName,
         rc.board_id AS boardId, b.code AS boardCode, b.name AS boardName,
         rc.is_open AS isOpen, rc.first_closed_at AS firstClosedAt, rc.days_to_replace AS daysToReplace
  FROM change_request cr
  JOIN request_closure rc ON rc.request_id = cr.id
  JOIN station s ON s.id = rc.station_id
  JOIN hall h ON h.id = rc.hall_id
  JOIN board b ON b.id = rc.board_id
  ORDER BY cr.created_at DESC, cr.id DESC`;

const sameSpot = (a, b) => a.stationId === b.stationId && a.boardId === b.boardId;
// Older = earlier (created_at, id).
const isOlder = (a, b) => a.createdAt < b.createdAt || (a.createdAt === b.createdAt && a.id < b.id);
// Two requests at one spot overlap unless the older one was closed before the newer one was filed.
const overlaps = (a, b) => {
  const [older, newer] = isOlder(a, b) ? [a, b] : [b, a];
  return older.firstClosedAt === null || older.firstClosedAt > newer.createdAt;
};
const codesAsc = list => list.map(o => o.id).sort((x, y) => x - y).map(requestCode);

export function loadRequests(db, { id } = {}) {
  const rows = db.all(LIST_SQL);
  const peers = r => rows.filter(o => o.id !== r.id && sameSpot(o, r));
  return rows
    .filter(r => id === undefined || r.id === id)
    .map(r => {
      const open = Boolean(r.isOpen);
      const closedAt = open ? null : r.firstClosedAt;
      const cards = db.all('SELECT code, status FROM request_card WHERE request_id = ? ORDER BY card_id', r.id);
      return {
        id: r.id,
        code: requestCode(r.id),
        createdAt: r.createdAt,
        hall: { id: r.hallId, name: r.hallName },
        station: { id: r.stationId, name: r.stationName },
        board: { id: r.boardId, code: r.boardCode, name: r.boardName },
        reason: r.reason,
        state: open ? 'open' : 'closed',
        cards,
        progress: buildProgress(cards),
        closedAt,
        daysToReplace: closedAt ? roundDays(r.daysToReplace) : null,
        alsoUnder: open ? codesAsc(peers(r).filter(o => o.isOpen && overlaps(r, o))) : [],
        reopenedBy: open && r.firstClosedAt !== null
          ? codesAsc(peers(r).filter(o => isOlder(r, o) && !overlaps(r, o)))
          : []
      };
    });
}

export const routes = [
  {
    method: 'GET', path: '/api/requests', perm: 'PERM-03',
    handler: ctx => {
      const requests = loadRequests(ctx.db);
      return { requests, openCount: requests.filter(r => r.state === 'open').length };
    }
  },
  {
    method: 'GET', path: '/api/requests/open-count', perm: 'PERM-03',
    handler: ctx => ({ count: ctx.db.get('SELECT COUNT(*) AS count FROM request_closure WHERE is_open = 1').count })
  }
];
