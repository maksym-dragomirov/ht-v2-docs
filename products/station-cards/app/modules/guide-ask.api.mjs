export const TOPICS = ['Places and materials', 'How the work goes', 'When something is wrong'];
export const REFUSAL = 'Remove the name, shift or time: the guide must not point at anyone.';
export const LABELS = { en: 'English', pl: 'Polish', uk: 'Ukrainian', fr: 'French' };
const WRITE_MSG = 'Write the question in at least one language.';
const MESSAGE = 'Recorded. The question waits for the veteran: take it in the batch at the end of the shift, or at once together with the newcomer if they are standing without work.';
const ID = /^[1-9]\d{0,8}$/;
const SHIFT_OR_TIME = /\d{1,2}[:.]\d{2}|\b(night|evening|morning|day|early|late)\s+shift|\bon\s+(the|my|this|that)\s+shift\b|\b(yesterday|tonight|this morning)\b/i;
const NAME = /\b(newcomer|new elf|veteran|elf)\s+[A-Z][a-z]+/;
const blank = v => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

export const refuses = text => typeof text === 'string' && (SHIFT_OR_TIME.test(text) || NAME.test(text));

export const stationOf = (ctx, id) => {
  const row = ID.test(id) ? ctx.db.get(`SELECT s.id, s.name, s.hall_id AS hallId, h.name AS hall, r.role AS responsible FROM station s JOIN hall h ON h.id = s.hall_id LEFT JOIN responsible r ON r.id = s.responsible_id WHERE s.id = ? AND s.retired = 0`, Number(id)) : undefined;
  if (!row) ctx.fail(404, 'Station not found');
  ctx.requireScope(row.hallId);
  return { id: row.id, name: row.name, hallId: row.hallId, hall: row.hall, responsible: row.responsible ?? null };
};

export const languagesOf = (db, stationId) => db.all(`SELECT sl.language AS code, l.name FROM station_language sl JOIN language l ON l.code = sl.language WHERE sl.station_id = ? ORDER BY sl.language <> 'en', sl.language`, stationId)
  .map(({ code, name }) => ({ code, name, label: LABELS[code] ?? name }));

export const questionOf = (ctx, stationId, id) => ctx.db.get(`SELECT * FROM guide_question WHERE id = ? AND station_id = ?`, Number(id), Number(stationId)) ?? ctx.fail(404, 'Question not found');

export const textRowsOf = (db, questionId) => db.all(`SELECT * FROM guide_question_text WHERE question_id = ?`, questionId);

export const translationOf = (textRow, english) => ({
  question: textRow?.question || english.question,
  answer: textRow?.answer || english.answer,
  kind: textRow?.corrected ? 'corrected' : 'machine',
});

export const questionJson = (row, textRows, languages) => ({
  id: row.id,
  stationId: row.station_id,
  topic: row.topic,
  state: row.state,
  question: row.question,
  answer: row.answer ?? null,
  checkedByRole: row.checked_by_role ?? null,
  checkedAt: row.checked_at ?? null,
  printedAt: row.printed_at ?? null,
  translations: Object.fromEntries(languages.filter(l => l.code !== 'en')
    .map(l => [l.code, translationOf(textRows.find(t => t.language === l.code), row)])),
});

export const bump = (db, hallId, month, kind) => {
  if (kind !== 'new' && kind !== 'repeat') throw new Error('Unknown ask kind');
  db.run(`INSERT INTO guide_ask_count (hall_id, month, [new], [repeat]) VALUES (?, ?, ${kind === 'new' ? 1 : 0}, ${kind === 'repeat' ? 1 : 0}) ON CONFLICT(hall_id, month) DO UPDATE SET [${kind}] = [${kind}] + 1`, hallId, month);
};

export const routes = [
  {
    method: 'GET', path: '/api/stations/:stationId/guide/meta', perm: 'PERM-01',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      return {
        station,
        defaultRole: station.responsible ?? 'shift lead',
        roles: ctx.db.all(`SELECT role FROM responsible ORDER BY id`).map(r => r.role),
        topics: TOPICS,
        languages: languagesOf(ctx.db, station.id),
      };
    },
  },
  {
    method: 'POST', path: '/api/stations/:stationId/guide/questions', perm: 'PERM-02',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const { topic, texts } = ctx.body;
      if (!TOPICS.includes(topic)) ctx.fail(400, 'Pick a topic.');
      if (typeof texts !== 'object' || texts === null || Array.isArray(texts)) ctx.fail(400, WRITE_MSG);
      const entries = Object.entries(texts);
      if (entries.every(([, v]) => blank(v))) ctx.fail(400, WRITE_MSG);
      if (entries.some(([, v]) => !blank(v) && typeof v !== 'string')) ctx.fail(400, 'Invalid text.');
      const languages = languagesOf(ctx.db, station.id);
      if (entries.some(([code]) => !languages.some(l => l.code === code))) ctx.fail(400, 'Unknown language for this station.');
      const filled = entries.filter(([, v]) => !blank(v)).map(([code, v]) => [code, v.trim()]);
      if (filled.some(([, t]) => t.length < 8)) ctx.fail(400, 'Describe the question (a few words at least).');
      if (filled.some(([, t]) => t.length > 300)) ctx.fail(400, 'The question is too long (300 characters at most).');
      if (filled.some(([, t]) => refuses(t))) ctx.fail(400, REFUSAL);
      const en = filled.find(([code]) => code === 'en')?.[1];
      if (!en) ctx.fail(400, 'Write the question in English too.');
      const key = en.toLowerCase();
      const duplicate = ctx.db.all(`SELECT question FROM guide_question WHERE station_id = ?`, station.id)
        .some(r => r.question.trim().toLowerCase() === key);
      if (duplicate) ctx.fail(409, 'This question is already in the binder. Find it with the search.');
      const month = ctx.month();
      let id;
      ctx.db.tx(() => {
        ctx.db.run(`INSERT INTO guide_question (station_id, topic, question, answer, state, checked_by_role, checked_at, printed_at) VALUES (?, ?, ?, NULL, 'open', NULL, NULL, NULL)`, station.id, topic, en);
        id = ctx.db.get(`SELECT last_insert_rowid() AS id`).id;
        for (const [code, t] of filled) {
          if (code !== 'en') ctx.db.run(`INSERT INTO guide_question_text (question_id, language, question, answer, corrected) VALUES (?, ?, ?, NULL, 1)`, id, code, t);
        }
        bump(ctx.db, station.hallId, month, 'new');
      });
      const row = ctx.db.get(`SELECT * FROM guide_question WHERE id = ?`, id);
      return ctx.json(201, { question: questionJson(row, textRowsOf(ctx.db, id), languages), counted: 'new', message: MESSAGE });
    },
  },
  {
    method: 'GET', path: '/api/guide/ask-counts', perm: 'PERM-04',
    handler: async ctx => ({
      counts: ctx.db.all(`SELECT c.hall_id AS hallId, h.name AS hall, c.month, c.[new] AS [new], c.[repeat] AS [repeat] FROM guide_ask_count c JOIN hall h ON h.id = c.hall_id ORDER BY c.month, c.hall_id`),
    }),
  },
];
