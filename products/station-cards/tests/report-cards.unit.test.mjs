import assert from 'node:assert/strict';
import { beforeEach, afterEach, test } from 'node:test';
import { resolve } from 'node:path';
import { openDb } from '../app/db.mjs';
import {
  buildCardsReport, daysCell, findReportHall, listReportHalls, reportMonths, requestOutcomes
} from '../app/modules/report-cards.api.mjs';

let db;
beforeEach(() => {
  db = openDb(':memory:');
  db.migrate(resolve(import.meta.dirname, '../migrations'));
  db.seed(resolve(import.meta.dirname, '../seed'));
});
afterEach(() => db.close());

const report = (hallId, k = 5) => buildCardsReport(db, hallId, { k, source: 'default', month: '2026-12' });

function fileLatheRequest() {
  return Number(db.run(`
    INSERT INTO change_request (station_id, board_id, reason, created_at)
    VALUES (11, 8, 'test', '2026-12-14T08:00:00Z')
  `).lastInsertRowid);
}

function replace(code, at) {
  db.run("INSERT OR REPLACE INTO config (key, value) VALUES ('_test_clock', ?)", at);
  db.run('UPDATE card SET revision = revision + 1 WHERE code = ?', code);
  db.run("UPDATE card SET status = 'current' WHERE code = ?", code);
}

test('[AC-7011] formats the mean of unrounded days', () => {
  for (const [days, average, text] of [
    [[], null, '—'], [[2.1041666], 2.1, '2.1 (1 request)'], [[1, 2], 1.5, '1.5 (2 requests)'],
    [[0.04], 0, '0.0 (1 request)'], [[0.25], 0.3, '0.3 (1 request)'], [[0.24, 0.25], 0.2, '0.2 (2 requests)']
  ]) {
    assert.deepEqual(daysCell(days), { average, requests: days.length, text });
  }
});

test('[AC-7011] [AC-7012] follows all flagged cards to the latest replacement', () => {
  const [closed] = requestOutcomes(db, 2);
  assert.equal(closed.id, 4);
  assert.equal(closed.open, false);
  assert.ok(Math.abs(closed.days - 2.1041666) < 0.001);
  assert.deepEqual(requestOutcomes(db, 1)[0], { id: 1, hasRole: true, open: true, days: null });

  const id = fileLatheRequest();
  replace('K-146', '2026-12-16T08:00:00Z');
  assert.deepEqual(requestOutcomes(db, 2).find(row => row.id === id), { id, hasRole: false, open: true, days: null });
  assert.equal(report(2).open_requests_without_role, 1);
  assert.equal(report(1).open_requests_without_role, 0);
  replace('K-147', '2026-12-18T08:00:00Z');
  assert.deepEqual(requestOutcomes(db, 2).find(row => row.id === id), { id, hasRole: false, open: false, days: 4 });
  assert.equal(report(2).open_requests_without_role, 0);
  assert.equal(report(2).days.text, '3.1 (2 requests)');
});

test('[AC-7011] a retired card stops holding a request open', () => {
  const id = fileLatheRequest();
  replace('K-146', '2026-12-16T08:00:00Z');
  db.run("UPDATE card SET retired = 1 WHERE code = 'K-147'");
  assert.deepEqual(requestOutcomes(db, 2).find(row => row.id === id), { id, hasRole: false, open: false, days: 2 });
});

test('[AC-7012] station counts exclude retired stations', () => {
  db.run("INSERT INTO hall (id, name) VALUES (7, 'Test hall')");
  for (let i = 0; i < 6; i++) {
    db.run('INSERT INTO station (hall_id, name, responsible_id, retired) VALUES (7, ?, ?, ?)',
      `Test ${i}`, i < 3 || i === 5 ? 1 : null, Number(i === 5));
  }
  const { stations_with_role, stations_in_hall } = report(7);
  assert.deepEqual([stations_with_role, stations_in_hall], [3, 5]);
});

test('[AC-7013] counts handled and unhandled notes and keeps the latest 12 distinct months', () => {
  db.run(`
    INSERT INTO near_miss_note (card_id, month, text, handled)
    VALUES ((SELECT id FROM card WHERE code = 'K-145'), '2026-10', 'Test note for counting', 0)
  `);
  for (const k of [1, 2, 5]) {
    const cell = report(2, k).notes.find(row => row.month === '2026-10').cell;
    assert.deepEqual(cell, { suppressed: k === 5, count: k === 5 ? null : 2 });
  }
  assert.deepEqual(reportMonths(db, '2027-01'), ['2026-10', '2026-11', '2026-12', '2027-01']);
  const extraMonths = Array.from({ length: 10 }, (_, i) => `2027-${String(i + 1).padStart(2, '0')}`);
  for (const month of extraMonths) {
    db.run('INSERT INTO guide_ask_count (hall_id, month, new, repeat) VALUES (1, ?, 0, 0)', month);
  }
  assert.deepEqual(reportMonths(db, '2027-11'), ['2026-12', ...extraMonths, '2027-11']);
});

test('[AC-7042] excludes retired halls and rejects malformed or unknown ids', () => {
  db.run('UPDATE hall SET retired = 1 WHERE id = 2');
  for (const id of ['0', '2', '99', 'x', '1.5', ' 1', '01', '-1']) assert.equal(findReportHall(db, id), null, id);
  assert.deepEqual(findReportHall(db, '1'), { id: 1, name: 'Electronics' });
  assert.ok(listReportHalls(db).every(hall => hall.id !== 2));
});
