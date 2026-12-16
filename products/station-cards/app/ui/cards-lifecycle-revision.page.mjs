import { h, mount, ApiError } from './dom.mjs';
import { breadcrumb } from './common.mjs';

export const page = { id: 'cards-revision', route: '/cards/:code/revisions/:rev', title: 'Past revision', nav: null, perm: 'PERM-01', render };

function savedText(iso) {
  return iso.replace('T', ' ').replace(/:\d{2}Z$/, '');
}

function notFound() {
  return h('div', { testid: 'card-not-found' }, h('h2', null, 'Not found'), h('p', null, 'There is no such revision.'), h('a', { testid: 'not-found-halls', href: '#/halls' }, 'Halls'));
}

async function render(ctx) {
  const { code, rev } = ctx.params;
  let data;
  try {
    data = await ctx.api(`/api/cards/${encodeURIComponent(code)}/revisions/${encodeURIComponent(rev)}`);
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
    return mount(ctx.el, notFound());
  }
  const cardCrumb = data.retired ? [`${data.code} · ${data.title}`] : [`${data.code} · ${data.title}`, `#/cards/${data.code}`];
  const note = data.isCurrent
    ? h('p', { testid: 'revision-current-note' }, 'This is the current revision.')
    : h('p', { testid: 'revision-old-note' }, `An older revision. The current one is revision ${data.currentRevision}.`);
  const sections = data.languages.map(l => h('section', { testid: `revision-language-${l.code}`, style: { overflowWrap: 'anywhere' } },
    h('h2', null, l.name),
    h('p', { testid: `revision-title-${l.code}` }, l.title),
    h('ol', { testid: `revision-steps-${l.code}` }, l.steps.map(step => h('li', null, step)))));
  const links = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '12px' } },
    h('a', { testid: 'link-revision-history', href: `#/cards/${data.code}/history` }, 'Change history'),
    data.retired ? null : h('a', { testid: 'link-back-to-card', href: `#/cards/${data.code}` }, 'Back to the card'));
  mount(ctx.el,
    breadcrumb([['Halls', '#/halls'], cardCrumb, [`Revision ${data.revision}`]]),
    h('h1', { testid: 'revision-heading' }, `Revision ${data.revision} of ${data.code}`),
    h('p', { testid: 'revision-saved' }, `Saved ${savedText(data.savedAt)}`),
    note, sections, links);
}
