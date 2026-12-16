import { stationOf, questionOf, refuses, REFUSAL, questionJson, languagesOf, textRowsOf } from './guide-ask.api.mjs';

const FIELDS = ['changed', 'missing', 'wrong'];
const seasonStartOf = ctx => Number(ctx.db.get(`SELECT value FROM config WHERE key = ?`, 'season_start_month')?.value ?? 9);

/** Season named by the year it starts in: dates before startMonth belong to the previous year. */
export function seasonOf(dateText, startMonth = 9) {
  const year = Number(dateText.slice(0, 4));
  return String(Number(dateText.slice(5, 7)) < startMonth ? year - 1 : year);
}

export const routes = [
  {
    method: 'GET', path: '/api/stations/:stationId/guide/review', perm: 'PERM-01',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const season = seasonOf(ctx.today(), seasonStartOf(ctx));
      const talk = ctx.db.get(`SELECT changed, missing, wrong FROM guide_review_talk WHERE station_id = ? AND season = ?`, station.id, season);
      return {
        station: { id: station.id, name: station.name, hallId: station.hallId, hall: station.hall },
        season,
        talk: talk ? { changed: talk.changed ?? '', missing: talk.missing ?? '', wrong: talk.wrong ?? '' } : null,
        binderCount: ctx.db.get(`SELECT COUNT(*) AS n FROM guide_question WHERE station_id = ? AND state IN ('closed', 'printed')`, station.id).n,
        rows: ctx.db.all(`SELECT id, question, topic, state, checked_at AS checkedAt FROM guide_question WHERE station_id = ? ORDER BY id`, station.id),
      };
    },
  },
  {
    method: 'PUT', path: '/api/stations/:stationId/guide/review/talk', perm: 'PERM-02',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const season = seasonOf(ctx.today(), seasonStartOf(ctx));
      const raw = FIELDS.map(f => (ctx.body[f] === undefined ? '' : ctx.body[f]));
      if (raw.some(v => typeof v !== 'string')) ctx.fail(400, 'Invalid text.');
      if (raw.some(v => v.length > 1000)) ctx.fail(400, 'Each answer may have at most 1000 characters.');
      const [changed, missing, wrong] = raw.map(v => v.trim());
      if (!changed && !missing && !wrong) ctx.fail(400, `Write down at least one of the veteran's answers.`);
      if ([changed, missing, wrong].some(t => refuses(t))) ctx.fail(400, REFUSAL);
      ctx.db.run(`INSERT OR REPLACE INTO guide_review_talk (station_id, season, changed, missing, wrong) VALUES (?, ?, ?, ?, ?)`, station.id, season, changed || null, missing || null, wrong || null);
      return { season, talk: { changed, missing, wrong }, message: 'Talk saved.' };
    },
  },
  {
    method: 'POST', path: '/api/stations/:stationId/guide/questions/:questionId/confirm', perm: 'PERM-02',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const question = questionOf(ctx, station.id, ctx.params.questionId);
      if (question.state === 'open') ctx.fail(409, 'An open question has no answer to confirm.');
      const date = ctx.today();
      ctx.db.run(`UPDATE guide_question SET checked_at = ? WHERE id = ?`, date, question.id);
      const row = ctx.db.get(`SELECT * FROM guide_question WHERE id = ?`, question.id);
      return {
        question: questionJson(row, textRowsOf(ctx.db, question.id), languagesOf(ctx.db, station.id)),
        message: `"${row.question}": confirmed, new check date ${date}.`,
      };
    },
  },
  {
    method: 'DELETE', path: '/api/stations/:stationId/guide/questions/:questionId', perm: 'PERM-02',
    handler: async ctx => {
      const station = stationOf(ctx, ctx.params.stationId);
      const question = questionOf(ctx, station.id, ctx.params.questionId);
      if (ctx.query.confirm !== 'yes') ctx.fail(400, 'Press Remove for good to confirm.');
      ctx.db.tx(() => {
        ctx.db.run(`DELETE FROM guide_question WHERE id = ?`, question.id);
      });
      return { removed: question.id, message: `"${question.question}" is removed from the binder. It will not be in the next print.` };
    },
  },
];
