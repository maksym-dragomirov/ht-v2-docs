const SAMPLE_PATH = /^\/static\/[A-Za-z0-9._/-]+$/;

export function safeSampleUrl(path) {
  if (typeof path !== 'string' || !SAMPLE_PATH.test(path) || path.includes('..')) return null;
  return path;
}

export function requestCode(id) {
  return 'R-' + id;
}

const CARD_SQL = 'SELECT c.code, c.status, c.revision, c.sample_image, c.station_id, c.board_id, s.hall_id, b.code AS board_code, b.name AS board_name FROM card c JOIN station s ON s.id = c.station_id JOIN board b ON b.id = c.board_id WHERE c.code = ? AND c.retired = 0';
const LATEST_REQUEST_SQL = 'SELECT id, reason FROM change_request WHERE station_id = ? AND board_id = ? ORDER BY created_at DESC, id DESC LIMIT 1';

export const routes = [
  {
    method: 'GET',
    path: '/api/cards/:code/status',
    perm: 'PERM-01',
    handler(ctx) {
      const card = ctx.db.get(CARD_SQL, ctx.params.code);
      if (!card) return ctx.fail(404, 'Card not found');
      ctx.requireScope(card.hall_id);
      let request = null;
      if (card.status !== 'current') {
        const row = ctx.db.get(LATEST_REQUEST_SQL, card.station_id, card.board_id);
        if (row) request = { id: row.id, code: requestCode(row.id), reason: row.reason };
      }
      return {
        code: card.code,
        status: card.status,
        revision: card.revision,
        board: { code: card.board_code, name: card.board_name },
        request,
        sampleImage: safeSampleUrl(card.sample_image),
      };
    },
  },
];
