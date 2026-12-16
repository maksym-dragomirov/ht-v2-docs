import { canOpenPage } from '../shared/permissions.mjs';
import { h } from './dom.mjs';
import { canOpen, currentHash, landing, navigate, registeredPages } from './router.mjs';

export const page = {
  id: 'home',
  route: ['/', '/home'],
  nav: null,
  perm: 'public',
  title: 'Station Cards',
  render(ctx) {
    const target = landing();
    if (target !== '#/home' && canOpen(target)) return navigate(target, { replace: true });
    if (currentHash() === '#/') return navigate('#/home', { replace: true });

    ctx.el.append(h('h1', null, 'Station Cards'));
    if (ctx.role === 'anyone') {
      ctx.el.append(h('p', { testid: 'home-message' },
        'The cards and the station guide are on paper at your station. Ask the responsible for this station.'));
      return;
    }

    const openable = registeredPages()
      .filter(p => p.nav && canOpenPage(ctx.role, ctx.hall, { ...p, perm: p.nav.perm ?? p.perm }))
      .sort((a, b) => a.nav.order - b.nav.order);
    ctx.el.append(h('p', { testid: 'home-message' },
      openable.length ? 'Open one of these pages.' : 'Nothing is installed for this role yet.'));
    if (openable.length) {
      ctx.el.append(h('ul', { testid: 'home-links' }, openable.map(p => h('li', null,
        h('a', { testid: `home-link-${p.id}`, href: p.nav.href ?? '#' + [].concat(p.route)[0] }, p.nav.label)))));
    }
  }
};
