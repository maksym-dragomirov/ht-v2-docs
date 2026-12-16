import { stationOf, languagesOf, questionOf, textRowsOf, translationOf, TOPICS } from './guide-ask.api.mjs';

export const TOPIC_TRANSLATIONS = {
  'Places and materials': { pl: 'Miejsca i materiały', uk: 'Місця й матеріали' },
  'How the work goes': { pl: 'Kolejność pracy', uk: 'Порядок роботи' },
  'When something is wrong': { pl: 'Gdy coś jest nie tak', uk: 'Коли щось не так' },
};

export const stamp = iso => `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
export const sheetFooter = (role, date, stampText) => `Checked by: ${role || '—'}, ${date || '—'}. Printed ${stampText}.`;
export const kindLabel = (label, kind) => `(${label}, ${kind} translation)`;

const ID = /^[1-9]\d{0,8}$/;
const PRINTABLE = ['closed', 'printed'];

// One question (must be closed or printed) or every closed or printed question of the station.
const scopeOf = (ctx, station, raw) => {
  if (raw === undefined || raw === null) {
    const rows = ctx.db.all(`SELECT * FROM guide_question WHERE station_id = ? AND state IN ('closed', 'printed') ORDER BY id`, station.id);
    if (rows.length === 0) ctx.fail(409, 'Nothing to print: no question is closed or printed.');
    return { mode: 'binder', rows };
  }
  const text = String(raw);
  if (!ID.test(text)) ctx.fail(404, 'Question not found');
  const row = questionOf(ctx, station.id, text);
  if (!PRINTABLE.includes(row.state)) ctx.fail(409, 'Only a closed or printed question can be printed.');
  return { mode: 'sheet', rows: [row] };
};

const sheetOf = (ctx, station, languages, row, printedAt) => {
  const textRows = textRowsOf(ctx.db, row.id);
  const others = languages.filter(l => l.code !== 'en').map(l => {
    const t = translationOf(textRows.find(x => x.language === l.code), row);
    return { code: l.code, label: l.label, question: t.question, answer: t.answer, kind: t.kind, caption: kindLabel(l.label, t.kind) };
  });
  return {
    id: row.id,
    heading: `${station.name} · ${row.topic}`,
    question: row.question,
    blocks: [{ code: 'en', label: 'English', answer: row.answer }, ...others],
    footer: sheetFooter(row.checked_by_role, row.checked_at, printedAt),
  };
};

const contentsOf = (ctx, station, languages, scopeIds, printedAt) => {
  const shown = ctx.db.all(`SELECT * FROM guide_question WHERE station_id = ? ORDER BY id`, station.id)
    .filter(r => r.state === 'printed' || scopeIds.has(r.id));
  const others = languages.filter(l => l.code !== 'en');
  const topics = TOPICS.map(topic => {
    const tt = TOPIC_TRANSLATIONS[topic] ?? {};
    const items = shown.filter(r => r.topic === topic).map(row => {
      const textRows = textRowsOf(ctx.db, row.id);
      const translations = Object.fromEntries(others.map(l => [l.code, translationOf(textRows.find(x => x.language === l.code), row).question]));
      return { id: row.id, question: row.question, translations };
    });
    const translations = Object.fromEntries(others.filter(l => tt[l.code]).map(l => [l.code, tt[l.code]]));
    return { topic, translations, items };
  }).filter(t => t.items.length > 0);
  return {
    title: `Station guide: ${station.name}`,
    intro: `Contents. Look here first, then go to the hall's responsible.`,
    topics,
    footer: `Contents printed ${printedAt}. Replace the earlier contents page.`,
  };
};

const respond = (ctx, station, scope, printed, iso) => {
  const languages = languagesOf(ctx.db, station.id);
  const printedAt = stamp(iso);
  const sheetPrintedAt = ctx.db.get(`SELECT sheet_printed_at AS at FROM station WHERE id = ?`, station.id).at ?? null;
  const scopeIds = new Set(scope.rows.map(r => r.id));
  return {
    station: { id: station.id, name: station.name, hallId: station.hallId, hall: station.hall, sheetPrintedAt },
    mode: scope.mode,
    printed,
    printedAt,
    languages,
    contents: contentsOf(ctx, station, languages, scopeIds, printedAt),
    sheets: scope.rows.map(row => sheetOf(ctx, station, languages, row, printedAt)),
  };
};

export const routes = [
  {
    method: 'GET', path: '/api/stations/:stationId/guide/print', perm: 'PERM-01',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      return respond(ctx, station, scopeOf(ctx, station, ctx.query.question), false, ctx.iso());
    },
  },
  {
    method: 'POST', path: '/api/stations/:stationId/guide/print', perm: 'PERM-02',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const scope = scopeOf(ctx, station, ctx.body.question);
      const today = ctx.today();
      const iso = ctx.iso();
      ctx.db.tx(() => {
        for (const row of scope.rows) ctx.db.run(`UPDATE guide_question SET state = 'printed', printed_at = ? WHERE id = ?`, today, row.id);
        ctx.db.run(`UPDATE station SET sheet_printed_at = ? WHERE id = ?`, iso, station.id);
      });
      return respond(ctx, station, scope, true, iso);
    },
  },
];
