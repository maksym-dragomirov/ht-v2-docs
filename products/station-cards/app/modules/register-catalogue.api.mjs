const BOARD = 'SELECT b.id, b.code, b.name, b.retired, (SELECT COUNT(*) FROM card c WHERE c.board_id = b.id AND c.retired = 0) AS cards FROM board b';
const ROLE = 'SELECT r.id, r.role AS name, (SELECT COUNT(*) FROM station s WHERE s.responsible_id = r.id) AS stations FROM responsible r';
const toBoard = r => ({ id: r.id, code: r.code, name: r.name, retired: Boolean(r.retired), cards: r.cards });
const getBoard = (db, where, value) => { const r = db.get(`${BOARD} WHERE ${where}`, value); return r ? toBoard(r) : null; };
const getRole = (db, where, value) => { const r = db.get(`${ROLE} WHERE ${where}`, value); return r ? { id: r.id, name: r.name, stations: r.stations } : null; };
const exists = (ctx, get, message) => { const v = /^[1-9][0-9]*$/.test(ctx.params.id) ? get(Number(ctx.params.id)) : null; if (!v) ctx.fail(404, message); return v; };

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function checkName(value, label = 'Name') {
  if (typeof value !== 'string' || !value.trim()) return { ok: false, error: `${label} is required` };
  const v = value.trim();
  if (v.length > 60) return { ok: false, error: `${label} must be at most 60 characters` };
  if ([...v].some(c => c.charCodeAt(0) <= 0x1f)) return { ok: false, error: `${label} contains characters that are not allowed` };
  return { ok: true, value: v };
}

export function checkRoleName(value) {
  const r = checkName(value, 'Role');
  if (!r.ok || /^[\p{L}][\p{L} -]{1,59}$/u.test(r.value)) return r;
  return { ok: false, error: 'A role is a job title, not a person: use letters, spaces and hyphens only' };
}

export function checkBoardCode(value) {
  if (typeof value !== 'string' || !value.trim()) return { ok: false, error: 'Board code is required' };
  const v = value.trim();
  return /^[A-Z]{2,4}-[0-9]{2,3}$/.test(v) ? { ok: true, value: v }
    : { ok: false, error: 'Board code looks like EL-01: 2 to 4 capital letters, a hyphen and 2 or 3 digits' };
}

export function unknownField(body, allowed) {
  const key = Object.keys(body).find(k => !allowed.includes(k));
  return key === undefined ? null : `Unknown field: ${key}`;
}

export function requireAdmin(ctx) {
  if (ctx.role !== 'santa' && ctx.role !== 'halls-admin') ctx.fail(403, 'Forbidden');
}

export const listBoards = db => db.all(`${BOARD} ORDER BY b.id`).map(toBoard);
export const listRoles = db => db.all(`${ROLE} ORDER BY r.id`).map(r => ({ id: r.id, name: r.name, stations: r.stations }));

