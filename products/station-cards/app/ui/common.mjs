// Shared widgets. Platform-owned (locked). Epics import these and follow the data-testid
// conventions in ARCHITECTURE.md.
import { h } from './dom.mjs';
import { canOpen } from './router.mjs';

export const STATUS = {
  current: 'Current',
  needs_update: 'Needs update',
  needs_replacement: 'Replace the paper card'
};

const BELL_LABEL = { red: 'Cards need to be updated', yellow: 'Instructions need to be updated' };

/**
 * A bell: nothing at all when count is 0, else a coloured "🔔 n".
 * color 'red' = cards/requests, 'yellow' = open guide questions.
 * Default data-testid is `bell-<color>`; scope it inside a tile's own testid.
 */
export function bell(count, color = 'red', { testid = `bell-${color}`, label = BELL_LABEL[color] ?? 'Open items' } = {}) {
  if (!(count > 0)) return null;
  return h('span', { class: `bell bell-${color}`, testid, 'aria-label': `${label}: ${count}`, role: 'img' }, `🔔 ${count}`);
}

/** A card status chip; data-testid `status-<status>` with dashes, e.g. status-needs-update. */
export function statusChip(status) {
  return h('span', { class: `chip chip-${status.replaceAll('_', '-')}`, testid: `status-${status.replaceAll('_', '-')}` }, STATUS[status] ?? status);
}

/** kind: 'info' | 'warn' | 'err' | 'ok'. */
export function banner(kind, title, body, testid = 'banner') {
  return h('div', { class: `note n-${kind}`, role: kind === 'err' ? 'alert' : 'status', testid },
    title ? h('b', null, title) : null, body);
}

/**
 * Breadcrumb from [[label, hash?], ...]. A link only when the actor may open the target;
 * otherwise plain text (PERM-06). The last item is the current page.
 */
export function breadcrumb(items) {
  const parts = [];
  items.forEach(([label, hash], i) => {
    if (i) parts.push(h('span', { class: 'sep', 'aria-hidden': 'true' }, '›'));
    const last = i === items.length - 1;
    parts.push(hash && !last && canOpen(hash)
      ? h('a', { href: hash }, label)
      : h('span', last ? { 'aria-current': 'page' } : null, label));
  });
  return h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb', testid: 'breadcrumb' }, parts);
}

export const panel = (title, ...children) => h('section', { class: 'panel' }, title ? h('h2', null, title) : null, ...children);

/** Wrap a wide table so it scrolls inside its panel instead of the page. */
export const scroll = table => h('div', { class: 'scroll' }, table);
