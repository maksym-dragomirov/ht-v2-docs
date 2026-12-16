import { h, api, errorBox } from './dom.mjs';
import { breadcrumb } from './common.mjs';
import { newQuestionPanel } from './guide-ask-parts.mjs';

export const page = {
  id: 'guide-new',
  route: '/stations/:stationId/guide/new',
  title: 'New question',
  nav: null,
  perm: 'PERM-01',
  async render(ctx) {
    const back = h('a', { href: `#/stations/${ctx.params.stationId}/guide`, testid: 'back-to-guide' }, 'Back to the station guide');
    let meta;
    try {
      meta = await api(`/api/stations/${ctx.params.stationId}/guide/meta`);
    } catch (error) {
      ctx.el.append(errorBox(error, 'guide-new-error'), back);
      return;
    }
    const { station } = meta;
    const panel = newQuestionPanel({ meta, text: ctx.query.text ?? '' });
    ctx.el.append(
      breadcrumb([['Halls', '#/halls'], [station.hall, `#/halls/${station.hallId}`], [station.name, `#/stations/${station.id}`], ['New question']]),
      h('h1', { testid: 'guide-new-title' }, 'New question'),
      panel.el,
      back,
    );
  },
};
