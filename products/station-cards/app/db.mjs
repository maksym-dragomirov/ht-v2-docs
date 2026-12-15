// Thin wrapper over node:sqlite. Platform-owned (locked).
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const sqlFiles = dir => readdirSync(dir).filter(f => f.endsWith('.sql')).sort().map(f => [f, resolve(dir, f)]);

/** Open a database. `:memory:` gives a private in-memory one. */
export function openDb(path = ':memory:') {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
  const raw = new DatabaseSync(path);
  raw.exec('PRAGMA foreign_keys = ON');
  if (path !== ':memory:') raw.exec('PRAGMA journal_mode = WAL');
  const cache = new Map();
  const stmt = sql => {
    let s = cache.get(sql);
    if (!s) cache.set(sql, s = raw.prepare(sql));
    return s;
  };
  let depth = 0;
  const db = {
    raw,
    path,
    /** Rows as plain objects. Params: positional values or one object of named values. */
    all: (sql, ...params) => stmt(sql).all(...params).map(r => ({ ...r })),
    get: (sql, ...params) => { const r = stmt(sql).get(...params); return r && { ...r }; },
    /** Returns { changes, lastInsertRowid } (lastInsertRowid is a number). */
    run: (sql, ...params) => {
      const r = stmt(sql).run(...params);
      return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) };
    },
    exec: sql => raw.exec(sql),
    /** Run fn atomically; nested calls use savepoints. Rolls back when fn throws. */
    tx(fn) {
      const name = 'sp' + depth++;
      raw.exec(depth === 1 ? 'BEGIN' : `SAVEPOINT ${name}`);
      try {
        const result = fn(db);
        raw.exec(depth === 1 ? 'COMMIT' : `RELEASE ${name}`);
        return result;
      } catch (e) {
        raw.exec(depth === 1 ? 'ROLLBACK' : `ROLLBACK TO ${name}; RELEASE ${name}`);
        throw e;
      } finally { depth--; }
    },
    /** Apply migrations/*.sql in filename order, once each (tracked in schema_migrations). */
    migrate(dir) {
      raw.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
      const done = new Set(db.all('SELECT name FROM schema_migrations').map(r => r.name));
      const applied = [];
      for (const [name, file] of sqlFiles(dir)) {
        if (done.has(name)) continue;
        const sql = readFileSync(file, 'utf8');
        db.tx(() => {
          raw.exec(sql);
          db.run('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)', name, new Date().toISOString());
        });
        applied.push(name);
      }
      return applied;
    },
    /** Apply seed/*.sql when the register is empty (no halls yet). Returns whether it seeded. */
    seed(dir) {
      if (db.get('SELECT COUNT(*) AS n FROM hall').n > 0) return false;
      for (const [, file] of sqlFiles(dir)) db.tx(() => raw.exec(readFileSync(file, 'utf8')));
      return true;
    },
    close() { raw.close(); }
  };
  return db;
}

/** Delete a database file and its WAL/SHM siblings (test reset of a file database). */
export function removeDbFiles(path) {
  for (const suffix of ['', '-wal', '-shm']) rmSync(path + suffix, { force: true });
}
