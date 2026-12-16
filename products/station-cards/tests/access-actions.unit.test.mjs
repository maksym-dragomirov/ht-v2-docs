import assert from 'node:assert/strict';
import test from 'node:test';
import { auditRoutes, permissionAudit, PUBLIC_ROUTES } from '../app/permissions.mjs';
import { start } from '../app/server.mjs';

test('[AC-8021] audit reports each defect in route order and supports an explicit allowlist', () => {
  const route = (path, perm, method = 'GET') => ({ method, path, perm });
  const expectedPublic = ['GET /api/health', 'GET /api/roles', 'GET /api/ui-modules', 'GET /api/access/me'];
  assert.deepEqual(PUBLIC_ROUTES, expectedPublic);
  assert.deepEqual(auditRoutes([route('/api/health', 'public'), route('/api/halls', 'PERM-01')]), []);
  const probe = route('/api/test/probe', 'public');
  assert.deepEqual(auditRoutes([
    route('/api/no-perm'), route('/api/bad-perm', 'PERM-06'),
    route('/api/halls/:a', 'PERM-01'), route('/api/halls/:b', 'PERM-01'),
    route('/api/extra', 'public'), route('/api/halls', 'public', 'POST'),
    probe, route('x/y', 'PERM-01'), route('x/y', '', 'GET')
  ]), [
    'GET /api/no-perm: perm missing or unknown',
    'GET /api/bad-perm: perm missing or unknown',
    'GET /api/halls/:b: duplicate',
    'GET /api/extra: public route not on the allowlist',
    'POST /api/halls: public route not on the allowlist',
    'GET /api/test/probe: test route without the test API',
    'GET x/y: path outside /api/',
    'GET x/y: perm missing or unknown',
    'GET x/y: duplicate',
    'GET x/y: path outside /api/'
  ]);
  assert.deepEqual(auditRoutes([probe], { testApi: true }), []);
  assert.deepEqual(auditRoutes([route('/api/extra', 'public')], { publicAllowed: ['GET /api/extra'] }), []);
});

test('[AC-8021] real registrations audit clean with and without the test API', async () => {
  for (const testApi of [true, false]) {
    const server = await start({ port: 0, dbPath: ':memory:', seed: true, testApi });
    try {
      const routes = permissionAudit();
      assert.deepEqual(auditRoutes(routes, { testApi }), []);
      const testRoutes = routes.filter(({ path }) => path.startsWith('/api/test/'));
      assert.equal(testRoutes.length > 0, testApi);
      assert.deepEqual(auditRoutes(routes), testRoutes.map(({ method, path }) => `${method} ${path}: test route without the test API`));
    } finally {
      await server.close();
    }
  }
});
