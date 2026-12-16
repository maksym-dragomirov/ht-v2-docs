import { statusChip, banner, breadcrumb } from './common.mjs';

export const cardHooks = [];
let seq = 0;
const BELL = { needs_update: 'Needs update', needs_replacement: 'Replace the paper card' };
const cardPath = (code, language) => `/api/cards/${encodeURIComponent(code)}${language ? `?language=${encodeURIComponent(language)}` : ''}`;
const notFound = h => h('div', { testid: 'card-not-found' }, h('h2', {}, 'Not found'), h('p', {}, 'There is no such card.'), h('a', { testid: 'not-found-halls', href: '#/halls' }, 'Halls'));
const errorBox = ctx => ctx.h('div', {}, banner('err', 'Cards cannot be loaded', 'Check the connection and try again.', 'cards-error'), ctx.h('button', { type: 'button', testid: 'cards-retry', onclick: () => ctx.refresh() }, 'Try again'));
const runSlot = async (ctx, shared, list, slot, card) => {
  const out = [];
  for (const hook of cardHooks.filter(x => x.slot === slot).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) out.push(await hook.build({ slot, list, card, ctx, shared }));
  return out;
};

export const page = { id: 'cards-list', route: ['/stations/:stationId/cards', '/cards/:code'], title: 'Cards', nav: null, perm: 'PERM-01', notFoundId: 'card-not-found', render };

async function render(ctx) {
  const { h, api, params, query, el } = ctx;
  const mine = ++seq;
  const byCode = params.code !== undefined;
  let detail = null, list;
  try {
    if (byCode) detail = await api(cardPath(params.code, query.language));
    list = await api(`/api/stations/${byCode ? detail.station.id : params.stationId}/cards`);
    const code = query.card ?? list.boards.flatMap(b => b.cards)[0]?.code;
    if (!byCode && code !== undefined) {
      if (list.boards.some(b => b.cards.some(c => c.code === code))) detail = await api(cardPath(code, query.language));
    }
  } catch (e) {
    if (e.status === 403 || e.status === 404) throw e;
    if (mine === seq) el.replaceChildren(errorBox(ctx));
    return;
  }
  if (mine !== seq) return;

  const { station } = list;
  const all = list.boards.flatMap(b => b.cards);
  const shared = {};
  const slot = (s, card = detail) => runSlot(ctx, shared, list, s, card);
  const listActions = await slot('list-actions', all.length ? detail : null);
  const cs = detail ? { notice: await slot('notice'), beside: await slot('beside'), actions: await slot('actions'), footer: await slot('footer') } : {};
  if (mine !== seq) return;

  let pane;
  if (!all.length) pane = h('p', { testid: 'empty-cards' }, 'This station has no cards yet.');
  else if (!detail) pane = h('section', { testid: 'card-pane', style: { flex: '3 1 20rem' } }, notFound(h));
  else {
    const d = detail, t = d.text;
    pane = h('section', { testid: 'card-pane', style: { flex: '3 1 20rem', minWidth: 0 } },
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' } }, h('h2', { testid: 'card-title' }, t.title), statusChip(d.status)),
      h('div', { testid: 'card-meta' }, `${d.code} · ${d.board.code} ${d.board.name} · Revision ${d.revision}`),
      cs.notice,
      h('div', { role: 'tablist', testid: 'language-tabs' }, d.languages.map(l => h('a', { role: 'tab', testid: `language-tab-${l.code}`, href: `#/cards/${d.code}?language=${l.code}`, 'aria-selected': String(l.code === d.language) }, l.name))),
      t.machineTranslation ? h('div', { testid: 'machine-translation-label' }, t.label) : null,
      h('div', { testid: 'card-body', style: { display: 'flex', flexWrap: 'wrap', gap: '1rem' } },
        h('section', { testid: 'steps-panel', style: { flex: '1 1 16rem' } }, h('h3', {}, 'Instruction'), h('ol', { testid: 'card-steps' }, t.steps.map((s, i) => h('li', { testid: `card-step-${i + 1}` }, s)))),
        cs.beside),
      h('div', { testid: 'card-actions', style: { display: 'flex', flexWrap: 'wrap', gap: '0.5rem' } }, h('a', { testid: 'link-card-history', href: `#/cards/${d.code}/history` }, 'Change history'), h('a', { testid: 'link-leave-note', href: `#/cards/${d.code}/note` }, 'Leave a note'), cs.actions),
      cs.footer);
  }

  const side = h('nav', { testid: 'card-list', 'aria-label': 'Boards and cards', style: { flex: '1 1 14rem' } },
    h('h2', {}, 'Boards and cards'), listActions,
    list.boards.map(b => h('div', { testid: `board-group-${b.code}` }, h('h3', {}, `${b.code} · ${b.name}`),
      b.cards.map(c => h('a', { testid: `card-row-${c.code}`, href: `#/cards/${c.code}`, 'aria-current': c.code === detail?.code ? 'true' : null },
        `${c.code} · ${c.title}`, c.status === 'current' ? null : h('span', { testid: `card-bell-${c.code}`, class: 'bell bell-red', role: 'img', 'aria-label': BELL[c.status] }, ' \ud83d\udd14'))))));
  el.replaceChildren(h('div', {},
    breadcrumb([['Halls', '#/halls'], [station.hall, `#/halls/${station.hallId}`], [station.name, `#/stations/${station.id}`], ['Cards']]),
    h('h1', { testid: 'cards-heading' }, `${station.name} · Cards`),
    h('div', { testid: 'cards-count' }, String(list.count)),
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-start' } }, side, pane)));
}
