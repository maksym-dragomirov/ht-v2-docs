import { h, mount, ApiError } from './dom.mjs';
import { breadcrumb } from './common.mjs';
import { cardHooks } from './cards-list.page.mjs';

cardHooks.push({
  slot: 'list-actions',
  order: 10,
  build: ({ list }) => h('a', { testid: 'new-card', href: `#/stations/${list.station.id}/cards/new` }, 'New card'),
});

cardHooks.push({
  slot: 'actions',
  order: 30,
  build: ({ card, ctx }) => {
    if (!card) return null;
    const errorSlot = h('div', null);
    const confirmButton = h('button', { type: 'button', testid: 'retire-card-confirm', onclick: retire }, 'Retire');
    const cancelButton = h('button', { type: 'button', testid: 'retire-card-cancel', onclick: () => { box.hidden = true; } }, 'Cancel');
    const box = h('div', { testid: 'retire-confirm', hidden: true },
      h('p', null, 'Retire this card? It leaves every list and bell. Its history is kept.'),
      errorSlot, confirmButton, cancelButton);
    async function retire() {
      mount(errorSlot);
      confirmButton.disabled = true;
      cancelButton.disabled = true;
      try {
        await ctx.api(`/api/cards/${encodeURIComponent(card.code)}/retire`, { method: 'POST', body: {} });
        if (box.isConnected) ctx.navigate(`#/stations/${card.station.id}/cards`);
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        mount(errorSlot, h('p', { testid: 'retire-error', role: 'alert' }, error.message));
      } finally {
        confirmButton.disabled = false;
        cancelButton.disabled = false;
      }
    }
    const reveal = h('button', { type: 'button', testid: 'retire-card', onclick: () => { box.hidden = false; } }, 'Retire card');
    return [reveal, box];
  },
});

export const page = { id: 'cards-lifecycle', route: '/stations/:stationId/cards/new', title: 'New card', nav: null, perm: 'PERM-02', render };

function notFound() {
  return h('div', { testid: 'card-not-found' }, h('h2', null, 'Not found'), h('p', null, 'There is no such station.'), h('a', { testid: 'not-found-halls', href: '#/halls' }, 'Halls'));
}

async function render(ctx) {
  const { stationId } = ctx.params;
  let data;
  try {
    data = await ctx.api(`/api/stations/${encodeURIComponent(stationId)}/cards`);
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
    return mount(ctx.el, notFound());
  }
  const { station, languages, boardOptions } = data;
  const board = h('select', { testid: 'field-board' }, h('option', { value: '' }, 'Choose a board'),
    boardOptions.map(b => h('option', { value: String(b.id) }, `${b.code} · ${b.name}`)));
  const refs = {};
  const fields = languages.map(l => {
    const title = h('input', { type: 'text', testid: `field-title-${l.code}`, required: l.code === 'en' });
    const steps = h('textarea', { testid: `field-steps-${l.code}`, rows: 4 });
    refs[l.code] = { title, steps };
    return [h('label', null, `Title (${l.name})`, title), h('label', null, `Steps in ${l.name}, one per line`, steps)];
  });
  const errorSlot = h('div', null);
  const save = h('button', { type: 'submit', testid: 'save-new-card' }, 'Create card');
  const form = h('form', {
    testid: 'new-card-form',
    novalidate: true,
    style: { display: 'flex', flexDirection: 'column', flexWrap: 'wrap', gap: '12px' },
    onsubmit: async event => {
      event.preventDefault();
      if (save.disabled) return;
      mount(errorSlot);
      const titles = {};
      const steps = {};
      for (const [code, r] of Object.entries(refs)) {
        if (r.title.value !== '') titles[code] = r.title.value;
        steps[code] = r.steps.value;
      }
      const body = { stationId: station.id, boardId: board.value === '' ? null : Number(board.value), titles, steps };
      save.disabled = true;
      try {
        const created = await ctx.api('/api/cards', { method: 'POST', body });
        if (form.isConnected) ctx.navigate(`#/cards/${created.code}`);
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        mount(errorSlot, h('p', { testid: 'form-error-card', role: 'alert' }, error.message));
      } finally {
        save.disabled = false;
      }
    },
  }, h('label', null, 'Board', board), fields, errorSlot, save,
  h('a', { testid: 'cancel-new-card', href: `#/stations/${station.id}/cards` }, 'Cancel'));
  mount(ctx.el,
    breadcrumb([['Halls', '#/halls'], [station.hall, `#/halls/${station.hallId}`], [station.name, `#/stations/${station.id}`], ['Cards', `#/stations/${station.id}/cards`], ['New card']]),
    h('h1', { testid: 'new-card-heading' }, `New card at ${station.name}`),
    form);
}
