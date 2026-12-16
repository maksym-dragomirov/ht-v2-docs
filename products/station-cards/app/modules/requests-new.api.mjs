import { loadRequests } from './requests-list.api.mjs';
const FIELDS = ['hallId', 'stationId', 'boardId', 'reason', 'stopCardTicked'];
const MSG = { hall: 'Choose a hall.', station: 'Choose a station.', board: 'Choose a board.', reason: 'Describe what changed (a few words at least).', long: 'Describe what changed in 500 characters or fewer.', tick: 'Tick that a STOP card hangs in place of the old card at every position.', noCards: 'This station has no cards for this board.' };

export function parseId(v) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export const boardLabel = (code, name, n) => `${code} \u00b7 ${name} (${n} ${n === 1 ? 'card' : 'cards'})`;

export function checkShape(body) {
  const b = body && typeof body === 'object' ? body : {};
  if (Object.keys(b).some(k => !FIELDS.includes(k))) return { error: 'Unexpected field.' };
  const hallId = parseId(b.hallId);
  if (hallId === null) return { error: MSG.hall };
  const stationId = parseId(b.stationId);
  if (stationId === null) return { error: MSG.station };
  const boardId = parseId(b.boardId);
  if (boardId === null) return { error: MSG.board };
  const reason = typeof b.reason === 'string' ? b.reason.trim() : '';
  if (reason.length < 5) return { error: MSG.reason };
  if (reason.length > 500) return { error: MSG.long };
  if (b.stopCardTicked !== true) return { error: MSG.tick };
  return { value: { hallId, stationId, boardId, reason } };
}

function dbError(db, { hallId, stationId, boardId }) {
  if (!db.get('SELECT id FROM hall WHERE id = ? AND retired = 0', hallId)) return MSG.hall;
  const station = db.get('SELECT hall_id AS hallId FROM station WHERE id = ? AND retired = 0', stationId);
  if (!station || station.hallId !== hallId) return MSG.station;
  if (!db.get('SELECT id FROM board WHERE id = ? AND retired = 0', boardId)) return MSG.board;
  if (!db.get('SELECT id FROM card WHERE station_id = ? AND board_id = ? AND retired = 0 LIMIT 1', stationId, boardId)) return MSG.noCards;
  return null;
}

export const routes = [
  { method: 'GET', path: '/api/request-options/halls', perm: 'PERM-03', handler: ctx => ({ halls: ctx.db.all('SELECT id, name FROM hall WHERE retired = 0 ORDER BY id') }) },
  { method: 'GET', path: '/api/request-options/stations', perm: 'PERM-03', handler: ctx => {
    const hallId = parseId(ctx.query.hallId);
    if (hallId === null) return ctx.fail(400, MSG.hall);
    if (!ctx.db.get('SELECT id FROM hall WHERE id = ? AND retired = 0', hallId)) return ctx.fail(404, 'Hall not found.');
    return { stations: ctx.db.all('SELECT id, name FROM station WHERE hall_id = ? AND retired = 0 ORDER BY id', hallId) };
  } },
  { method: 'GET', path: '/api/request-options/boards', perm: 'PERM-03', handler: ctx => {
    const stationId = parseId(ctx.query.stationId);
    if (stationId === null) return ctx.fail(400, MSG.station);
    if (!ctx.db.get('SELECT id FROM station WHERE id = ? AND retired = 0', stationId)) return ctx.fail(404, 'Station not found.');
    const boards = ctx.db.all(`SELECT b.id, b.code, b.name, COUNT(c.id) AS cardCount FROM board b JOIN card c ON c.board_id = b.id AND c.station_id = ? AND c.retired = 0 WHERE b.retired = 0 GROUP BY b.id ORDER BY b.code`, stationId);
    return { boards: boards.map(b => ({ ...b, label: boardLabel(b.code, b.name, b.cardCount) })) };
  } },
  { method: 'POST', path: '/api/requests', perm: 'PERM-03', handler: ctx => {
    const shape = checkShape(ctx.body);
    if (shape.error) return ctx.fail(400, shape.error);
    const { value } = shape;
    const out = ctx.db.tx(() => {
      const error = dbError(ctx.db, value);
      if (error) return { error };
      const pushedBack = ctx.db.all(`SELECT code FROM card WHERE station_id = ? AND board_id = ? AND retired = 0 AND status = 'needs_replacement' ORDER BY id`, value.stationId, value.boardId).map(r => r.code);
      ctx.db.run('INSERT INTO change_request (station_id, board_id, reason, stop_card_ticked, created_at) VALUES (?,?,?,1,?)', value.stationId, value.boardId, value.reason, ctx.iso());
      const { id } = ctx.db.get('SELECT last_insert_rowid() AS id');
      return { request: loadRequests(ctx.db, { id })[0], pushedBack };
    });
    return out.error ? ctx.fail(400, out.error) : ctx.json(201, out);
  } }
];
