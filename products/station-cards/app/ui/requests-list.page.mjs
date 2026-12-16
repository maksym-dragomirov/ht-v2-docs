// Board change requests (PERM-03): the list, the filed note and the overlap note.
import { api, errorBox, h } from './dom.mjs';
import { banner, panel, scroll } from './common.mjs';
import { cardCodeEl, formatTime, plural, progressEl, stateEl } from './requests-list-parts.mjs';

const HEADERS = ['Request', 'Where', 'Board', 'Replacement progress', 'State'];
const where = r => `${r.hall.name} › ${r.station.name}`;

function row(r, role) {
  const cards = h('div', { testid: `request-cards-${r.id}` }, r.cards.map(c => {
    const el = cardCodeEl(c.code, role);
    el.setAttribute('data-testid', `request-card-${r.id}-${c.code}`);
    return el;
  }));
  const days = r.state === 'closed' && r.daysToReplace != null
    && h('div', { testid: `request-days-${r.id}` }, `${r.daysToReplace.toFixed(1)} days from request to paper replaced`);
  return h('tr', { testid: `request-row-${r.id}` },
    h('td', null,
      h('a', { href: `#/requests/${r.id}`, testid: `request-link-${r.id}` }, r.code),
      h('div', { testid: `request-time-${r.id}` }, formatTime(r.createdAt)),
      h('div', { testid: `request-reason-${r.id}` }, r.reason)),
    h('td', { testid: `request-where-${r.id}` }, where(r)),
    h('td', { testid: `request-board-${r.id}` }, `${r.board.code} · ${r.board.name}`),
    h('td', null, progressEl(r), cards),
    h('td', null, stateEl(r), days,
      r.alsoUnder.length > 0 && h('div', { testid: `request-also-${r.id}` }, `Also open under ${r.alsoUnder.join(', ')}`),
      r.reopenedBy.length > 0 && h('div', { testid: `request-reopened-${r.id}` }, `Flagged again by ${r.reopenedBy.join(', ')}`)));
}

/** Notes for ?filed=<id>, shown only when that request is in the list. */
function notes(list, params) {
  const filed = list.find(r => String(r.id) === params.get('filed'));
  if (!filed) return [];
  return [
    banner('ok', null, `Request ${filed.code} filed: ${plural(filed.cards.length, 'card', 'cards')} stopped at ${where(filed)}.`, 'request-filed'),
    filed.alsoUnder.length > 0 && banner('info', null, `Also open under ${filed.alsoUnder.join(', ')}: cards waiting there for their paper go back to "Needs update".`, 'request-overlap-note')
  ].filter(Boolean);
}

export const page = {
  id: 'requests',
  route: '/requests',
  title: 'Board change requests',
  nav: { label: 'Requests', order: 40, perm: 'PERM-03', badgeApi: '/api/requests/open-count' },
  perm: 'PERM-03',
  async render(ctx) {
    ctx.el.append(
      h('h1', null, 'Board change requests'),
      h('a', { href: '#/requests/new', testid: 'link-file-request' }, 'File a change request'));
    let list;
    try {
      list = (await api('/api/requests')).requests;
    } catch (error) {
      ctx.el.append(errorBox(error, 'requests-error'));
      return;
    }
    const params = new URLSearchParams(location.hash.split('?')[1] ?? '');
    const table = h('table', null,
      h('thead', null, h('tr', null, HEADERS.map(t => h('th', { scope: 'col' }, t)))),
      h('tbody', null, list.map(r => row(r, ctx.role))));
    ctx.el.append(
      ...notes(list, params),
      panel('All requests', list.length
        ? scroll(table)
        : h('p', { testid: 'requests-empty' }, 'No requests yet.')));
  }
};