export const routes = [
  { method: 'GET', path: '/api/admin/boards', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    return { boards: listBoards(ctx.db) };
  } },
  { method: 'POST', path: '/api/admin/boards', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const body = ctx.body ?? {};
    const extra = unknownField(body, ['code', 'name']);
    if (extra) ctx.fail(400, extra);
    const code = checkBoardCode(body.code);
    if (!code.ok) ctx.fail(400, code.error);
    const name = checkName(body.name, 'Board name');
    if (!name.ok) ctx.fail(400, name.error);
    if (ctx.db.get('SELECT id FROM board WHERE code = ?', code.value)) ctx.fail(409, 'A board with this code already exists');
    ctx.db.run('INSERT INTO board (code, name, retired) VALUES (?, ?, 0)', code.value, name.value);
    return ctx.json(201, { board: getBoard(ctx.db, 'b.code = ?', code.value) });
  } },
  { method: 'PUT', path: '/api/admin/boards/:id', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const row = exists(ctx, id => getBoard(ctx.db, 'b.id = ?', id), 'Board not found');
    const body = ctx.body ?? {};
    const extra = unknownField(body, ['code', 'name', 'retired']);
    if (extra) ctx.fail(400, extra);
    if (!Object.keys(body).length) ctx.fail(400, 'Nothing to change');
    if ('retired' in body && body.retired !== false) ctx.fail(400, 'Use DELETE to retire');
    const code = 'code' in body ? checkBoardCode(body.code) : { ok: true, value: row.code };
    if (!code.ok) ctx.fail(400, code.error);
    const name = 'name' in body ? checkName(body.name, 'Board name') : { ok: true, value: row.name };
    if (!name.ok) ctx.fail(400, name.error);
    if (ctx.db.get('SELECT id FROM board WHERE code = ? AND id <> ?', code.value, row.id)) ctx.fail(409, 'A board with this code already exists');
    ctx.db.run('UPDATE board SET code = ?, name = ?, retired = ? WHERE id = ?', code.value, name.value, 'retired' in body ? 0 : Number(row.retired), row.id);
    return { board: getBoard(ctx.db, 'b.id = ?', row.id) };
  } },
  { method: 'DELETE', path: '/api/admin/boards/:id', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const row = exists(ctx, id => getBoard(ctx.db, 'b.id = ?', id), 'Board not found');
    if (row.retired) return { board: row };
    const left = ctx.db.tx(db => {
      const n = db.get('SELECT COUNT(*) AS n FROM card WHERE board_id = ? AND retired = 0', row.id).n;
      if (!n) db.run('UPDATE board SET retired = 1 WHERE id = ?', row.id);
      return n;
    });
    if (left) ctx.fail(409, `This board still has ${plural(left, 'card', 'cards')}. Retire or move ${left === 1 ? 'it' : 'them'} first.`);
    return { board: getBoard(ctx.db, 'b.id = ?', row.id) };
  } },
  { method: 'GET', path: '/api/admin/roles', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    return { roles: listRoles(ctx.db) };
  } },
  { method: 'POST', path: '/api/admin/roles', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const body = ctx.body ?? {};
    const extra = unknownField(body, ['name']);
    if (extra) ctx.fail(400, extra);
    const name = checkRoleName(body.name);
    if (!name.ok) ctx.fail(400, name.error);
    if (ctx.db.get('SELECT id FROM responsible WHERE lower(role) = lower(?)', name.value)) ctx.fail(409, 'This role already exists');
    ctx.db.run('INSERT INTO responsible (role) VALUES (?)', name.value);
    return ctx.json(201, { role: getRole(ctx.db, 'r.role = ?', name.value) });
  } },
  { method: 'PUT', path: '/api/admin/roles/:id', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const row = exists(ctx, id => getRole(ctx.db, 'r.id = ?', id), 'Role not found');
    const body = ctx.body ?? {};
    const extra = unknownField(body, ['name']);
    if (extra) ctx.fail(400, extra);
    if (!('name' in body)) ctx.fail(400, 'Nothing to change');
    const name = checkRoleName(body.name);
    if (!name.ok) ctx.fail(400, name.error);
    if (ctx.db.get('SELECT id FROM responsible WHERE lower(role) = lower(?) AND id <> ?', name.value, row.id)) ctx.fail(409, 'This role already exists');
    ctx.db.run('UPDATE responsible SET role = ? WHERE id = ?', name.value, row.id);
    return { role: getRole(ctx.db, 'r.id = ?', row.id) };
  } },
  { method: 'DELETE', path: '/api/admin/roles/:id', perm: 'PERM-02', handler(ctx) {
    requireAdmin(ctx);
    const row = exists(ctx, id => getRole(ctx.db, 'r.id = ?', id), 'Role not found');
    const left = ctx.db.tx(db => {
      const n = db.get('SELECT COUNT(*) AS n FROM station WHERE responsible_id = ?', row.id).n;
      if (!n) db.run('DELETE FROM responsible WHERE id = ?', row.id);
      return n;
    });
    if (left) ctx.fail(409, `This role is still assigned to ${plural(left, 'station', 'stations')}. Assign ${left === 1 ? 'it' : 'them'} another role first.`);
  } }
];
