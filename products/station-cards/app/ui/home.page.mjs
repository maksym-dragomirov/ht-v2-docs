// Example UI module (and the only one the platform ships). Lands each role on its first page.
// An epic adds app/ui/<slice>.page.mjs exporting `page` (and optionally `navCount`) like this.
import { h } from './dom.mjs';
import { canOpen, landing, navigate } from './router.mjs';

export const page = {
  id: 'home',
  route: ['/', '/home'],
  nav: null,
  perm: 'public',
  title: 'Station Cards',
  render(ctx) {
    const target = landing();
    if (target !== '#/home' && canOpen(target)) return navigate(target, { replace: true });
    ctx.el.append(
      h('h1', null, 'Station Cards'),
      h('p', { testid: 'home-message' }, ctx.role === 'anyone'
        ? 'The cards and the station guide are on paper at your station. Ask the responsible for this station.'
        : 'Nothing is installed for this role yet.')
    );
  }
};
