import { plural, checkName, unknownField, requireAdmin } from './register-catalogue.api.mjs';

const ICONS = ['chip', 'saw', 'sew', 'book', 'gift', 'gear'];
const HALL_SQL = 'SELECT h.id, h.name, h.icon, h.retired, (SELECT COUNT(*) FROM station s WHERE s.hall_id = h.id AND s.retired = 0) AS stations FROM hall h';
const STATION_SQL = 'SELECT s.id, s.hall_id AS hallId, h.name AS hall, s.name, s.responsible_id AS responsibleId, r.role AS responsible, (SELECT COUNT(*) FROM card c WHERE c.station_id = s.id AND c.retired = 0) AS cards, (SELECT COUNT(*) FROM worker w WHERE w.station_id = s.id AND w.retired = 0) AS workers, s.retired FROM station s JOIN hall h ON h.id = s.hall_id LEFT JOIN responsible r ON r.id = s.responsible_id';

const toHall = r => ({ id: r.id, name: r.name, icon: r.icon ?? null, retired: Boolean(r.retired), stations: r.stations });
const toStation = r => ({ id: r.id, hallId: r.hallId, hall: r.hall, name: r.name, responsibleId: r.responsibleId ?? null, responsible: r.responsible ?? null, cards: r.cards, workers: r.workers, retired: Boolean(r.retired) });

export const listAdminHalls = db => db.all(`${HALL_SQL} ORDER BY h.id`).map(toHall);
export const listAdminStations = (db, hallId = null) => db.all(`${STATION_SQL} WHERE (? IS NULL OR s.hall_id = ?) ORDER BY s.id`, hallId, hallId).map(toStation);

const hallOf = (db, id) => listAdminHalls(db).find(h => h.id === id);
const stationOf = (db, id) => listAdminStations(db).find(s => s.id === id);
const idOf = (ctx, message) => (/^[1-9][0-9]*$/.test(ctx.params.id) ? Number(ctx.params.id) : ctx.fail(404, message));
const checkIcon = value => {
  const v = value ?? null;
  return v === null || ICONS.includes(v) ? { ok: true, value: v } : { ok: false, error: 'Unknown icon' };
};
const checkRole = (db, value) => {
  const v = value ?? null;
  if (v === null) return { ok: true, value: null };
  if (Number.isInteger(v) && db.get('SELECT id FROM responsible WHERE id = ?', v)) return { ok: true, value: v };
  return { ok: false, error: 'Unknown responsible role' };
};
const hallNameTaken = (db, name, selfId = -1) => db.get('SELECT id FROM hall WHERE name = ? AND id <> ?', name, selfId);
const stationNameTaken = (db, hallId, name, selfId = -1) => db.get('SELECT id FROM station WHERE hall_id = ? AND name = ? AND id <> ?', hallId, name, selfId);

