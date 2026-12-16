// Server side of permissions. Platform-owned (locked). The matrix itself is in shared/ so the
// browser uses the identical rules.
import { ROUTE_PERMS } from './shared/permissions.mjs';
export * from './shared/permissions.mjs';

let registered = [];

/** Called by the harness at startup with every route it registered. */
export function registerRoutes(routes) {
  registered = routes.map(r => ({ method: r.method, path: r.path, perm: r.perm }));
}

/** Every registered route with its perm, so a test can assert none lacks one. */
export function permissionAudit() {
  return registered.map(r => ({ ...r }));
}

export const PUBLIC_ROUTES = ['GET /api/health', 'GET /api/roles', 'GET /api/ui-modules', 'GET /api/access/me'];

export function auditRoutes(routes, { publicAllowed = PUBLIC_ROUTES, testApi = false } = {}) {
  const seen = new Set();
  const problems = [];
  for (const { method, path, perm } of routes) {
    const key = `${method} ${path}`;
    const pattern = `${method} ${path.replace(/(^|\/):[^/]+/g, '$1:')}`;
    const testRoute = path.startsWith('/api/test/');
    if (!ROUTE_PERMS.includes(perm)) problems.push(key + ': perm missing or unknown');
    if (seen.has(pattern)) problems.push(key + ': duplicate');
    seen.add(pattern);
    if (perm === 'public' && !testRoute && !publicAllowed.includes(key)) {
      problems.push(key + ': public route not on the allowlist');
    }
    if (testRoute && !testApi) problems.push(key + ': test route without the test API');
    if (!path.startsWith('/api/')) problems.push(key + ': path outside /api/');
  }
  return problems;
}
