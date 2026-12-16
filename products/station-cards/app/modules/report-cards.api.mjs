import { cell, readMinGroupSize } from './report-privacy.api.mjs';

export function listReportHalls(db) {
  return db.all('SELECT id, name FROM hall WHERE retired = 0 ORDER BY id');
}

export function findReportHall(db, idParam) {
  if (!/^[1-9][0-9]*$/.test(idParam)) return null;
  return db.get('SELECT id, name FROM hall WHERE id = ? AND retired = 0', idParam) ?? null;
}

export function reportMonths(db, currentMonth) {
  const months = db.all(`
    SELECT month FROM near_miss_note
    UNION SELECT month FROM guide_ask_count
    UNION SELECT ?
    ORDER BY month DESC LIMIT 12
  `, currentMonth);
  return months.reverse().map(({ month }) => month);
}

export function requestOutcomes(db, hallId) {
  const flags = db.all(`
    SELECT cr.id, cr.created_at, st.responsible_id IS NOT NULL AS has_role,
      (SELECT h.at FROM card_history h
       WHERE h.card_id = flag.card_id AND h.status = 'current' AND h.id > flag.id
       ORDER BY h.id LIMIT 1) AS replaced_at
    FROM card_history flag
    JOIN change_request cr ON cr.id = flag.change_request_id
    JOIN station st ON st.id = cr.station_id
    JOIN card c ON c.id = flag.card_id AND c.retired = 0
    WHERE flag.status = 'needs_update' AND st.hall_id = ?
    ORDER BY cr.id
  `, hallId);
  const requests = new Map();
  for (const { id, created_at, has_role, replaced_at } of flags) {
    if (!requests.has(id)) {
      requests.set(id, { id, hasRole: Boolean(has_role), open: false, days: 0 });
    }
    const request = requests.get(id);
    if (replaced_at === null) {
      request.open = true;
      request.days = null;
    } else if (!request.open) {
      const days = (Date.parse(replaced_at) - Date.parse(created_at)) / 86400000;
      request.days = Math.max(request.days, days);
    }
  }
  return [...requests.values()];
}

export function daysCell(daysList) {
  const requests = daysList.length;
  if (requests === 0) return { average: null, requests, text: '—' };
  const average = Math.round(daysList.reduce((sum, days) => sum + days, 0) / requests * 10) / 10;
  return { average, requests, text: `${average.toFixed(1)} (${requests} ${requests === 1 ? 'request' : 'requests'})` };
}

export function buildCardsReport(db, hallId, { k, source, month }) {
  const stations = db.get(`
    SELECT COUNT(responsible_id) AS stations_with_role, COUNT(*) AS stations_in_hall
    FROM station WHERE hall_id = ? AND retired = 0
  `, hallId);
  const notesByMonth = new Map(db.all(`
    SELECT n.month, COUNT(*) AS count
    FROM near_miss_note n JOIN card c ON c.id = n.card_id JOIN station st ON st.id = c.station_id
    WHERE st.hall_id = ? GROUP BY n.month
  `, hallId).map(row => [row.month, row.count]));
  const outcomes = requestOutcomes(db, hallId);
  return {
    hall: findReportHall(db, String(hallId)),
    min_group_size: k,
    min_group_size_source: source,
    ...stations,
    open_requests_without_role: outcomes.filter(request => request.open && !request.hasRole).length,
    days: daysCell(outcomes.filter(request => !request.open).map(request => request.days)),
    notes: reportMonths(db, month).map(month => ({ month, cell: cell(notesByMonth.get(month) ?? 0, k) }))
  };
}

export const routes = [
  {
    method: 'GET', path: '/api/report/halls', perm: 'PERM-04',
    handler: ({ db }) => ({ halls: listReportHalls(db) })
  },
  {
    method: 'GET', path: '/api/report/halls/:hallId/cards', perm: 'PERM-04',
    handler(ctx) {
      const { hallId } = ctx.params;
      if (hallId === 'all') ctx.fail(404, 'Not found');
      const hall = findReportHall(ctx.db, hallId);
      if (!hall) ctx.fail(404, 'Hall not found');
      return buildCardsReport(ctx.db, hall.id, { ...readMinGroupSize(ctx.db), month: ctx.month() });
    }
  }
];
