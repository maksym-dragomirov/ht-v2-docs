const PERM = 'PERM-01';
export function printRefusal(status, stored) {
  if (status === 'needs_update') return 'Printing is not available: first update the card for the new board.';
  if (!stored) return 'Printing is not available: this language has no stored translation of the card.';
  return null;
}
const CARD_SQL = `SELECT c.id, c.code, c.station_id, c.revision, c.status, c.title, s.hall_id, s.name AS station, b.code AS board FROM card c JOIN station s ON s.id = c.station_id JOIN board b ON b.id = c.board_id WHERE c.code = ? AND c.retired = 0`;
async function printCard(ctx) {
  const body = ctx.body && typeof ctx.body === 'object' && !Array.isArray(ctx.body) ? ctx.body : {};
  const extra = Object.keys(body).find(key => key !== 'language');
  if (extra !== undefined) return ctx.fail(400, `Unknown field: ${extra}.`);
  if ('language' in body && typeof body.language !== 'string') return ctx.fail(400, 'language must be a language code.');
  const card = await ctx.db.get(CARD_SQL, ctx.params.code);
  if (!card) return ctx.fail(404, 'Card not found');
  ctx.requireScope(card.hall_id);
  const wanted = body.language ?? 'en';
  const offered = await ctx.db.get('SELECT 1 AS ok FROM station_language WHERE station_id = ? AND language = ?', card.station_id, wanted);
  const language = offered ? wanted : 'en';
  const text = await ctx.db.get('SELECT title, steps FROM card_text WHERE card_id = ? AND language = ?', card.id, language);
  const refusal = printRefusal(card.status, language === 'en' || Boolean(text));
  if (refusal !== null) return ctx.fail(409, refusal);
  const steps = text ? text.steps.split(/\r?\n/).map(s => s.trim()).filter(s => s !== '') : [];
  return { code: card.code, language, title: text?.title ?? card.title, steps, board: card.board, station: card.station, revision: card.revision, printedAt: ctx.iso() };
}
export const routes = [{ method: 'POST', path: '/api/cards/:code/print', perm: PERM, handler: printCard }];
