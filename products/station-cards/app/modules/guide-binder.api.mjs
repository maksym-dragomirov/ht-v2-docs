import { stationOf, languagesOf, questionOf, textRowsOf, questionJson, bump, TOPICS } from './guide-ask.api.mjs';

export function searchWords(q) {
  return typeof q === 'string' ? q.toLowerCase().split(/\s+/).filter(Boolean) : [];
}

export function matchesAll(words, texts) {
  const haystack = texts.filter(Boolean).join(' ').toLowerCase();
  return words.every(word => haystack.includes(word));
}

export const routes = [
  {
    method: 'GET', path: '/api/stations/:stationId/guide', perm: 'PERM-01',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const q = ctx.query.q ?? '';
      if (q.length > 200) ctx.fail(400, 'The search is too long.');
      const languages = languagesOf(ctx.db, station.id);
      const all = ctx.db.all(`SELECT * FROM guide_question WHERE station_id = ? ORDER BY id`, station.id)
        .map(row => ({ row, textRows: textRowsOf(ctx.db, row.id) }));
      const words = searchWords(q);
      const found = all.filter(({ row, textRows }) => matchesAll(words,
        [row.question, row.answer, ...textRows.flatMap(t => [t.question, t.answer])]));
      const countOf = state => found.filter(({ row }) => row.state === state).length;
      return {
        station, topics: TOPICS, languages, q,
        counts: { open: countOf('open'), closed: countOf('closed'), printed: countOf('printed') },
        binderCount: all.filter(({ row }) => row.state === 'closed' || row.state === 'printed').length,
        questions: found.map(({ row, textRows }) => questionJson(row, textRows, languages)),
      };
    },
  },
  {
    method: 'POST', path: '/api/stations/:stationId/guide/questions/:questionId/repeat', perm: 'PERM-02',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const question = questionOf(ctx, station.id, ctx.params.questionId);
      if (question.state !== 'printed') ctx.fail(409, 'Only a printed sheet can be shown as already in the binder.');
      bump(ctx.db, station.hallId, ctx.month(), 'repeat');
      const sheet = { id: question.id, topic: question.topic, question: question.question };
      return {
        counted: 'repeat', sheet,
        message: `Counted as "already in the binder". Show the newcomer the sheet "${sheet.question}" under "${sheet.topic}".`,
      };
    },
  },
];
