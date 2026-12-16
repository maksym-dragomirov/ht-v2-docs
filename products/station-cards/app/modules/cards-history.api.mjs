const STATUS_EVENTS = {
  current: 'Current (paper in place)',
  needs_update: 'Board changed, STOP card hangs',
  needs_replacement: 'New revision, paper waiting to be replaced',
};

export function eventLabel(status) {
  return Object.hasOwn(STATUS_EVENTS, status) ? STATUS_EVENTS[status] : status;
}

export function requestCode(id) {
  return id === null || id === undefined ? null : `R-${id}`;
}

function history(ctx) {
  const card = ctx.db.get(
    'SELECT c.id, c.code, c.title, c.retired, s.hall_id AS hallId FROM card c JOIN station s ON s.id = c.station_id WHERE c.code = ?',
    ctx.params.code,
  );
  if (!card) return ctx.fail(404, 'Card not found');
  ctx.requireScope(card.hallId);

  const rows = ctx.db.all(
    'SELECT id, at, revision, status, change_request_id AS requestId FROM card_history WHERE card_id = ? ORDER BY at DESC, id DESC',
    card.id,
  ).map(row => ({
    id: row.id,
    at: row.at,
    revision: row.revision,
    status: row.status,
    event: eventLabel(row.status),
    requestId: row.requestId,
    request: requestCode(row.requestId),
  }));

  return { code: card.code, title: card.title, retired: Boolean(card.retired), rows };
}

export const routes = [
  { method: 'GET', path: '/api/cards/:code/history', perm: 'PERM-01', handler: history },
];
