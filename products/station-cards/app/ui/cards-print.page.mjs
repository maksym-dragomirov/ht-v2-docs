import { cardHooks } from './cards-list.page.mjs';
import { h, mount, ApiError } from './dom.mjs';

const NEEDS_UPDATE = 'Printing is not available: first update the card for the new board.';
const NO_TRANSLATION = 'Printing is not available: this language has no stored translation of the card.';

function sheet(s) {
  return h('div', { testid: 'print-sheet', style: { border: '3pt solid #000', maxWidth: '15cm', padding: '12pt', boxSizing: 'border-box' } },
    h('h1', { testid: 'print-title', style: { fontSize: '22pt' } }, s.title),
    h('div', { testid: 'print-line' }, `${s.code} · ${s.board} · ${s.station} · Revision ${s.revision}`),
    h('ol', { testid: 'print-steps', style: { fontSize: '16pt' } },
      s.steps.map((step, i) => h('li', { testid: `print-step-${i + 1}` }, step))),
    h('div', { testid: 'print-printed' }, `Printed ${s.printedAt.slice(0, 16).replace('T', ' ')}`),
    h('div', { testid: 'print-takedown', style: { fontSize: '11pt' } }, 'It hangs until a new revision arrives. Take the old card down and throw it away.'));
}

function actionsHook({ card, ctx, shared }) {
  const reason = card.status === 'needs_update' ? NEEDS_UPDATE : card.text.stored === false ? NO_TRANSLATION : null;
  const error = h('p', { testid: 'print-error', role: 'alert' });
  const blocked = reason ? h('p', { id: 'print-blocked', testid: 'print-blocked-reason', role: 'alert' }, reason) : null;
  let busy = false;
  async function print() {
    if (busy) return;
    busy = true;
    mount(error);
    try {
      const data = await ctx.api(`/api/cards/${card.code}/print`, { method: 'POST', body: { language: card.language } });
      mount(shared.sheetHost, sheet(data));
      window.print();
    } catch (failure) {
      mount(error, failure instanceof ApiError ? failure.message : 'Something went wrong');
    } finally {
      busy = false;
    }
  }
  const button = h('button', { type: 'button', testid: 'print-card', disabled: Boolean(reason), 'aria-describedby': reason ? 'print-blocked' : null, onclick: print }, 'Print card');
  return [button, blocked, error].filter(Boolean);
}

function footerHook({ shared }) {
  shared.sheetHost = h('div', { class: 'print-area', testid: 'print-area' });
  return shared.sheetHost;
}

cardHooks.push({ slot: 'actions', order: 20, build: actionsHook });
cardHooks.push({ slot: 'footer', order: 20, build: footerHook });

export const page = { id: 'cards-print', route: [], nav: null, perm: 'PERM-01', render() {} };
