import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kindLabel, sheetFooter, stamp } from '../app/modules/guide-print.api.mjs';

test('[AC-6091] stamp shows UTC minutes and drops seconds', () => {
  const rows = [
    ['2026-12-15T10:00:00Z', '2026-12-15 10:00'],
    ['2026-12-15T00:00:00Z', '2026-12-15 00:00'],
    ['2026-12-31T23:59:59Z', '2026-12-31 23:59'],
  ];
  for (const [iso, want] of rows) assert.equal(stamp(iso), want);
});

test('[AC-6091] sheetFooter names the checker, check date and print stamp', () => {
  const rows = [
    ['setup technician', '2026-12-12', '2026-12-15 10:00', 'Checked by: setup technician, 2026-12-12. Printed 2026-12-15 10:00.'],
    [null, null, '2026-12-15 10:00', 'Checked by: —, —. Printed 2026-12-15 10:00.'],
  ];
  for (const [role, date, stampText, want] of rows) assert.equal(sheetFooter(role, date, stampText), want);
});

test('[AC-6091] kindLabel captions a machine translation', () => {
  assert.equal(kindLabel('Polish', 'machine'), '(Polish, machine translation)');
  assert.equal(kindLabel('Ukrainian', 'machine'), '(Ukrainian, machine translation)');
});
