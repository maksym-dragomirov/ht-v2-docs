// Hash router and page registry. Platform-owned (locked). Routes look like '/halls/:hallId';
// a page may declare an array of routes. When several match, the one with fewer parameters wins.
import { getActor } from './dom.mjs';
import { canOpenPage, pagesFor } from '../shared/permissions.mjs';

const pages = [];

export function register(page) {
  const routes = [].concat(page.route);
  for (const route of routes) {
    const names = [];
    const pattern = route.split('/').map(seg => {
      if (!seg.startsWith(':')) return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      names.push(seg.slice(1));
      return '([^/]+)';
    }).join('/');
    pages.push({ page, route, names, regex: new RegExp('^' + pattern + '$') });
  }
}

export const registeredPages = () => [...new Set(pages.map(p => p.page))];

export function parseHash(hash) {
  const raw = hash.replace(/^#/, '') || '/';
  const [path, search = ''] = raw.split('?');
  return { path: path.replace(/(.)\/$/, '$1'), query: Object.fromEntries(new URLSearchParams(search)) };
}

/** { page, params, query } for a hash, or null when no page matches. */
export function resolve(hash) {
  const { path, query } = parseHash(hash);
  let best = null;
  for (const entry of pages) {
    const m = entry.regex.exec(path);
    if (!m) continue;
    if (!best || entry.names.length < best.entry.names.length) best = { entry, m };
  }
  if (!best) return null;
  const params = Object.fromEntries(best.entry.names.map((n, i) => [n, decodeURIComponent(best.m[i + 1])]));
  return { page: best.entry.page, params, query };
}

/** May the current actor open this hash? Unknown pages are not allowed. */
export function canOpen(hash) {
  const found = resolve(hash);
  if (!found) return false;
  const { role, hall } = getActor();
  return canOpenPage(role, hall, found.page, found.params.hallId);
}

export const landing = () => {
  const { role, hall } = getActor();
  return pagesFor(role, hall).landing;
};

export function navigate(hash, { replace = false } = {}) {
  const target = hash.startsWith('#') ? hash : '#' + hash;
  if (replace) location.replace(target);
  else location.hash = target;
}

export const currentHash = () => location.hash || '#/';
