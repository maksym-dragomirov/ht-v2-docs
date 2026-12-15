// Server side of permissions. Platform-owned (locked). The matrix itself is in shared/ so the
// browser uses the identical rules.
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
