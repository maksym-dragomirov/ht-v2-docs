// Request detail: the cards a request stopped, their history, and the requests that share them.
import { h, mount, errorBox } from './dom.mjs';
import { breadcrumb, panel, scroll, statusChip } from './common.mjs';
import { formatTime, plural, cardCodeEl, progressEl, stateEl } from './requests-list-parts.mjs';
import { eventLabel } from './requests-detail-history.mjs';

export const page = {
  id: 'request-detail',
  route: '/requests/:id',
  nav: null,
  perm: 'PERM-03',
  title: 'Request',
  async render({ params, el, api, role }) {
    mount(el, h('p', { role: 'status' }, 'Loading…'));
    let data;
    try {
      data = await api(`/api/requests/${encodeURIComponent(params.id)}/cards`);
    } catch (error) {
      if (error.status !== 404) throw error;
      mount(el, errorBox(error, 'page-error'));
      return;
    }
    mount(el, detailView(role, data));
  }
};

function detailView(role, { request: r, cards }) {
  const needsPaper = cards.some(c => c.status === 'needs_replacement');
  const table = h('table', { testid: 'detail-cards' },
    h('thead', null, h('tr', null, h('th', null, 'Card'), h('th', null, 'Title'), h('th', null, 'Status'), h('th', null, 'History'))),
    h('tbody', null, cards.map(card => h('tr', { testid: `detail-card-${card.code}` },
      h('td', null, cardCodeEl(card.code, role)),
      h('td', null, card.title),
      h('td', null, statusChip(card.status)),
      h('td', null, h('ul', { testid: `detail-history-${card.code}` }, card.history.map(row =>
        h('li', null, `${formatTime(row.at)} · Revision ${row.revision} · ${eventLabel(row.status)}`))))))));
  return [
    breadcrumb([['Board change requests', '#/requests'], [r.code]]),
    h('h1', { testid: 'request-title' }, `Request ${r.code}`),
    panel(null,
      h('p', { testid: 'request-where' }, `${r.hall.name} › ${r.station.name}`),
      h('p', { testid: 'request-board' }, `${r.board.code} · ${r.board.name}`),
      h('p', { testid: 'request-reason' }, r.reason),
      h('p', { testid: 'request-time' }, formatTime(r.createdAt)),
      stateEl(r),
      r.state === 'closed'
        ? h('p', { testid: 'request-days' }, `${plural(r.daysToReplace, 'day', 'days')} from request to paper replaced`)
        : null,
      progressEl(r),
      r.alsoUnder.length
        ? h('p', { testid: 'detail-also-under' }, `Also open under ${r.alsoUnder.join(', ')}. A card that waited for its paper there goes back to "Needs update", so progress here can go back too.`)
        : null,
      r.reopenedBy.length
        ? h('p', { testid: 'detail-reopened-by' }, `Flagged again by ${r.reopenedBy.join(', ')}: the same cards are waiting again.`)
        : null,
      r.state === 'open'
        ? h('p', { testid: 'detail-no-withdraw' }, 'A request cannot be withdrawn. If it was filed by mistake, update the cards and confirm them.')
        : null,
      needsPaper && role !== 'board-changer'
        ? h('a', { href: `#/requests/${r.id}/confirm`, testid: 'link-confirm-paper' }, 'Confirm the new paper')
        : null
    ),
    panel('Cards', scroll(table))
  ];
}
