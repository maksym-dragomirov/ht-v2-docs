import { expect, test } from '@playwright/test';
import { gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-8025] a forbidden action shows an inline error and stays on the page', async ({ page }) => {
  await page.route('**/api/ui-modules', route => route.fulfill({ json: { modules: ['/ui/action-probe.page.mjs'] } }));
  await page.route('**/ui/action-probe.page.mjs', route => route.fulfill({ contentType: 'text/javascript', body: `
    import { api, errorBox, h, mount } from './dom.mjs';
    export const page = {
      id: 'action-probe', route: '/action-probe', perm: 'public',
      render({ el }) {
        const result = h('div');
        el.append(h('button', { testid: 'do-action', onclick: async () => {
          try {
            await api('/api/test/probe/PERM-04');
            mount(result, h('p', { testid: 'action-ok' }, 'ok'));
          } catch (e) {
            mount(result, errorBox(e, 'action-error'));
          }
        } }, 'Do action'), result);
      }
    };
  ` }));
  await gotoAs(page, 'board-changer', '#/action-probe');
  await page.getByTestId('do-action').click();
  const error = page.getByTestId('action-error');
  await expect(error).toHaveAttribute('role', 'alert');
  await expect(error).toHaveText('You cannot do this as the current role.');
  await expect(page).toHaveURL(/#\/action-probe$/);
  await gotoAs(page, 'santa', '#/action-probe');
  await page.getByTestId('do-action').click();
  await expect(page.getByTestId('action-ok')).toHaveText('ok');
});
