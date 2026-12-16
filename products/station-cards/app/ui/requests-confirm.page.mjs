// Request-centred confirm view. The server decides every rule; this page shows its outcome only.
import { h, api, errorBox, mount } from './dom.mjs';
import { banner, breadcrumb, panel, scroll, statusChip } from './common.mjs';
import { cardCodeEl, formatTime, progressEl, stateEl } from './requests-list-parts.mjs';

export const page = {
  id: 'request-confirm',
  route: '/requests/:id/confirm',
  section: 'cards',
  title: 'Confirm the new paper',
  nav: null,
  perm: 'PERM-02',
  render: ctx => load(ctx)
};

async function load(ctx, notice = null) {
  const id = encodeURIComponent(ctx.params.id);
  let data;
  try {
    data = await api(`/api/requests/${id}/paper`);
  } catch (error) {
    if (error.status === 403) throw error; // the shell answers denied pages
    if (ctx.el.isConnected) mount(ctx.el, errorBox(error, 'confirm-load-error'));
    return;
  }
  if (!ctx.el.isConnected) return; // a late response must not paint over another page
  const { request, cards } = data;
  const notices = [];
  if (notice) notices.push(banner('ok', null, `${notice.code} confirmed: paper in place.`, 'confirm-ok'));
  if (notice?.closedRequests.includes(request.code)) {
    notices.push(banner('ok', null, `${request.code} closed: all its cards are back in use.`, 'confirm-closed'));
  }
  mount(ctx.el,
    breadcrumb([['Board change requests', '#/requests'], [request.code]]),
    h('h1', { testid: 'confirm-title' }, `Confirm the new paper for ${request.code}`),
    notices,
    panel(null,
      h('p', { testid: 'request-where' }, `${request.hall.name} > ${request.station.name}, filed ${formatTime(request.createdAt)}`),
      h('p', { testid: 'request-board' }, `${request.board.code} ${request.board.name}`),
      h('p', { testid: 'request-reason' }, request.reason),
      progressEl(request), stateEl(request),
      scroll(h('table', { testid: 'confirm-cards' },
        h('thead', null, h('tr', null, ['Card', 'Title', 'Status', 'Action'].map(t => h('th', { scope: 'col' }, t)))),
        h('tbody', null, cards.map(card => row(card, ctx.role, c => load(ctx, c))))))));
}

function row(card, role, onConfirmed) {
  return h('tr', { testid: `confirm-row-${card.code}` },
    h('td', null, cardCodeEl(card.code, role)),
    h('td', null, card.title),
    h('td', null, statusChip(card.status)),
    h('td', null, action(card, onConfirmed)));
}

function action({ code, status }, onConfirmed) {
  if (status === 'current') return h('span', { testid: `confirm-done-${code}` }, 'Paper in place.');
  if (status === 'needs_update') return h('span', { testid: `confirm-wait-${code}` }, 'Update the digital card first: a STOP card still hangs.');
  if (status !== 'needs_replacement') return null;
  const id = `tick-${code}`;
  const box = h('input', { type: 'checkbox', id, testid: `confirm-tick-${code}` });
  const button = h('button', { type: 'submit', testid: `confirm-replacement-${code}` }, 'Confirm replacement');
  const slot = h('span', null);
  const form = h('form', {
    onsubmit: async event => {
      event.preventDefault();
      button.disabled = true; // one submission at a time
      slot.replaceChildren();
      try {
        const body = await api(`/api/cards/${encodeURIComponent(code)}/confirm`, { method: 'POST', body: { stopCardDown: box.checked } });
        await onConfirmed(body);
      } catch (error) {
        slot.replaceChildren(errorBox(error, `confirm-error-${code}`));
        button.disabled = false; // input is kept so the user can retry
      }
    }
  }, h('label', { for: id }, 'STOP card taken down at every position, the new card hangs'), box, button);
  return h('div', null, form, slot);
}
