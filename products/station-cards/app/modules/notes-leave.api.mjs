export const MESSAGES = {
  short: 'Describe briefly what happened (a few words at least).',
  time: 'Do not give a time or a shift: the note must be anonymous.',
  name: 'Do not name a person: the note must be anonymous.',
  long: 'The note is too long (1000 characters at most).',
  extra: 'Only the note text is accepted.',
  ok: 'Note left. Thank you.',
  notOffered: 'Notes are not offered at this station: with so few people a note could point to one of them.'
};

export const TIME = /\d{1,2}[:.]\d{2}|\b(?:night|evening|morning|day|early|late)\s+shift|\bon\s+(?:the|my|this|that)\s+shift\b|\b(?:yesterday|tonight|this morning)\b/i;
export const NAME = /\b(?:[Nn]ewcomer|[Nn]ew [Ee]lf|[Vv]eteran|[Ee]lf)\s+\p{Lu}\p{Ll}+/u;

export function validateNoteText(value) {
  if (typeof value !== 'string') return { ok: false, message: MESSAGES.short };
  const text = value.trim();
  if ([...text].length < 10) return { ok: false, message: MESSAGES.short };
  if ([...text].length > 1000) return { ok: false, message: MESSAGES.long };
  if (TIME.test(text)) return { ok: false, message: MESSAGES.time };
  if (NAME.test(text)) return { ok: false, message: MESSAGES.name };
  return { ok: true, text };
}

export function parseMinWorkers(v) {
  return /^\d+$/.test(String(v ?? '').trim()) ? Number(String(v).trim()) : 3;
}

export function isNoteOffered(workers, min) {
  return Number.isInteger(workers) && workers >= min;
}

export function stationOffer(db, stationId) {
  const workers = db.get(`SELECT workers FROM station_tile WHERE station_id = ?`, stationId)?.workers ?? null;
  const min = parseMinWorkers(db.get(`SELECT value FROM config WHERE key = 'notes_min_workers'`)?.value);
  const offered = isNoteOffered(workers, min);
  return { offered, reason: offered ? null : MESSAGES.notOffered };
}

const CARD_SQL = `SELECT c.id AS cardId, c.code, c.title, s.id AS stationId, s.name AS station, s.hall_id AS hallId, h.name AS hall, r.role AS responsible FROM card c JOIN station s ON s.id = c.station_id JOIN hall h ON h.id = s.hall_id LEFT JOIN responsible r ON r.id = s.responsible_id WHERE c.code = ? AND c.retired = 0 AND s.retired = 0`;

function findCard(ctx) {
  const card = ctx.db.get(CARD_SQL, ctx.params.code);
  if (!card) ctx.fail(404, 'Card not found');
  ctx.requireScope(card.hallId);
  return card;
}

export const routes = [
  {
    method: 'GET', path: '/api/notes/offer/:code', perm: 'PERM-05',
    handler(ctx) {
      const card = findCard(ctx);
      const { offered, reason } = stationOffer(ctx.db, card.stationId);
      return {
        code: card.code, title: card.title, stationId: card.stationId, station: card.station,
        hallId: card.hallId, hall: card.hall, responsible: card.responsible ?? null, offered, reason
      };
    }
  },
  {
    method: 'POST', path: '/api/cards/:code/notes', perm: 'PERM-05',
    handler(ctx) {
      const card = findCard(ctx);
      const body = ctx.body && typeof ctx.body === 'object' ? ctx.body : {};
      if (Object.keys(body).some(k => k !== 'text')) ctx.fail(400, MESSAGES.extra);
      if (!stationOffer(ctx.db, card.stationId).offered) ctx.fail(409, MESSAGES.notOffered);
      const v = validateNoteText(body.text);
      if (!v.ok) ctx.fail(400, v.message);
      ctx.db.run(`INSERT INTO near_miss_note (card_id, month, text, handled) VALUES (?, ?, ?, 0)`, card.cardId, ctx.month(), v.text);
      return ctx.json(201, { ok: true, message: MESSAGES.ok });
    }
  }
];
