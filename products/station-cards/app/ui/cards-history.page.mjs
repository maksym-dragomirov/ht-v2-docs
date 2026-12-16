import { h, mount } from './dom.mjs';
import { breadcrumb, panel, scroll } from './common.mjs';

// "2026-12-11T13:40:00Z" -> "2026-12-11 13:40" (UTC, seconds and Z dropped)
const whenOf = at => at.replace('T', ' ').slice(0, 16);

const notFound = () => h('div', { testid: 'card-not-found' },
  h('h2', null, 'Not found'),
  h('p', null, 'There is no such card.'),
  h('a', { testid: 'not-found-halls', href: '#/halls' }, 'Halls'));

function historyTable(rows, code) {
  return h('table', { testid: 'history-table' },
    h('thead', null, h('tr', null,
      h('th', null, 'When'), h('th', null, 'Revision'), h('th', null, 'Event'), h('th', null, 'Request'))),
    h('tbody', null, rows.map((row, i) => h('tr', { testid: `history-row-${i}` },
      h('td', { testid: `history-when-${i}` }, whenOf(row.at)),
      h('td', { testid: `history-revision-${i}` },
        h('a', { testid: `history-revision-link-${i}`, href: `#/cards/${code}/revisions/${row.revision}` }, String(row.revision))),
      h('td', { testid: `history-event-${i}` }, row.event),
      h('td', { testid: `history-request-${i}` }, row.request ?? '—')))));
}

export const page = {
  id: 'cards-history',
  route: '/cards/:code/history',
  title: 'Change history',
  nav: null,
  perm: 'PERM-01',
  async render(ctx) {
    let data;
    try {
      data = await ctx.api(`/api/cards/${encodeURIComponent(ctx.params.code)}/history`);
    } catch (error) {
      if (error?.status === 404) return mount(ctx.el, notFound());
      throw error; // 403 and other failures are left to the shell
    }
    const cardHash = `#/cards/${data.code}`;
    const label = `${data.code} · ${data.title}`;
    return mount(ctx.el,
      breadcrumb([['Halls', '#/halls'], data.retired ? [label] : [label, cardHash], ['Change history']]),
      h('h1', { testid: 'history-heading' }, `Change history of ${data.code}`),
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } },
        data.retired
          ? h('p', { testid: 'history-retired' }, 'This card is retired.')
          : h('a', { testid: 'link-back-to-card', href: cardHash }, 'Back to the card')),
      panel('', scroll(historyTable(data.rows, data.code))));
  },
};
