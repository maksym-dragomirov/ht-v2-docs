import { h, api, ApiError, errorBox } from './dom.mjs';
import { breadcrumb, banner } from './common.mjs';

const pageStyle = { breakAfter: 'page' };

function contentsNode(c, topics) {
  return h('div', { class: 'print-page', style: pageStyle, testid: 'print-contents' },
    h('h1', { testid: 'contents-title' }, c.title),
    h('p', { testid: 'contents-intro' }, c.intro),
    c.topics.map(t => h('section', null,
      h('h2', { testid: `contents-topic-${topics.indexOf(t.topic)}` }, t.topic, Object.values(t.translations).map(x => ` / ${x}`)),
      h('ol', null, t.items.map(it => h('li', { testid: `contents-item-${it.id}` }, it.question,
        Object.values(it.translations).map(x => h('small', null, x))))))),
    h('p', { testid: 'contents-footer' }, c.footer));
}

function sheetNode(s) {
  return h('div', { class: 'print-page', style: pageStyle, testid: `print-sheet-${s.id}` },
    h('p', { testid: `sheet-heading-${s.id}` }, s.heading),
    h('h1', { testid: `sheet-question-${s.id}` }, s.question),
    s.blocks.map(b => b.code === 'en'
      ? h('div', { testid: `sheet-block-${s.id}-en` }, b.answer)
      : h('div', { testid: `sheet-block-${s.id}-${b.code}` }, h('b', null, b.question), h('br'), b.answer,
          h('small', { testid: `sheet-label-${s.id}-${b.code}` }, b.caption))),
    h('p', { testid: `sheet-footer-${s.id}` }, s.footer));
}

export const page = {
  id: 'guide-print',
  route: '/stations/:stationId/guide/print',
  title: 'Print the binder',
  nav: null,
  perm: 'PERM-01',
  async render({ params, query, el }) {
    const id = params.stationId;
    const base = `/api/stations/${id}/guide/print`;
    const paint = (...nodes) => el.replaceChildren(...nodes.flat(Infinity).filter(Boolean));
    try {
      const { station, topics } = await api(`/api/stations/${id}/guide/meta`);
      const head = [
        breadcrumb([['Halls', '#/halls'], [station.hall, `#/halls/${station.hallId}`], [station.name, `#/stations/${id}/guide`], ['Print']]),
        h('h1', { testid: 'print-title' }, `Print: ${station.name}`),
        h('a', { href: `#/stations/${id}/guide`, testid: 'back-to-guide' }, 'Back to the station guide'),
      ];
      const draw = (data, notes = []) => {
        const sheet = data.mode === 'sheet';
        const printNow = async () => {
          try {
            const posted = await api(base, { method: 'POST', body: sheet ? { question: data.sheets[0].id } : {} });
            draw(posted, [banner('ok', 'Printed', posted.mode === 'sheet'
              ? `The sheet and the new contents page are printed. Put them in the station's binder in place of the old ones.`
              : 'The whole binder is printed: the contents and every sheet. Replace the old binder.', 'banner-printed')]);
            window.print();
          } catch (error) {
            draw(data, [errorBox(error, 'form-error-print')]);
          }
        };
        paint(head, notes, h('button', { testid: 'print-now', type: 'button', onclick: printNow },
          sheet ? 'Print the sheet and contents' : 'Print the whole binder'),
        h('div', { class: 'print-area', testid: 'print-area' }, contentsNode(data.contents, topics), data.sheets.map(sheetNode)));
      };
      try {
        draw(await api(query.question ? `${base}?question=${encodeURIComponent(query.question)}` : base));
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 409)) throw error;
        paint(head, h('div', { testid: 'print-empty', role: 'status' }, error.message),
          h('button', { testid: 'print-now', type: 'button', disabled: true }, 'Print'));
      }
    } catch (error) {
      paint(errorBox(error));
    }
  },
};
