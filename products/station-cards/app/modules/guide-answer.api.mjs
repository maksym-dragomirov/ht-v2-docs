import { REFUSAL, refuses, stationOf, languagesOf, questionOf, textRowsOf, questionJson } from './guide-ask.api.mjs';

export const HANDS = 'A veteran shows this at the station. Call them.';
export const HANDS_TRANSLATIONS = {
  pl: 'To pokazuje weteran przy stanowisku. Zawołaj go.',
  uk: 'Це показує ветеран біля станції. Покличте його.',
};

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const keep = row => (row.question == null && row.answer == null ? null : row);
const withAnswer = (row, answer, corrected) => keep({ ...(row ?? { question: null }), answer, corrected });

export function applyEdit(row, english, edit) {
  const v = edit.answer.trim();
  if (v === '' || v === english.answer) return row ? keep({ ...row, answer: null }) : null;
  if (row && row.corrected === 0 && row.answer === v) return row;
  return withAnswer(row, v, 1);
}

export function staleAfterAnswerChange(row) {
  if (row === null || row.corrected === 1) return row;
  return keep({ ...row, answer: null });
}

export function applyHands(row, fixed) {
  return keep({ ...(row ?? { question: null }), answer: fixed ?? null, corrected: row?.question ? row.corrected : 0 });
}

export const routes = [
  {
    method: 'GET', path: '/api/stations/:stationId/guide/questions/:questionId', perm: 'PERM-01',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const row = questionOf(ctx, station.id, ctx.params.questionId);
      return { question: questionJson(row, textRowsOf(ctx.db, row.id), languagesOf(ctx.db, station.id)) };
    },
  },
  {
    method: 'GET', path: '/api/stations/:stationId/guide/hands', perm: 'PERM-01',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const codes = languagesOf(ctx.db, station.id).map(l => l.code).filter(c => c !== 'en');
      return { en: HANDS, translations: Object.fromEntries(codes.map(c => [c, HANDS_TRANSLATIONS[c] ?? HANDS])) };
    },
  },
  {
    method: 'POST', path: '/api/stations/:stationId/guide/questions/:questionId/answer', perm: 'PERM-02',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const row = questionOf(ctx, station.id, ctx.params.questionId);
      const body = ctx.body;
      const hands = body.hands === true;
      const tr = body.translations ?? {};
      const a = typeof body.answer === 'string' ? body.answer.trim() : '';
      if (!hands) {
        if (a.length < 5) ctx.fail(400, `Enter the veteran's answer (at least 5 characters).`);
        if (a.length > 1000) ctx.fail(400, 'The answer is too long (1000 characters at most).');
        if (refuses(a) || (isObj(tr) && Object.values(tr).some(t => isObj(t) && refuses(t.answer)))) ctx.fail(400, REFUSAL);
      }
      if (body.readBack !== true) ctx.fail(400, 'Tick that the answer was read back to the veteran and the veteran confirmed it.');
      const roles = ctx.db.all('SELECT role FROM responsible').map(r => r.role);
      const role = body.role ?? station.responsible ?? 'shift lead';
      if (!roles.includes(role)) ctx.fail(400, 'Pick the role of the veteran who checked it.');
      const languages = languagesOf(ctx.db, station.id);
      const others = languages.filter(l => l.code !== 'en');
      if (!hands) {
        if (!isObj(tr)) ctx.fail(400, 'Only the answer can be corrected here.');
        const codes = others.map(l => l.code);
        if (Object.keys(tr).some(c => !codes.includes(c))) ctx.fail(400, 'Unknown language for this station.');
        if (Object.values(tr).some(t => !isObj(t) || Object.keys(t).some(k => k !== 'answer') || typeof t.answer !== 'string')) ctx.fail(400, 'Only the answer can be corrected here.');
      }
      const english = hands ? HANDS : a;
      const changed = row.answer !== english;
      const reprintWarning = row.state === 'printed';
      const textRows = textRowsOf(ctx.db, row.id);
      ctx.db.tx(() => {
        ctx.db.run(`UPDATE guide_question SET answer = ?, state = 'closed', checked_by_role = ?, checked_at = ? WHERE id = ?`, english, role, ctx.today(), row.id);
        for (const { code } of others) {
          const existing = textRows.find(t => t.language === code) ?? null;
          let next = existing;
          if (changed) next = staleAfterAnswerChange(next);
          if (hands) next = applyHands(next, HANDS_TRANSLATIONS[code] ?? null);
          else if (Object.hasOwn(tr, code)) {
            next = applyEdit(next, { question: row.question, answer: english }, { answer: tr[code].answer });
            if (next && next.answer == null) next = { ...next, corrected: 0 };
          }
          if (next) ctx.db.run(`INSERT INTO guide_question_text (question_id, language, question, answer, corrected) VALUES (?, ?, ?, ?, ?) ON CONFLICT(question_id, language) DO UPDATE SET question = excluded.question, answer = excluded.answer, corrected = excluded.corrected`, row.id, code, next.question, next.answer, next.corrected);
          else if (existing) ctx.db.run(`DELETE FROM guide_question_text WHERE question_id = ? AND language = ?`, row.id, code);
        }
      });
      const saved = questionOf(ctx, station.id, row.id);
      return {
        question: questionJson(saved, textRowsOf(ctx.db, row.id), languages),
        reprintWarning,
        message: `Answer saved. The question "${row.question}" is closed: print the sheet and the new contents page.`,
      };
    },
  },
];
