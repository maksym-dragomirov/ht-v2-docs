// Cards queues for the Cards tab. Derived from card, station, hall, board and responsible; read only.
const PERM = 'PERM-01';

const SQL = [
  'SELECT card.code, card.title, board.code AS board, hall.name AS hall, hall.id AS hallId,',
  '  station.name AS station, station.id AS stationId, responsible.role AS responsible, card.revision',
  'FROM card',
  'JOIN station ON station.id = card.station_id',
  'JOIN hall ON hall.id = station.hall_id',
  'JOIN board ON board.id = card.board_id',
  'LEFT JOIN responsible ON responsible.id = station.responsible_id',
  'WHERE card.retired = 0 AND card.status = ?',
  '  AND (? IS NULL OR station.hall_id = ?)',
  'ORDER BY hall.id, station.id, card.code'
].join(' ');

function queue(db, status, hallScope) {
  const rows = db.all(SQL, status, hallScope, hallScope).map(r => ({
    code: r.code,
    title: r.title,
    board: r.board,
    hall: r.hall,
    hallId: r.hallId,
    station: r.station,
    stationId: r.stationId,
    responsible: r.responsible ?? null,
    revision: Number(r.revision)
  }));
  return { count: rows.length, rows };
}

export function listQueues(db, hallScope) {
  return {
    update: queue(db, 'needs_update', hallScope),
    replace: queue(db, 'needs_replacement', hallScope)
  };
}

export function cardsCount(db, hallScope) {
  const { update, replace } = listQueues(db, hallScope);
  return update.count + replace.count;
}

export const routes = [
  { method: 'GET', path: '/api/queues/cards', perm: PERM, handler: ctx => listQueues(ctx.db, ctx.hallScope) },
  { method: 'GET', path: '/api/queues/cards-count', perm: PERM, handler: ctx => ({ count: cardsCount(ctx.db, ctx.hallScope) }) }
];
