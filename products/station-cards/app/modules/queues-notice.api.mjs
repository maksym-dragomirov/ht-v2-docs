// Open change requests for the Cards queue notice. Derived and read only: no read state, no table.
const PERM = 'PERM-01';

const OPEN_CARDS = `(SELECT COUNT(*) FROM card c WHERE c.station_id = cr.station_id AND c.board_id = cr.board_id AND c.retired = 0 AND c.status <> 'current')`;

const SQL = `SELECT cr.id, cr.reason, cr.created_at AS createdAt, station.id AS stationId, station.name AS station,
  hall.id AS hallId, hall.name AS hall, board.code AS board, board.name AS boardName,
  responsible.role AS responsible, ${OPEN_CARDS} AS openCards
FROM change_request cr
JOIN station ON station.id = cr.station_id
JOIN hall ON hall.id = station.hall_id
JOIN board ON board.id = cr.board_id
LEFT JOIN responsible ON responsible.id = station.responsible_id
WHERE (? IS NULL OR station.hall_id = ?) AND ${OPEN_CARDS} > 0
ORDER BY cr.created_at DESC, cr.id DESC`;

export function openRequests(db, hallScope) {
  if (hallScope !== null && !(Number.isSafeInteger(hallScope) && hallScope > 0)) {
    throw new TypeError('hallScope must be null or a positive integer');
  }
  return db.all(SQL, hallScope, hallScope).map(r => ({
    id: Number(r.id),
    code: `R-${r.id}`,
    hallId: Number(r.hallId),
    hall: r.hall,
    stationId: Number(r.stationId),
    station: r.station,
    responsible: r.responsible ?? null,
    board: r.board,
    boardName: r.boardName,
    reason: r.reason,
    filedOn: String(r.createdAt).slice(0, 10),
    openCards: Number(r.openCards)
  }));
}

export const routes = [
  { method: 'GET', path: '/api/queues/notices', perm: PERM, handler: ctx => ({ requests: openRequests(ctx.db, ctx.hallScope) }) }
];
