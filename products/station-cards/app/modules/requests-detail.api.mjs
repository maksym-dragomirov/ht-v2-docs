// Request detail: the cards a request stopped and the card history rows that cite it.
import { loadRequests } from './requests-list.api.mjs';
import { parseId } from './requests-new.api.mjs';

export { eventLabel } from '../ui/requests-detail-history.mjs';

const CARDS_SQL = 'SELECT card_id AS cardId, code, title, status, revision FROM request_card WHERE request_id = ? ORDER BY card_id';
const HISTORY_SQL = 'SELECT at, revision, status FROM card_history WHERE card_id = ? AND change_request_id = ? ORDER BY id';

export const routes = [
  {
    method: 'GET', path: '/api/requests/:id/cards', perm: 'PERM-03',
    handler: ctx => {
      const id = parseId(ctx.params.id);
      if (id === null) return ctx.fail(404, 'Request not found');
      const [request] = loadRequests(ctx.db, { id });
      if (!request) return ctx.fail(404, 'Request not found');
      const cards = ctx.db.all(CARDS_SQL, id).map(c => ({
        code: c.code,
        title: c.title,
        status: c.status,
        revision: c.revision,
        history: ctx.db.all(HISTORY_SQL, c.cardId, id)
      }));
      return { request, cards };
    }
  }
];
