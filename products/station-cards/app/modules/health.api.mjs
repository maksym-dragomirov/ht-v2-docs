// Example API module (and the only one the platform ships). An epic adds app/modules/<slice>.api.mjs
// exporting `routes` in the same shape; the harness discovers it, no shared file is edited.
import { ROLES, ROLE_LABELS, SCOPED_ROLES } from '../permissions.mjs';

export const routes = [
  { method: 'GET', path: '/api/health', perm: 'public', handler: () => ({ ok: true }) },
  {
    // Feeds the "Working as" switch: the roles, and the halls a scoped role can pick.
    method: 'GET', path: '/api/roles', perm: 'public',
    handler: ctx => ({
      roles: ROLES.map(id => ({ id, label: ROLE_LABELS[id], scoped: SCOPED_ROLES.includes(id) })),
      halls: ctx.db.all('SELECT id, name FROM hall WHERE retired = 0 ORDER BY id')
    })
  }
];