export const routes = [
  { method: 'GET', path: '/api/admin/halls', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    return { halls: listAdminHalls(ctx.db) };
  } },
  { method: 'POST', path: '/api/admin/halls', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const body = ctx.body ?? {};
    const extra = unknownField(body, ['name', 'icon']);
    if (extra) ctx.fail(400, extra);
    const name = checkName(body.name, 'Hall name');
    if (!name.ok) ctx.fail(400, name.error);
    const icon = checkIcon(body.icon);
    if (!icon.ok) ctx.fail(400, icon.error);
    if (hallNameTaken(ctx.db, name.value)) ctx.fail(409, 'A hall with this name already exists');
    ctx.db.run('INSERT INTO hall (name, icon, retired) VALUES (?, ?, 0)', name.value, icon.value);
    const id = ctx.db.get('SELECT id FROM hall WHERE name = ?', name.value).id;
    return ctx.json(201, { hall: hallOf(ctx.db, id) });
  } },
  { method: 'PUT', path: '/api/admin/halls/:id', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const row = hallOf(ctx.db, idOf(ctx, 'Hall not found'));
    if (!row) ctx.fail(404, 'Hall not found');
    const body = ctx.body ?? {};
    const extra = unknownField(body, ['name', 'icon', 'retired']);
    if (extra) ctx.fail(400, extra);
    if (!Object.keys(body).length) ctx.fail(400, 'Nothing to change');
    if ('retired' in body && body.retired !== false) ctx.fail(400, 'Use DELETE to retire');
    const name = 'name' in body ? checkName(body.name, 'Hall name') : { ok: true, value: row.name };
    if (!name.ok) ctx.fail(400, name.error);
    const icon = 'icon' in body ? checkIcon(body.icon) : { ok: true, value: row.icon };
    if (!icon.ok) ctx.fail(400, icon.error);
    if (hallNameTaken(ctx.db, name.value, row.id)) ctx.fail(409, 'A hall with this name already exists');
    ctx.db.run('UPDATE hall SET name = ?, icon = ?, retired = ? WHERE id = ?', name.value, icon.value, 'retired' in body ? 0 : Number(row.retired), row.id);
    return { hall: hallOf(ctx.db, row.id) };
  } },
  { method: 'DELETE', path: '/api/admin/halls/:id', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const row = hallOf(ctx.db, idOf(ctx, 'Hall not found'));
    if (!row) ctx.fail(404, 'Hall not found');
    if (row.retired) return { hall: row };
    const left = ctx.db.tx(db => {
      const n = db.get('SELECT COUNT(*) AS n FROM station WHERE hall_id = ? AND retired = 0', row.id).n;
      if (!n) db.run('UPDATE hall SET retired = 1 WHERE id = ?', row.id);
      return n;
    });
    if (left) ctx.fail(409, `This hall still has ${plural(left, 'station', 'stations')}. Retire ${left === 1 ? 'it' : 'them'} first.`);
    return { hall: hallOf(ctx.db, row.id) };
  } },
  { method: 'GET', path: '/api/admin/stations', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const q = ctx.query ?? {};
    let hallId = null;
    if (q.hallId !== undefined) {
      if (!/^[1-9][0-9]*$/.test(String(q.hallId))) ctx.fail(400, 'Invalid hall');
      hallId = Number(q.hallId);
    }
    return { stations: listAdminStations(ctx.db, hallId) };
  } },
  { method: 'POST', path: '/api/admin/stations', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const body = ctx.body ?? {};
    const extra = unknownField(body, ['hallId', 'name', 'responsibleId']);
    if (extra) ctx.fail(400, extra);
    if (!Number.isInteger(body.hallId) || !ctx.db.get('SELECT id FROM hall WHERE id = ? AND retired = 0', body.hallId)) ctx.fail(400, 'Unknown hall');
    const name = checkName(body.name, 'Station name');
    if (!name.ok) ctx.fail(400, name.error);
    const role = checkRole(ctx.db, body.responsibleId);
    if (!role.ok) ctx.fail(400, role.error);
    if (stationNameTaken(ctx.db, body.hallId, name.value)) ctx.fail(409, 'This hall already has a station with this name');
    ctx.db.run('INSERT INTO station (hall_id, name, responsible_id, retired) VALUES (?, ?, ?, 0)', body.hallId, name.value, role.value);
    const id = ctx.db.get('SELECT id FROM station WHERE hall_id = ? AND name = ?', body.hallId, name.value).id;
    return ctx.json(201, { station: stationOf(ctx.db, id) });
  } },
  { method: 'PUT', path: '/api/admin/stations/:id', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const row = stationOf(ctx.db, idOf(ctx, 'Station not found'));
    if (!row) ctx.fail(404, 'Station not found');
    const body = ctx.body ?? {};
    const extra = unknownField(body, ['name', 'responsibleId', 'retired']);
    if (extra) ctx.fail(400, extra);
    if (!Object.keys(body).length) ctx.fail(400, 'Nothing to change');
    if ('retired' in body && body.retired !== false) ctx.fail(400, 'Use DELETE to retire');
    const name = 'name' in body ? checkName(body.name, 'Station name') : { ok: true, value: row.name };
    if (!name.ok) ctx.fail(400, name.error);
    const role = 'responsibleId' in body ? checkRole(ctx.db, body.responsibleId) : { ok: true, value: row.responsibleId };
    if (!role.ok) ctx.fail(400, role.error);
    if ('retired' in body && hallOf(ctx.db, row.hallId).retired) ctx.fail(409, 'Restore its hall first.');
    if (stationNameTaken(ctx.db, row.hallId, name.value, row.id)) ctx.fail(409, 'This hall already has a station with this name');
    ctx.db.run('UPDATE station SET name = ?, responsible_id = ?, retired = ? WHERE id = ?', name.value, role.value, 'retired' in body ? 0 : Number(row.retired), row.id);
    return { station: stationOf(ctx.db, row.id) };
  } },
  { method: 'DELETE', path: '/api/admin/stations/:id', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const row = stationOf(ctx.db, idOf(ctx, 'Station not found'));
    if (!row) ctx.fail(404, 'Station not found');
    if (row.retired) return { station: row };
    const left = ctx.db.tx(db => {
      const n = db.get('SELECT COUNT(*) AS n FROM card WHERE station_id = ? AND retired = 0', row.id).n;
      if (!n) db.run('UPDATE station SET retired = 1 WHERE id = ?', row.id);
      return n;
    });
    if (left) ctx.fail(409, `This station still has ${plural(left, 'card', 'cards')}. Retire or move ${left === 1 ? 'it' : 'them'} first.`);
    return { station: stationOf(ctx.db, row.id) };
  } }
];
