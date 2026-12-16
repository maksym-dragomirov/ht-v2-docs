import { h, mount, errorBox } from './dom.mjs';
import { panel, scroll, statusChip } from './common.mjs';
import { noticePanel } from './queues-notice-panel.mjs';

const COLUMNS = ['Card', 'Board', 'Where', 'Responsible', 'Revision'];
const UPDATE_TITLE = '1. Update the digital card: a STOP card hangs (';
const REPLACE_TITLE = '2. Print the paper card and hang it in place of the STOP card (';
let latest = 0;

const heading = () => h('h1', { testid: 'queue-title' }, 'Cards waiting for action');

function row(r, status) {
  return h('tr', { testid: `queue-row-${r.code}` },
    h('td', null, h('a', { href: `#/cards/${r.code}`, testid: `queue-card-${r.code}` }, `${r.code} · ${r.title}`), ' ', statusChip(status)),
    h('td', { testid: `queue-board-${r.code}` }, r.board),
    h('td', { testid: `queue-where-${r.code}` }, `${r.hall} › ${r.station}`),
    h('td', { testid: `queue-responsible-${r.code}` }, r.responsible ?? h('span', { class: 'vacant' }, 'not assigned')),
    h('td', { testid: `queue-revision-${r.code}` }, String(r.revision)));
}

function section(name, title, list, emptyText, status) {
  const body = list.rows.length
    ? scroll(h('table', { testid: `queue-${name}-table` },
      h('thead', null, h('tr', null, COLUMNS.map(c => h('th', { scope: 'col' }, c)))),
      h('tbody', null, list.rows.map(item => row(item, status)))))
    : h('p', { class: 'muted', testid: `queue-${name}-empty` }, emptyText);
  const queuePanel = panel([title, h('span', { testid: `queue-${name}-count` }, String(list.count)), ')'], body);
  queuePanel.dataset.testid = `queue-${name}`;
  return queuePanel;
}

export const page = {
  id: 'cards-queue',
  route: '/cards-queue',
  title: 'Cards waiting for action',
  nav: { label: 'Cards', order: 20, perm: 'PERM-01' },
  perm: 'PERM-01',
  async render(ctx) {
    const token = ++latest;
    mount(ctx.el, heading(), h('p', { testid: 'queue-loading' }, 'Loading...'));
    let data;
    let notice;
    try {
      [data, notice] = await Promise.all([
        ctx.api('/api/queues/cards'),
        noticePanel(ctx.api)
      ]);
    } catch (error) {
      if (token === latest) mount(ctx.el, heading(), errorBox(error, 'queue-error'));
      return;
    }
    if (token !== latest) return;
    mount(ctx.el, heading(), notice,
      section('update', UPDATE_TITLE, data.update, 'Every digital card matches its board.', 'needs_update'),
      section('replace', REPLACE_TITLE, data.replace, 'No paper card is waiting to be replaced.', 'needs_replacement'));
  }
};

export const navCount = async api => {
  const { count } = await api('/api/queues/cards-count');
  return count > 0 ? count : null;
};
