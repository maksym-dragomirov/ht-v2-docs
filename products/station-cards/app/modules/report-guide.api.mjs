import { findReportHall, reportMonths } from './report-cards.api.mjs';
import { cell, readMinGroupSize } from './report-privacy.api.mjs';

export const LIMIT_TEXT = 'Only questions put to the responsible are counted, not those put to a veteran directly. Fewer new questions is not yet success: newcomers may simply not dare to ask.';

export function buildGuideReport(db, hallId, { k, source, month }) {
  const asks = db.all('SELECT month, new, repeat FROM guide_ask_count WHERE hall_id = ?', hallId);
  const asksByMonth = new Map(asks.map(row => [row.month, row]));
  const stock = db.get(`
    SELECT COUNT(*) FILTER (WHERE q.state = 'printed') AS sheets_in_binders,
           COUNT(*) FILTER (WHERE q.state = 'open') AS open_questions
    FROM guide_question q JOIN station st ON st.id = q.station_id
    WHERE st.hall_id = ?
  `, hallId);
  return {
    hall: findReportHall(db, String(hallId)),
    min_group_size: k,
    min_group_size_source: source,
    months: reportMonths(db, month).map(month => {
      const row = asksByMonth.get(month);
      return { month, new: cell(row?.new ?? 0, k), already_there: cell(row?.repeat ?? 0, k) };
    }),
    ...stock,
    limit: LIMIT_TEXT
  };
}

export const routes = [{
  method: 'GET', path: '/api/report/halls/:hallId/guide', perm: 'PERM-04',
  handler(ctx) {
    const hall = findReportHall(ctx.db, ctx.params.hallId);
    if (!hall) ctx.fail(404, 'Hall not found');
    return buildGuideReport(ctx.db, hall.id, { ...readMinGroupSize(ctx.db), month: ctx.month() });
  }
}];
