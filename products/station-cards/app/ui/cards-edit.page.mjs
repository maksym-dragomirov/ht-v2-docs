import { h, mount, api, ApiError } from './dom.mjs';
import { breadcrumb } from './common.mjs';

const notFound = () => h('section', { testid: 'card-not-found' },
  h('h2', {}, 'Not found'), h('p', {}, 'There is no such card.'),
  h('a', { testid: 'not-found-halls', href: '#/halls' }, 'Halls'));

export const page = { id: 'cards-edit', route: '/cards/:code/edit', title: 'Edit card', nav: null, perm: 'PERM-02',
  async render(ctx) {
    const code = ctx.params.code;
    const path = `/api/cards/${encodeURIComponent(code)}`;
    let card;
    try { card = await api(`${path}?language=en`); }
    catch (e) {
      if (e instanceof ApiError && e.status === 404) return mount(ctx.el, notFound());
      throw e;
    }
    const loaded = await Promise.all(card.languages.map(l => l.code === 'en' ? card : api(`${path}?language=${l.code}`)));
    const { id: stationId, name: stationName, hallId, hall: hallName } = card.station;
    const fields = card.languages.map((lang, i) => {
      const { stored, steps, title } = loaded[i].text;
      const titleInput = h('input', { type: 'text', testid: `field-title-${lang.code}`, maxlength: 120, value: stored ? title : '' });
      const ta = h('textarea', { testid: `field-steps-${lang.code}`, rows: 6, value: stored ? steps.join('\n') : '' });
      const note = stored ? null : h('p', { testid: `field-note-${lang.code}` }, 'No translation stored yet: write it here.');
      return { code: lang.code, ta, titleInput, node: h('div', {},
        h('label', {}, `${lang.name} title`, titleInput), h('label', {}, lang.name, ta), note) };
    });
    const slot = h('div');
    const save = h('button', { type: 'submit', testid: 'save-card' }, `Save revision ${card.revision + 1}`);
    const onSubmit = async (event) => {
      event.preventDefault();
      mount(slot);
      save.disabled = true;
      const steps = Object.fromEntries(fields.map(f => [f.code, f.ta.value]));
      const titles = Object.fromEntries(fields.map(f => [f.code, f.titleInput.value]));
      try {
        await api(path, { method: 'PUT', body: { revision: card.revision, titles, steps } });
        ctx.navigate(`#/cards/${code}`);
      } catch (e) {
        if (!(e instanceof ApiError)) throw e;
        mount(slot, h('p', { testid: 'form-error-steps', role: 'alert' }, e.message));
      } finally { save.disabled = false; }
    };
    const form = h('form', { testid: 'edit-form', onsubmit: onSubmit }, ...fields.map(f => f.node), slot,
      h('div', {}, save, h('a', { testid: 'cancel-edit', href: `#/cards/${code}` }, 'Cancel')));
    mount(ctx.el,
      breadcrumb([['Halls', '#/halls'], [hallName, `#/halls/${hallId}`], [stationName, `#/stations/${stationId}`], ['Cards', `#/stations/${stationId}/cards`], [code]]),
      h('h1', { testid: 'edit-heading' }, `Edit ${code} · ${card.title}`),
      h('p', { testid: 'edit-hint' }, `New revision: ${card.revision + 1}. One step per line.`),
      form);
  } };
