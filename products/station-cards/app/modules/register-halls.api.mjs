const HALL_SQL = `
SELECT h.id, h.name, h.icon,
  (SELECT COUNT(*) FROM station s WHERE s.hall_id = h.id AND s.retired = 0) AS stations,
  COALESCE(ht.bell, 0) AS redBell,
  COALESCE(ht.yellow_bell, 0) AS yellowBell
FROM hall h LEFT JOIN hall_tile ht ON ht.hall_id = h.id
WHERE h.retired = 0`;

const TILE_SQL = `
SELECT st.station_id AS id, st.hall_id AS hallId, st.station AS name, st.responsible,
  COALESCE(st.workers, 0) AS workers, COALESCE(st.cards, 0) AS cards,
  COALESCE(st.bell, 0) AS redBell, COALESCE(st.yellow_bell, 0) AS yellowBell,
  COALESCE(st.open_notes, 0) AS openNotes,
  (SELECT COUNT(*) FROM guide_question gq WHERE gq.station_id = st.station_id AND gq.state = 'printed') AS guideSheets
FROM station_tile st JOIN station s ON s.id = st.station_id
WHERE s.retired = 0`;

const toHall = r => ({ id: r.id, name: r.name, icon: r.icon ?? null, stations: r.stations, redBell: r.redBell, yellowBell: r.yellowBell });

const toTile = r => ({ id: r.id, hallId: r.hallId, name: r.name, responsible: r.responsible ?? null, workers: r.workers, cards: r.cards, redBell: r.redBell, yellowBell: r.yellowBell, openNotes: r.openNotes, guideSheets: r.guideSheets });

export function listHalls(db, hallScope) {
  const scope = hallScope ?? null;
  return db.all(`${HALL_SQL} AND (? IS NULL OR h.id = ?) ORDER BY h.id`, scope, scope).map(toHall);
}

export function getHall(db, hallId) {
  if (hallId == null) return null;
  const row = db.get(`${HALL_SQL} AND h.id = ?`, hallId);
  return row ? toHall(row) : null;
}

export function stationTiles(db, { hallId = null, stationId = null } = {}) {
  if ((hallId == null) === (stationId == null)) throw new TypeError('Pass exactly one of hallId or stationId');
  const byHall = hallId != null;
  const sql = `${TILE_SQL} AND ${byHall ? 'st.hall_id = ?' : 'st.station_id = ?'} ORDER BY st.station_id`;
  return db.all(sql, byHall ? hallId : stationId).map(toTile);
}

export const routes = [
  { method: 'GET', path: '/api/halls', perm: 'PERM-01', handler: ctx => ({ halls: listHalls(ctx.db, ctx.hallScope) }) },
  {
    method: 'GET', path: '/api/halls/:hallId', perm: 'PERM-01',
    handler: ctx => {
      const id = /^\d+$/.test(ctx.params.hallId) ? Number(ctx.params.hallId) : null;
      const hall = getHall(ctx.db, id);
      if (!hall) return ctx.fail(404, 'Hall not found');
      return { hall, stations: stationTiles(ctx.db, { hallId: id }) };
    }
  }
];
