import { stationTiles } from './register-halls.api.mjs';

const withEnglish = (db, rows) => [db.get(`SELECT code, name FROM language WHERE code = 'en'`), ...rows];
const setRows = (db, stationId) => db.all(`SELECT l.code, l.name FROM station_language_setting s JOIN language l ON l.code = s.language WHERE s.station_id = ? ORDER BY l.code`, stationId);

export function languageOptions(db) {
  return db.all(`SELECT code, name FROM language WHERE code <> 'en' ORDER BY code`);
}

export function getStation(db, stationId) {
  if (stationId == null) return null;
  const [tile] = stationTiles(db, { stationId });
  if (!tile) return null;
  const hall = db.get('SELECT name FROM hall WHERE id = ?', tile.hallId);
  const station = { ...tile, hall: hall?.name ?? null, languages: withEnglish(db, setRows(db, tile.id)) };
  return { station, languageOptions: languageOptions(db) };
}

export function parseLanguages(input, knownCodes) {
  if (!Array.isArray(input) || !input.every(item => typeof item === 'string')) {
    return { ok: false, error: 'languages must be a list of language codes' };
  }
  const codes = [];
  for (const item of input) {
    if (item === 'en') return { ok: false, error: 'English is always included' };
    if (!knownCodes.includes(item)) return { ok: false, error: `Unknown language: ${item}` };
    if (!codes.includes(item)) codes.push(item);
  }
  return { ok: true, languages: codes };
}

export function setLanguages(db, stationId, codes) {
  db.tx(tx => {
    tx.run('DELETE FROM station_language_setting WHERE station_id = ?', stationId);
    for (const code of codes) tx.run('INSERT INTO station_language_setting (station_id, language) VALUES (?, ?)', stationId, code);
  });
  return withEnglish(db, setRows(db, stationId));
}

const stationIdOf = ctx => (/^[1-9][0-9]*$/.test(ctx.params.stationId) ? Number(ctx.params.stationId) : null);

export const routes = [
  {
    method: 'GET', path: '/api/stations/:stationId', perm: 'PERM-01',
    handler: ctx => {
      const found = getStation(ctx.db, stationIdOf(ctx));
      if (!found) return ctx.fail(404, 'Station not found');
      ctx.requireScope(found.station.hallId);
      return found;
    }
  },
  {
    method: 'PUT', path: '/api/stations/:stationId/languages', perm: 'PERM-02',
    handler: ctx => {
      if (!['santa', 'halls-admin'].includes(ctx.role)) return ctx.fail(403, 'Forbidden');
      const stationId = stationIdOf(ctx);
      if (!getStation(ctx.db, stationId)) return ctx.fail(404, 'Station not found');
      const body = ctx.body && typeof ctx.body === 'object' ? ctx.body : {};
      const unknown = Object.keys(body).find(key => key !== 'languages');
      if (unknown !== undefined) return ctx.fail(400, `Unknown field: ${unknown}`);
      const known = languageOptions(ctx.db).map(option => option.code);
      const parsed = parseLanguages(body.languages, known);
      if (!parsed.ok) return ctx.fail(400, parsed.error);
      return { languages: setLanguages(ctx.db, stationId, parsed.languages) };
    }
  }
];
