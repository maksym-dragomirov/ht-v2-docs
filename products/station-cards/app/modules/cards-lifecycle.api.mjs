import { splitSteps, orderLanguages } from './cards-list.api.mjs';
import { validateSteps } from './cards-edit.api.mjs';

export function nextCardCode(codes) {
  let max = 0n;
  for (const code of codes) {
    const match = /^K-([0-9]+)$/.exec(code);
    if (!match) continue;
    const number = BigInt(match[1]);
    if (number > max) max = number;
  }
  return 'K-' + String(max + 1n).padStart(3, '0');
}

const unknownKey = (body, allowed) => Object.keys(body ?? {}).find(k => !allowed.includes(k));
const isStringMap = v => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(x => typeof x === 'string');

function readRevision(ctx) {
  const card = ctx.db.get('SELECT c.id, c.code, c.title, c.revision, c.retired, s.hall_id FROM card c JOIN station s ON s.id = c.station_id WHERE c.code = ?', ctx.params.code);
  if (!card) return ctx.fail(404, 'Card not found');
  ctx.requireScope(card.hall_id);
  const revision = Number(ctx.params.rev);
  if (!/^[1-9][0-9]*$/.test(ctx.params.rev) || !Number.isSafeInteger(revision)) return ctx.fail(404, 'Revision not found');
  const rows = ctx.db.all('SELECT r.language, r.title, r.steps, r.saved_at, l.name FROM card_revision_text r JOIN language l ON l.code = r.language WHERE r.card_id = ? AND r.revision = ? ORDER BY r.saved_at', card.id, revision);
  if (rows.length === 0) return ctx.fail(404, 'Revision not found');
  const byLanguage = new Map(rows.map(row => [row.language, row]));
  const languages = orderLanguages(byLanguage.keys()).map(code => {
    const { name, title, steps } = byLanguage.get(code);
    return { code, name, title, steps: splitSteps(steps) };
  });
  return {
    code: card.code, title: card.title, retired: Boolean(card.retired),
    revision, currentRevision: card.revision, isCurrent: revision === card.revision,
    savedAt: rows[0].saved_at, languages,
  };
}

function createCard(ctx) {
  const body = ctx.body ?? {};
  const bad = unknownKey(body, ['stationId', 'boardId', 'titles', 'steps']);
  if (bad !== undefined) return ctx.fail(400, `Unknown field: ${bad}.`);
  if (!Number.isInteger(body.stationId) || body.stationId < 1) return ctx.fail(400, 'Choose a station.');
  const station = ctx.db.get('SELECT id, hall_id FROM station WHERE id = ? AND retired = 0', body.stationId);
  if (!station) return ctx.fail(404, 'Station not found');
  ctx.requireScope(station.hall_id);
  if (!Number.isInteger(body.boardId) || !ctx.db.get('SELECT id FROM board WHERE id = ? AND retired = 0', body.boardId)) return ctx.fail(400, 'Choose a board for the card.');
  if (!isStringMap(body.titles) || !isStringMap(body.steps)) return ctx.fail(400, 'Send the title and the steps for every language.');
  const langs = ctx.db.all('SELECT language FROM station_language WHERE station_id = ?', station.id).map(r => r.language);
  const titles = body.titles;
  for (const key of Object.keys(titles)) {
    if (!langs.includes(key)) return ctx.fail(400, `${key} is not a language of this station.`);
  }
  const en = (titles.en ?? '').trim();
  if (!en) return ctx.fail(400, 'The English title cannot be empty.');
  if (Object.values(titles).some(t => t.trim().length > 120)) return ctx.fail(400, 'A title can have at most 120 characters.');
  const checked = validateSteps(body.steps, langs);
  if (checked.error) return ctx.fail(400, checked.error);
  const at = ctx.iso();
  const code = ctx.db.tx(db => {
    const code = nextCardCode(db.all('SELECT code FROM card').map(r => r.code));
    const { lastInsertRowid: id } = db.run("INSERT INTO card (code, station_id, board_id, title, revision, status, sample_image, retired) VALUES (?, ?, ?, ?, 1, 'needs_replacement', NULL, 0)", code, station.id, body.boardId, en);
    for (const lang of langs) {
      const title = titles[lang]?.trim() || en;
      const steps = checked.steps[lang].join('\n');
      db.run('INSERT INTO card_text (card_id, language, title, steps) VALUES (?, ?, ?, ?)', id, lang, title, steps);
      db.run('INSERT INTO card_revision_text (card_id, revision, language, title, steps, saved_at) VALUES (?, 1, ?, ?, ?, ?)', id, lang, title, steps, at);
    }
    db.run("INSERT INTO card_history (card_id, revision, status, change_request_id, at) VALUES (?, 1, 'needs_replacement', NULL, ?)", id, at);
    return code;
  });
  return ctx.json(201, { code, revision: 1, status: 'needs_replacement' });
}

function retireCard(ctx) {
  const bad = unknownKey(ctx.body, []);
  if (bad !== undefined) return ctx.fail(400, `Unknown field: ${bad}.`);
  const card = ctx.db.get('SELECT c.id, c.code, s.hall_id FROM card c JOIN station s ON s.id = c.station_id WHERE c.code = ? AND c.retired = 0', ctx.params.code);
  if (!card) return ctx.fail(404, 'Card not found');
  ctx.requireScope(card.hall_id);
  const { changes } = ctx.db.run('UPDATE card SET retired = 1 WHERE id = ? AND retired = 0', card.id);
  if (!changes) return ctx.fail(404, 'Card not found');
  return { code: card.code, retired: true };
}

export const routes = [
  { method: 'GET', path: '/api/cards/:code/revisions/:rev', perm: 'PERM-01', handler: readRevision },
  { method: 'POST', path: '/api/cards', perm: 'PERM-02', handler: createCard },
  { method: 'POST', path: '/api/cards/:code/retire', perm: 'PERM-02', handler: retireCard },
];
