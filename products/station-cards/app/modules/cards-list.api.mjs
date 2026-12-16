export const MACHINE_LABEL = 'Machine translation of the English. Not checked by a person.';
const RANK = ['en', 'pl', 'uk', 'fr'];
const rank = code => (RANK.includes(code) ? RANK.indexOf(code) : RANK.length);

export function splitSteps(text) {
  return String(text ?? '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
}

export function resolveLanguage(requested, offered) {
  return offered.includes(requested) ? requested : 'en';
}

export function orderLanguages(codes) {
  return [...codes].sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0));
}

export function groupByBoard(rows) {
  const boards = new Map();
  for (const r of rows) {
    if (!boards.has(r.board_id)) boards.set(r.board_id, { id: r.board_id, code: r.board_code, name: r.board_name, cards: [] });
    boards.get(r.board_id).cards.push({ code: r.code, title: r.title, revision: r.revision, status: r.status });
  }
  return [...boards.values()];
}

export function stationLanguages(db, stationId) {
  const names = new Map(db.all('SELECT l.code, l.name FROM station_language sl JOIN language l ON l.code = sl.language WHERE sl.station_id = ?', stationId).map(r => [r.code, r.name]));
  return orderLanguages([...names.keys()]).map(code => ({ code, name: names.get(code) }));
}

export function cardByCode(db, code) {
  return db.get(`SELECT c.id, c.code, c.title, c.revision, c.status, c.station_id AS stationId, b.id AS boardId, b.code AS boardCode, b.name AS boardName, s.name AS stationName, s.hall_id AS hallId, h.name AS hall FROM card c JOIN board b ON b.id = c.board_id JOIN station s ON s.id = c.station_id JOIN hall h ON h.id = s.hall_id WHERE c.code = ? AND c.retired = 0`, code);
}

function stationById(db, raw) {
  if (!/^\d+$/.test(String(raw))) return undefined;
  return db.get('SELECT s.id, s.name, s.hall_id AS hallId, h.name AS hall FROM station s JOIN hall h ON h.id = s.hall_id WHERE s.id = ? AND s.retired = 0', Number(raw));
}

function cardText(db, card, language) {
  const own = db.get('SELECT title, steps FROM card_text WHERE card_id = ? AND language = ?', card.id, language);
  if (own || language === 'en') {
    return { title: language === 'en' ? card.title : own.title, steps: splitSteps(own?.steps), stored: true, machineTranslation: false, label: null };
  }
  const en = db.get('SELECT steps FROM card_text WHERE card_id = ? AND language = ?', card.id, 'en');
  return { title: card.title, steps: splitSteps(en?.steps), stored: false, machineTranslation: true, label: MACHINE_LABEL };
}

export const routes = [
  { method: 'GET', path: '/api/stations/:stationId/cards', perm: 'PERM-01', handler(ctx) {
    const station = stationById(ctx.db, ctx.params.stationId);
    if (!station) return ctx.fail(404, 'Station not found');
    ctx.requireScope(station.hallId);
    const rows = ctx.db.all('SELECT c.code, c.title, c.revision, c.status, b.id AS board_id, b.code AS board_code, b.name AS board_name FROM card c JOIN board b ON b.id = c.board_id WHERE c.station_id = ? AND c.retired = 0 ORDER BY c.id', station.id);
    return {
      station: { id: station.id, name: station.name, hallId: station.hallId, hall: station.hall },
      languages: stationLanguages(ctx.db, station.id),
      count: rows.length,
      boards: groupByBoard(rows),
      boardOptions: ctx.db.all('SELECT id, code, name FROM board WHERE retired = 0 ORDER BY code'),
    };
  } },
  { method: 'GET', path: '/api/cards/:code', perm: 'PERM-01', handler(ctx) {
    const card = cardByCode(ctx.db, ctx.params.code);
    if (!card) return ctx.fail(404, 'Card not found');
    ctx.requireScope(card.hallId);
    const languages = stationLanguages(ctx.db, card.stationId);
    const language = resolveLanguage(ctx.query?.language, languages.map(l => l.code));
    return {
      code: card.code, title: card.title, revision: card.revision, status: card.status,
      board: { id: card.boardId, code: card.boardCode, name: card.boardName },
      station: { id: card.stationId, name: card.stationName, hallId: card.hallId, hall: card.hall },
      languages,
      language,
      text: cardText(ctx.db, card, language),
    };
  } },
];
