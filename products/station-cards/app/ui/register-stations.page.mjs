import { h, api, mount, errorBox } from './dom.mjs';
import { bell, breadcrumb, banner, panel } from './common.mjs';

const VACANT = { color: '#8a5a00', fontWeight: '700' };
const WORKERS_NOTE = 'Workers are only counted here: no names, and the languages are set for the station, not for each worker.';
const plural = (n, one, many) => (n === 1 ? one : many);

async function save(ctx, form, status, boxes, event) {
  event.preventDefault();
  const button = form.querySelector('[data-testid="save-languages"]');
  button.disabled = true;
  mount(status);
  const languages = boxes.filter(b => b.input.checked).map(b => b.code);
  try {
    await api(`/api/stations/${ctx.params.stationId}/languages`, { method: 'PUT', body: { languages } });
  } catch (e) {
    if (ctx.el.isConnected) {
      mount(status, errorBox(e));
      button.disabled = false;
    }
    return;
  }
  if (ctx.el.isConnected) await load(ctx, 'Languages saved.');
}

function languageForm(ctx, station, options, status) {
  const current = new Set(station.languages.map(l => l.code));
  const boxes = options.map(o => {
    const input = h('input', { type: 'checkbox', testid: `field-language-${o.code}`, checked: current.has(o.code) });
    return { code: o.code, input, label: h('label', null, input, o.name) };
  });
  const form = h('form', { testid: 'languages-form', onsubmit: e => save(ctx, form, status, boxes, e) },
    h('label', null, h('input', { type: 'checkbox', testid: 'field-language-en', checked: true, disabled: true }), 'English (always)'),
    boxes.map(b => b.label),
    h('button', { type: 'submit', testid: 'save-languages' }, 'Save languages'));
  return form;
}

function view(ctx, data, notice) {
  const { station, languageOptions } = data;
  const manage = ctx.role === 'santa' || ctx.role === 'halls-admin';
  const status = h('div', null);
  const responsible = station.responsible
    ? h('div', { testid: 'station-responsible' }, `Responsible: ${station.responsible}`)
    : h('div', { testid: 'station-responsible', class: 'vacant', style: VACANT }, 'No responsible assigned');
  return h('div', null,
    breadcrumb([['Halls', '#/halls'], [station.hall, `#/halls/${station.hallId}`], [station.name]]),
    h('h1', null, station.name),
    h('div', null, bell(station.redBell, 'red'), bell(station.yellowBell, 'yellow')),
    responsible,
    h('p', null, h('span', null, 'Workers: ', h('span', { testid: 'workers-count' }, String(station.workers)))),
    h('p', { testid: 'workers-note' }, WORKERS_NOTE),
    h('a', { href: `#/stations/${station.id}/cards`, testid: 'link-station-cards' }, 'Cards: ', h('span', { testid: 'cards-count' }, String(station.cards))),
    station.openNotes > 0
      ? h('a', { href: `#/stations/${station.id}/notes`, testid: 'link-station-notes' }, 'Near-miss notes: ', h('span', { testid: 'open-notes-count' }, String(station.openNotes)))
      : null,
    h('a', { href: `#/stations/${station.id}/guide`, testid: 'link-station-guide' },
      'Station guide: ', h('span', { testid: 'guide-sheets-count' }, String(station.guideSheets)),
      ` ${plural(station.guideSheets, 'sheet', 'sheets')}`,
      station.yellowBell > 0
        ? [' · ', h('span', { testid: 'open-questions-count' }, String(station.yellowBell)), ` ${plural(station.yellowBell, 'open question', 'open questions')}`]
        : null),
    panel('Reading languages',
      notice ? banner('ok', null, notice) : null,
      h('p', null, 'Cards and the station guide come in these languages. English, the working language, is always included.'),
      h('p', { testid: 'station-languages' }, station.languages.map(l => l.name).join(', ')),
      manage ? languageForm(ctx, station, languageOptions, status) : null,
      status));
}

async function load(ctx, notice) {
  mount(ctx.el, h('p', { testid: 'loading' }, 'Loading station\u2026'));
  const data = await api(`/api/stations/${ctx.params.stationId}`);
  if (!ctx.el.isConnected) return;
  mount(ctx.el, view(ctx, data, notice));
}

export const page = {
  id: 'station',
  route: '/stations/:stationId',
  title: 'Station',
  nav: null,
  perm: 'PERM-01',
  render(ctx) {
    return load(ctx);
  }
};
