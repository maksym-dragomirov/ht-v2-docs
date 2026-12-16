import { expect, test } from '@playwright/test';
import { gotoAs, resetDb } from './helpers.mjs';

const pages = [
  ['halls', '/halls', 'PERM-01', 10], ['hall', '/halls/:hallId', 'PERM-01'],
  ['stations', '/stations/:stationId', 'PERM-01'], ['workers', '/workers', 'PERM-01'],
  ['admin', '/admin', 'PERM-02'], ['cards', '/cards/:code', 'PERM-01'],
  ['cards-queue', '/cards-queue', 'PERM-01', 20], ['requests', '/requests', 'PERM-03', 30],
  ['report', '/report', 'PERM-04', 40]
];

async function install(page, selected = pages) {
  const modules = ['/ui/home.page.mjs'];
  for (const [id, route, perm, order] of selected) {
    const url = `/ui/virtual-${id}.page.mjs`;
    modules.push(url);
    const nav = order ? { label: { halls: 'Halls', requests: 'Requests', report: 'Report' }[id] ?? 'Cards', order } : null;
    await page.route('**' + url, intercepted => intercepted.fulfill({ contentType: 'text/javascript', body: `
      import { h } from './dom.mjs';
      import { breadcrumb } from './common.mjs';
      import { canOpen } from './router.mjs';
      export const page = {
        ...${JSON.stringify({ id, route, perm, nav })},
        render({ el }) {
          el.append(h('h1', null, ${JSON.stringify(id)}), breadcrumb([['Halls', '#/halls'], ['Requests', '#/requests'], ['Here']]));
          if (${id === 'requests'}) {
            const href = '#/cards/K-014';
            el.append(canOpen(href) ? h('a', { href, testid: 'card-code-K-014' }, 'K-014') : h('span', { testid: 'card-code-K-014' }, 'K-014'));
          }
        }
      };
    ` }));
  }
  await page.route('**/api/ui-modules', route => route.fulfill({ json: { modules } }));
}

test.beforeEach(({ request }) => resetDb(request));

test('[AC-8013] every role opens only its pages and nav targets', async ({ page }) => {
  test.setTimeout(60_000);
  await install(page);
  const office = ['halls', 'hall', 'stations', 'workers', 'cards', 'cards-queue'];
  const matrix = [
    ['santa', null, '#/halls', pages.map(([id]) => id)], ['board-changer', null, '#/requests', ['requests']],
    ['halls-admin', null, '#/halls', [...office, 'admin']], ['hall-responsible', 1, '#/halls/1', office],
    ['station-responsible', 1, '#/halls/1', office], ['anyone', null, '#/home', []]
  ];
  for (const [role, hall, landing, allowed] of matrix) {
    for (const [id, route] of pages) {
      await gotoAs(page, role, '#' + route.replace(/:\w+/g, '1'), { hall });
      if (allowed.includes(id)) await expect(page.getByTestId(`page-${id}`)).toBeVisible();
      else {
        await expect(page).toHaveURL(new URL(landing, page.url()).href);
        await expect(page.getByTestId(`page-${id}`)).toHaveCount(0);
      }
    }
    const nav = pages.filter(([id, , , order]) => order && allowed.includes(id));
    await expect(page.locator('nav [data-testid^="nav-"]')).toHaveCount(nav.length);
    for (const [id] of nav) await expect(page.getByTestId(`nav-${id}`)).toBeVisible();
  }
  await gotoAs(page, 'hall-responsible', '#/halls/2', { hall: 1 });
  await expect(page).toHaveURL(/#\/halls\/1$/);
  await gotoAs(page, 'board-changer', '#/requests');
  await expect(page.getByTestId('card-code-K-014')).toHaveText('K-014');
  await expect(page.getByRole('link', { name: 'K-014' })).toHaveCount(0);
  await gotoAs(page, 'santa', '#/requests');
  await expect(page.getByTestId('card-code-K-014')).toHaveAttribute('href', '#/cards/K-014');
});

test('[AC-8031] redirects, breadcrumbs, and unknown destinations', async ({ page }) => {
  await install(page);
  await gotoAs(page, 'halls-admin', '#/report');
  await expect(page).toHaveURL(/#\/halls$/);
  for (const hash of ['#/report', '#/halls']) {
    await gotoAs(page, 'anyone', hash);
    await expect(page).toHaveURL(/#\/home$/);
    await expect(page.getByTestId('home-message')).toHaveText('The cards and the station guide are on paper at your station. Ask the responsible for this station.');
  }
  for (const role of ['hall-responsible', 'santa']) {
    await gotoAs(page, role, '#/halls/1', { hall: 1 });
    const crumb = page.getByTestId('breadcrumb');
    await expect(crumb.getByText('Requests')).toBeVisible();
    await expect(crumb.getByRole('link', { name: 'Requests' })).toHaveCount(role === 'santa' ? 1 : 0);
  }
  for (const hash of ['#/nowhere', '#/halls/1/nothing-here']) {
    await gotoAs(page, 'santa', hash);
    await expect(page.getByTestId('not-found').getByRole('heading', { name: 'Not found' })).toBeVisible();
    await expect(page.getByTestId('not-found-halls')).toHaveAttribute('href', '#/halls');
    await page.getByTestId('not-found-halls').click();
    await expect(page.getByTestId('page-halls')).toBeVisible();
  }
});

test('[AC-8031] fallback lists installed pages by nav order or shows the empty message', async ({ page }) => {
  await install(page, pages.slice(-2).reverse());
  await gotoAs(page, 'santa');
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByTestId('home-message')).toHaveText('Open one of these pages.');
  const links = page.getByTestId('home-links').getByRole('link');
  await expect(links).toHaveText(['Requests', 'Report']);
  await expect(links.nth(0).and(page.getByTestId('home-link-requests'))).toHaveAttribute('href', '#/requests');
  await expect(links.nth(1).and(page.getByTestId('home-link-report'))).toHaveAttribute('href', '#/report');
  for (const role of ['halls-admin', 'santa']) {
    if (role === 'santa') await install(page, []);
    await gotoAs(page, role);
    await expect(page.getByTestId('home-message')).toHaveText('Nothing is installed for this role yet.');
    await expect(page.getByTestId('home-links')).toHaveCount(0);
  }
});
