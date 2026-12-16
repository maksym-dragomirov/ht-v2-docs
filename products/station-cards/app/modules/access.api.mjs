import { ROLE_LABELS, PERMS, can, pagesFor } from '../permissions.mjs';

export const routes = [{
  method: 'GET', path: '/api/access/me', perm: 'public',
  handler({ role, hall }) {
    const { landing, sections } = pagesFor(role, hall);
    const permissions = Object.keys(PERMS).filter(perm => can(role, perm, { actorHall: hall }));
    return { role, label: ROLE_LABELS[role], hall, landing, sections, permissions };
  }
}];
