import assert from 'node:assert/strict';
import test from 'node:test';
import { can, canOpenPage, pagesFor } from '../app/permissions.mjs';

const office = ['halls', 'stations', 'workers', 'cards', 'cards-queue'];
const sections = ['halls', 'stations', 'workers', 'admin', 'cards', 'cards-queue', 'requests', 'report'];
const matrix = [
  ['santa', null, '#/halls', sections, [1, 2, 3, 4, 5]],
  ['board-changer', null, '#/requests', ['requests'], [3]],
  ['halls-admin', null, '#/halls', [...office, 'admin'], [1, 2, 5]],
  ['hall-responsible', 1, '#/halls/1', office, [1, 2, 5]],
  ['station-responsible', 1, '#/halls/1', office, [1, 2, 5]],
  ['anyone', null, '#/home', [], [5]]
];

test('[AC-8011] matrix covers reserved pages, actions and both hall scopes', () => {
  for (const [role, hall, landing, allowed, perms] of matrix) {
    assert.deepEqual(pagesFor(role, hall), { landing, sections: allowed });
    for (const n of [1, 2, 3, 4, 5]) {
      assert.equal(can(role, `PERM-0${n}`, { actorHall: hall }), perms.includes(n), role);
      if (hall) assert.equal(can(role, `PERM-0${n}`), false, role);
    }
    for (const section of sections) {
      const perm = { admin: 'PERM-02', requests: 'PERM-03', report: 'PERM-04' }[section] ?? 'PERM-01';
      assert.equal(canOpenPage(role, hall, { route: '/' + section, perm }), allowed.includes(section), role);
    }
    const scoped = { route: '/halls/:hallId', perm: 'PERM-01' };
    assert.equal(canOpenPage(role, hall, scoped, 1), allowed.includes('halls'));
    assert.equal(canOpenPage(role, hall, scoped, 2), !hall && allowed.includes('halls'));
    assert.equal(canOpenPage(role, hall, { route: '/cards/:code/note', perm: 'PERM-05' }), allowed.includes('cards'));
    assert.equal(canOpenPage(role, hall, { route: '/unreserved', perm: 'PERM-05' }), perms.includes(5));
  }
});
