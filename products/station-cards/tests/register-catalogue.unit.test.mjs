import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../app/db.mjs';
import { checkBoardCode, checkName, checkRoleName, listBoards, listRoles } from '../app/modules/register-catalogue.api.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const freshDb = () => {
  const db = openDb(':memory:');
  db.migrate(resolve(root, 'migrations'));
  db.seed(resolve(root, 'seed'));
  return db;
};
const TITLE = 'A role is a job title, not a person: use letters, spaces and hyphens only';
const CODE = 'Board code looks like EL-01: 2 to 4 capital letters, a hyphen and 2 or 3 digits';

test('[AC-1051] accepts EL-01 and refuses malformed board codes', () => {
  assert.equal(checkBoardCode('EL-01').ok, true);
  for (const code of ['el-01', 'E-1', 'EL-1', 'ELECT-01']) {
    const r = checkBoardCode(code);
    assert.equal(r.ok, false, code);
    assert.equal(r.error, CODE);
  }
});

test('[AC-1051] bounds board names to 1 to 60 characters', () => {
  assert.deepEqual(checkName('  Ab  '), { ok: true, value: 'Ab' });
  assert.equal(checkName('', 'Board name').error, 'Board name is required');
  assert.equal(checkName('a'.repeat(60), 'Board name').ok, true);
  assert.equal(checkName('a'.repeat(61), 'Board name').error, 'Board name must be at most 60 characters');
});

test('[AC-1051] lists the 14 seed boards with EL-03 holding 19 cards', () => {
  const boards = listBoards(freshDb());
  assert.equal(boards.length, 14);
  assert.equal(boards.find(b => b.code === 'EL-03').cards, 19);
  assert.ok(boards.every(b => b.retired === false));
});

test('[AC-1053] accepts job titles and refuses codes, emails, digits and one letter', () => {
  assert.equal(checkRoleName('setup technician').ok, true);
  assert.equal(checkRoleName('Anna Kowalska').ok, true);
  for (const name of ['anna@elf.pl', 'ELF-1001', 'Role 2', 'x']) {
    const r = checkRoleName(name);
    assert.equal(r.ok, false, name);
    assert.equal(r.error, TITLE);
  }
});

test('[AC-1053] lists the five seed roles in id order', () => {
  const roles = listRoles(freshDb());
  assert.deepEqual(roles.map(r => r.name), ['setup technician', 'repair technician', 'quality technician', 'intake technician', 'shift lead']);
  assert.deepEqual(roles.map(r => r.id), [1, 2, 3, 4, 5]);
  assert.equal(roles[0].stations, 7);
});
