import { splitSteps } from './cards-list.api.mjs';

const STALE = Symbol('stale');
const CHANGED = 'This card changed while you were editing. Reload it and try again.';
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function validateSteps(steps, languages) {
  const unknown = Object.keys(steps).find(key => !languages.includes(key));
  if (unknown !== undefined) return { error: `${unknown} is not a language of this station.` };
  const parsed = Object.fromEntries(languages.map(lang => [lang, splitSteps(steps[lang] ?? '')]));
  const count = parsed.en?.length ?? 0;
  if (count === 0) return { error: 'The English instruction cannot be empty.' };
  if (languages.some(lang => parsed[lang].some(step => step.length > 300))) return { error: 'A step can have at most 300 characters.' };
  if (count > 30) return { error: 'A card can have at most 30 steps.' };
  if (languages.some(lang => parsed[lang].length !== count)) return { error: `Every language must have as many steps as the English (${count}).` };
  return { steps: parsed };
}

export function validateTitles(titles, languages) {
  const unknown = Object.keys(titles).find(key => !languages.includes(key));
  if (unknown !== undefined) return `${unknown} is not a language of this station.`;
  if (!titles.en?.trim()) return 'The English title cannot be empty.';
  if (Object.values(titles).some(title => title.trim().length > 120)) return 'A title can have at most 120 characters.';
  return null;
}

function save(ctx) {
  const body = ctx.body ?? {};
  const unknown = Object.keys(body).find(key => key !== 'revision' && key !== 'steps' && key !== 'titles');
  if (unknown !== undefined) return ctx.fail(400, `Unknown field: ${unknown}.`);
  const card = ctx.db.get('SELECT c.id, c.code, c.title, c.revision, c.station_id, s.hall_id FROM card c JOIN station s ON s.id = c.station_id WHERE c.code = ? AND c.retired = 0', ctx.params.code);
  if (!card) return ctx.fail(404, 'Card not found');
  ctx.requireScope(card.hall_id);
  if (!Number.isInteger(body.revision)) return ctx.fail(400, 'Send the revision you are editing.');
  if (body.revision !== card.revision) return ctx.fail(409, CHANGED);
  if (!isObject(body.steps) || !Object.values(body.steps).every(value => typeof value === 'string')) return ctx.fail(400, 'Send the steps for every language.');
  const languages = ctx.db.all('SELECT language FROM station_language WHERE station_id = ?', card.station_id).map(row => row.language);
  const { titles } = body;
  if (titles !== undefined) {
    if (!isObject(titles) || !Object.values(titles).every(value => typeof value === 'string')) {
      return ctx.fail(400, 'Send the titles as text by language.');
    }
    const error = validateTitles(titles, languages);
    if (error) return ctx.fail(400, error);
  }
  const result = validateSteps(body.steps, languages);
  if (result.error) return ctx.fail(400, result.error);
  const { steps } = result;
  const savedAt = ctx.iso();
  try {
    ctx.db.tx(db => {
      if (db.get('SELECT revision FROM card WHERE id = ?', card.id).revision !== card.revision) throw STALE;
      for (const lang of languages) {
        const text = steps[lang].join('\n');
        const existing = db.get('SELECT title FROM card_text WHERE card_id = ? AND language = ?', card.id, lang)?.title;
        const title = titles?.[lang]?.trim() || (existing ?? titles?.en.trim() ?? card.title);
        db.run('INSERT INTO card_text (card_id, language, title, steps) VALUES (?, ?, ?, ?) ON CONFLICT (card_id, language) DO UPDATE SET title = excluded.title, steps = excluded.steps', card.id, lang, title, text);
        db.run('INSERT INTO card_revision_text (card_id, revision, language, title, steps, saved_at) VALUES (?, ?, ?, ?, ?, ?)', card.id, card.revision + 1, lang, title, text, savedAt);
      }
      db.run(`DELETE FROM card_text WHERE card_id = ? AND language NOT IN (${languages.map(() => '?').join(', ')})`, card.id, ...languages);
      db.run('UPDATE card SET title = ?, revision = revision + 1 WHERE id = ?', titles?.en.trim() ?? card.title, card.id);
    });
  } catch (error) {
    if (error === STALE) return ctx.fail(409, CHANGED);
    throw error;
  }
  const row = ctx.db.get('SELECT revision, status FROM card WHERE id = ?', card.id);
  return { code: card.code, revision: row.revision, status: row.status, stepCount: steps.en.length };
}

export const routes = [{ method: 'PUT', path: '/api/cards/:code', perm: 'PERM-02', handler: save }];
