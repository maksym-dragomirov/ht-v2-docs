// File a change request: hall -> station -> board selects, a STOP tick, then POST.
import { h, api, errorBox, mount } from './dom.mjs';
import { breadcrumb } from './common.mjs';
import { navigate } from './router.mjs';

const PH = { hall: '— choose a hall —', station: '— choose a station —', board: '— choose a board —' };
const num = v => (v === '' ? null : Number(v));
const field = (text, control) => h('div', null, h('label', { for: control.id }, text), ' ', control);

export const page = {
  id: 'request-new',
  route: '/requests/new',
  nav: null,
  perm: 'PERM-03',
  title: 'File a change request',
  render(ctx) {
    let gen = 0; // bumped on each hall or station change; older option responses are dropped
    let saving = false;
    const hallSel = h('select', { id: 'request-hall', testid: 'field-hall', onchange: onHall });
    const stationSel = h('select', { id: 'request-station', testid: 'field-station', onchange: onStation });
    const boardSel = h('select', { id: 'request-board', testid: 'field-board' });
    const reason = h('input', { id: 'request-reason', type: 'text', testid: 'field-reason', placeholder: 'E.g.: new board revision rev E, different connector', 'aria-describedby': 'request-help' });
    const stop = h('input', { type: 'checkbox', testid: 'field-stop', onchange: () => { submit.hidden = !stop.checked; } });
    const submit = h('button', { type: 'submit', testid: 'file-request', hidden: true }, 'Board replaced');
    const errors = h('div');
    const fail = e => errors.replaceChildren(errorBox(e, 'form-error'));
    const fill = (sel, placeholder, items, label, disabled) => {
      sel.replaceChildren(h('option', { value: '' }, placeholder), ...items.map(i => h('option', { value: String(i.id) }, label(i))));
      sel.disabled = disabled;
    };
    async function load(mine, sel, url, key, placeholder, label) {
      try {
        const data = await api(url);
        if (mine === gen) fill(sel, placeholder, data[key], label, false);
      } catch (e) {
        if (mine === gen) fail(e);
      }
    }
    function onHall() {
      const mine = ++gen;
      errors.replaceChildren();
      const hallId = hallSel.value;
      fill(stationSel, hallId ? PH.station : 'choose a hall first', [], x => x.name, true);
      fill(boardSel, 'choose a station first', [], x => x.label, true);
      if (hallId) load(mine, stationSel, `/api/request-options/stations?hallId=${encodeURIComponent(hallId)}`, 'stations', PH.station, x => x.name);
    }
    function onStation() {
      const mine = ++gen;
      errors.replaceChildren();
      const stationId = stationSel.value;
      fill(boardSel, stationId ? PH.board : 'choose a station first', [], x => x.label, true);
      if (stationId) load(mine, boardSel, `/api/request-options/boards?stationId=${encodeURIComponent(stationId)}`, 'boards', PH.board, x => x.label);
    }
    async function save(e) {
      e.preventDefault();
      if (saving) return;
      saving = true;
      submit.disabled = true;
      errors.replaceChildren();
      try {
        const body = { hallId: num(hallSel.value), stationId: num(stationSel.value), boardId: num(boardSel.value), reason: reason.value, stopCardTicked: stop.checked };
        const { request } = await api('/api/requests', { method: 'POST', body });
        navigate(`#/requests?filed=${request.id}`);
      } catch (err) {
        fail(err);
      } finally {
        saving = false;
        submit.disabled = false;
      }
    }
    fill(hallSel, PH.hall, [], x => x.name, false);
    onHall();
    api('/api/request-options/halls').then(({ halls }) => fill(hallSel, PH.hall, halls, x => x.name, false), fail);
    const form = h('form', { testid: 'request-form', novalidate: true, onsubmit: save },
      field('Hall', hallSel),
      field('Station', stationSel),
      field('Board', boardSel),
      field('What changed', reason),
      h('p', { id: 'request-help', testid: 'request-help' }, 'Describe the board change, not a person.'),
      h('label', { class: 'stop-ck' }, stop, 'STOP card hung at every position'),
      errors,
      submit);
    mount(ctx.el,
      breadcrumb([['Board change requests', '#/requests'], ['File a change request']]),
      h('h1', null, 'File a change request'),
      form);
  }
};
