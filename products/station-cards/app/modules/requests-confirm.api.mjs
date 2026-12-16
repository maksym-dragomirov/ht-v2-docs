// Paper-replacement confirmation for a card, and the request's paper view. The triggers write the history row; this module never writes card_history or stores who confirmed.
import { loadRequests, requestCode } from './requests-list.api.mjs';
import { parseId } from './requests-new.api.mjs';

export const CONFIRM_MESSAGES = {
  needsUpdate: 'update the digital card before confirming the paper replacement',
  alreadyCurrent: 'Only a card waiting for its paper replacement can be confirmed.',
  tick: 'Tick that the STOP card is taken down at every position and the new card hangs.'
};

export function confirmDecision({ status, stopCardDown }) {
  if (status === 'needs_update') return { status: 409, error: CONFIRM_MESSAGES.needsUpdate };
  if (status === 'current') return { status: 409, error: CONFIRM_MESSAGES.alreadyCurrent };
  if (status === 'needs_replacement' && stopCardDown !== true) return { status: 400, error: CONFIRM_MESSAGES.tick };
  return { ok: true };
}

// Ids of open requests this card belongs to, ascending.
const openRequestIds = (db, cardId) => db.all(`
  SELECT DISTINCT rc.request_id AS id FROM request_card rc
  JOIN request_closure c ON c.request_id = rc.request_id
  WHERE rc.card_id = ? AND c.is_open = 1 ORDER BY rc.request_id`, cardId).map(r => r.id);

const CARD_SQL = `SELECT c.id, c.code, c.status, s.hall_id AS hallId
  FROM card c JOIN station s ON s.id = c.station_id WHERE c.code = ? AND c.retired = 0`;

export const routes = [
  {
    method: 'POST', path: '/api/cards/:code/confirm', perm: 'PERM-02',
    handler: ctx => {
      const card = ctx.db.get(CARD_SQL, ctx.params.code);
      if (!card) return ctx.fail(404, 'Card not found');
      ctx.requireScope(card.hallId);
      const decision = confirmDecision({ status: card.status, stopCardDown: ctx.body?.stopCardDown });
      if (!decision.ok) return ctx.fail(decision.status, decision.error);
      return ctx.db.tx(db => {
        const before = openRequestIds(db, card.id);
        let changes;
        try {
          ({ changes } = db.run(`UPDATE card SET status = 'current' WHERE id = ? AND status = 'needs_replacement'`, card.id));
        } catch {
          return ctx.fail(409, CONFIRM_MESSAGES.needsUpdate);
        }
        if (changes !== 1) return ctx.fail(409, CONFIRM_MESSAGES.needsUpdate);
        const after = openRequestIds(db, card.id);
        const { revision } = db.get('SELECT revision FROM card WHERE id = ?', card.id);
        const closedRequests = before.filter(id => !after.includes(id)).map(requestCode);
        return { status: 'current', code: card.code, revision, closedRequests };
      });
    }
  },
  {
    method: 'GET', path: '/api/requests/:id/paper', perm: 'PERM-02',
    handler: ctx => {
      const id = parseId(ctx.params.id);
      if (id === null) return ctx.fail(404, 'Request not found');
      const [request] = loadRequests(ctx.db, { id });
      if (!request) return ctx.fail(404, 'Request not found');
      ctx.requireScope(request.hall.id);
      const cards = ctx.db.all('SELECT code, title, status, revision FROM request_card WHERE request_id = ? ORDER BY card_id', request.id);
      return { request, cards };
    }
  }
];
