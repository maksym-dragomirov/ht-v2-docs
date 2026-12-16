import { stationOffer } from './notes-leave.api.mjs';

const ID = /^[1-9]\d*$/;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const isId = value => ID.test(String(value ?? ''));
const isHandled = note => Number(note.handled) === 1;

const STATION_SQL = `SELECT s.id, s.name, s.hall_id AS hallId, h.name AS hall, r.role AS responsible FROM station s JOIN hall h ON h.id = s.hall_id LEFT JOIN responsible r ON r.id = s.responsible_id WHERE s.id = ?`;
const NOTES_SQL = `SELECT n.id, c.code, c.title, n.month, n.text, n.handled FROM near_miss_note n JOIN card c ON c.id = n.card_id WHERE c.station_id = ?`;
const NOTE_SQL = `SELECT n.id, s.hall_id AS hallId FROM near_miss_note n JOIN card c ON c.id = n.card_id JOIN station s ON s.id = c.station_id WHERE n.id = ?`;

export function orderNotes(rows) {
  return [...rows].sort((a, b) =>
    cmp(Number(a.handled), Number(b.handled))
    || cmp(b.month, a.month)
    || cmp(a.code, b.code)
    || cmp(a.id, b.id));
}

const noteView = n => ({
  id: n.id, code: n.code, title: n.title, month: n.month, text: n.text, handled: isHandled(n)
});

export const routes = [
  {
    method: 'GET', path: '/api/stations/:stationId/notes', perm: 'PERM-02',
    handler(ctx) {
      const station = isId(ctx.params.stationId) ? ctx.db.get(STATION_SQL, ctx.params.stationId) : null;
      if (!station) ctx.fail(404, 'Station not found');
      ctx.requireScope(station.hallId);
      const rows = ctx.db.all(NOTES_SQL, station.id);
      const offer = stationOffer(ctx.db, station.id);
      return {
        station: { id: station.id, name: station.name, hallId: station.hallId, hall: station.hall },
        responsible: station.responsible ?? null,
        offered: offer.offered,
        offerReason: offer.reason,
        openCount: rows.filter(n => !isHandled(n)).length,
        notes: orderNotes(rows).map(noteView)
      };
    }
  },
  {
    method: 'POST', path: '/api/notes/:noteId/dealt-with', perm: 'PERM-02',
    handler(ctx) {
      const note = isId(ctx.params.noteId) ? ctx.db.get(NOTE_SQL, ctx.params.noteId) : null;
      if (!note) ctx.fail(404, 'Note not found');
      ctx.requireScope(note.hallId);
      ctx.db.run('UPDATE near_miss_note SET handled = 1 WHERE id = ?', note.id);
      return { id: note.id, handled: true };
    }
  }
];
