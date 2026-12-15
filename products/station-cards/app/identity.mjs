// Who is acting? Decision D-P03: no sign-in (ROQ-21). The role and hall arrive in headers set
// by the UI's "Working as" switch. Platform-owned (locked).
import { ROLES, SCOPED_ROLES } from './permissions.mjs';

/** Returns { role, hall } or { error: 400 reason }. Missing x-role means `anyone`. */
export function identify(headers) {
  const role = headers['x-role'] ?? 'anyone';
  if (!ROLES.includes(role)) return { error: 'Unknown role' };
  let hall = null;
  const raw = headers['x-hall'];
  if (raw !== undefined && SCOPED_ROLES.includes(role)) {
    if (!/^[1-9]\d{0,8}$/.test(raw)) return { error: 'Invalid hall' };
    hall = Number(raw);
  }
  return { role, hall };
}
