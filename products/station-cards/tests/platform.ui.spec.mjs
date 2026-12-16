import { test, expect } from '@playwright/test';
import { resetDb, gotoAs } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

// The platform ships no epic pages, so these tests inject a few as virtual UI modules by
// intercepting /api/ui-modules, the way an epic's file would be discovered.
const PAGES = {
  '/ui/t-halls.page.mjs': `
import { h } from './dom.mjs';
import { breadcrumb, bell } from './common.mjs';
export const navCount = async api => (await api('/api/roles')).halls.length;
export const page = { id: 'halls', route: '/halls', nav: { label: 'Halls', order: 1, perm: 'PERM-01' }, perm: 'PERM-01',
  render: ctx => ctx.el.append(h('h1', null, 'Halls page'), breadcrumb([['Halls', '#/halls']]), bell(4, 'red'), bell(0, 'yellow')) };`,
  '/ui/t-hall.page.mjs': `
import { h } from './dom.mjs';
import { breadcrumb } from './common.mjs';
export const page = { id: 'hall', route: '/halls/:hallId', nav: null, perm: 'PERM-01',
  render: ctx => ctx.el.append(h('h1', null, 'Hall ' + ctx.params.hallId),
    breadcrumb([['Halls', '#/halls'], ['Report', '#/report'], ['Hall ' + ctx.params.hallId]])) };`,
  '/ui/t-requests.page.mjs': `
import { h } from './dom.mjs';
export const page = { id: 'requests', route: '/requests', nav: { label: 'Requests', order: 2, perm: 'PERM-03' }, perm: 'PERM-03',
  render: ctx => ctx.el.append(h('h1', null, 'Requests page')) };`,
  '/ui/t-report.page.mjs': `
import { h } from './dom.mjs';
export const page = { id: 'report', route: '/report', nav: { label: 'Report', order: 9, badgeApi: '/api/test/clock', perm: 'PERM-04' }, perm: 'PERM-04',
  render: ctx => ctx.el.append(h('h1', null, 'Report page')) };`,
  '/ui/t-wide.page.mjs': `
import { h } from './dom.mjs';
import { panel, scroll } from './common.mjs';
export const page = { id: 'wide', route: '/wide', nav: null, perm: 'public',
  render: ctx => ctx.el.append(panel('Wide', scroll(h('table', null, h('tr', null, Array.from({ length: 30 }, (_, i) => h('td', null, 'cell number ' + i))))))) };`,
  '/ui/t-broken.page.mjs': 'export const page = { id: 1 };'
};

async function withPages(page, only = Object.keys(PAGES)) {
  await page.route('**/api/ui-modules', route => route.fulfill({
    contentType: 'application/json', body: JSON.stringify({ modules: ['/ui/home.page.mjs', ...only] })
  }));
  for (const [url, source] of Object.entries(PAGES)) {
    await page.route('**' + url, route => route.fulfill({ contentType: 'text/javascript', body: source }));
  }
}

test('[P-U1] the shell renders with no pages: brand, Working as switch, home message', async ({ page }) => {
  await withPages(page, []);
  await gotoAs(page, 'santa', '#/');
  await expect(page.getByTestId('brand')).toHaveText('Station Cards');
  const select = page.getByLabel('Working as');
  await expect(select).toHaveValue('santa');
  expect(await select.locator('option').allTextContents()).toEqual(
    ['Santa', 'Board changer', 'Halls administrator', 'Hall responsible', 'Station responsible', 'Anyone at the station']);
  await expect(page.getByTestId('home-message')).toBeVisible();
  await expect(page.getByTestId('nav')).toBeEmpty();
});

test('[P-U2] the role switch is stored in sessionStorage and sent as headers', async ({ page }) => {
  await withPages(page, []);
  await gotoAs(page, 'santa', '#/');
  const seen = [];
  page.on('request', r => { if (r.url().includes('/api/roles')) seen.push(r.headers()); });
  await expect(page.getByLabel('Hall', { exact: true })).toHaveCount(0);
  await page.getByLabel('Working as').selectOption('hall-responsible');
  const hall = page.getByTestId('hall-switch');
  await expect(hall).toBeVisible();
  expect(await hall.locator('option').count()).toBe(6);
  await hall.selectOption({ label: 'Woodcraft' });
  expect(await page.evaluate(() => [sessionStorage.getItem('sc.role'), sessionStorage.getItem('sc.hall')])).toEqual(['hall-responsible', '2']);
  await page.reload();
  await page.locator('body[data-ready="true"]').waitFor();
  expect(seen.at(-1)['x-role']).toBe('hall-responsible');
  expect(seen.at(-1)['x-hall']).toBe('2');
  await page.getByLabel('Working as').selectOption('santa');
  await expect(page.getByTestId('hall-switch')).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('sc.hall'))).toBeNull();
});

test('[P-U3] an unknown route shows Not found with a link to Halls', async ({ page }) => {
  await withPages(page, []);
  await gotoAs(page, 'santa', '#/nowhere/at/all');
  await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Halls' })).toHaveAttribute('href', '#/halls');
});

test('[P-U4] nav is built from page modules, with counts and the active page marked', async ({ page }) => {
  await withPages(page);
  await gotoAs(page, 'santa', '#/halls');
  await expect(page.getByTestId('page-error')).toHaveCount(0);
  await expect(page.getByTestId('nav-halls')).toHaveText('Halls (6)');
  await expect(page.getByTestId('nav-halls')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('nav-requests')).toHaveText('Requests');
  await expect(page.getByTestId('nav-report')).toHaveText('Report');
  expect(await page.getByTestId('nav').locator('a').allTextContents()).toHaveLength(3);
  await expect(page.getByTestId('module-errors').getByRole('alert')).toContainText('t-broken.page.mjs');
});

test('[P-U5] bells show only when the count is above zero', async ({ page }) => {
  await withPages(page);
  await gotoAs(page, 'santa', '#/halls');
  const red = page.getByTestId('bell-red');
  await expect(red).toHaveText('🔔 4');
  await expect(red).toHaveAttribute('aria-label', 'Cards need to be updated: 4');
  await expect(page.getByTestId('bell-yellow')).toHaveCount(0);
});

test('[P-U6] a role sees only its own nav and is redirected from forbidden pages', async ({ page }) => {
  await withPages(page);
  await gotoAs(page, 'board-changer', '#/halls');
  await expect(page).toHaveURL(/#\/requests$/);
  await expect(page.getByRole('heading', { name: 'Requests page' })).toBeVisible();
  await expect(page.getByTestId('nav-halls')).toHaveCount(0);
  await page.getByLabel('Working as').selectOption('halls-admin');
  await expect(page.getByTestId('nav-halls')).toBeVisible();
  await expect(page.getByTestId('nav-requests')).toHaveCount(0);
  await expect(page.getByTestId('page-halls')).toBeVisible();
});

test('[P-U7] the anyone role lands on the paper-only home page', async ({ page }) => {
  await withPages(page);
  await gotoAs(page, 'anyone', '#/report');
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByTestId('home-message')).toContainText('on paper');
  await expect(page.getByTestId('nav')).toBeEmpty();
});

test('[P-U8] a hall responsible reaches only their hall; breadcrumbs to forbidden pages are plain text', async ({ page }) => {
  await withPages(page);
  await gotoAs(page, 'hall-responsible', '#/halls/2', { hall: 1 });
  await expect(page).toHaveURL(/#\/halls\/1$/);
  const crumbs = page.getByTestId('breadcrumb');
  await expect(crumbs.getByRole('link', { name: 'Halls' })).toHaveAttribute('href', '#/halls');
  await expect(crumbs.getByRole('link', { name: 'Report' })).toHaveCount(0);
  await expect(crumbs).toContainText('Report');
  await page.getByLabel('Working as').selectOption('santa');
  await expect(page.getByTestId('breadcrumb').getByRole('link', { name: 'Report' })).toHaveAttribute('href', '#/report');
});

test('[P-U9] a forbidden page whose landing page is missing shows a plain not-available page, never a loop', async ({ page }) => {
  await withPages(page, ['/ui/t-requests.page.mjs', '/ui/t-report.page.mjs']);
  await gotoAs(page, 'halls-admin', '#/report');
  await expect(page.getByTestId('not-available')).toContainText('not available for Halls administrator');
  await expect(page).toHaveURL(/#\/report$/);
});

test('[P-U10] no horizontal overflow at 375px; wide tables scroll inside their panel', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await withPages(page);
  await gotoAs(page, 'santa', '#/wide');
  await expect(page.getByTestId('page-wide')).toBeVisible();
  const { doc, scroller } = await page.evaluate(() => {
    const box = document.querySelector('.scroll');
    return { doc: document.documentElement.scrollWidth - window.innerWidth, scroller: box.scrollWidth - box.clientWidth };
  });
  expect(doc).toBeLessThanOrEqual(0);
  expect(scroller).toBeGreaterThan(0);
  await gotoAs(page, 'hall-responsible', '#/', { hall: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('[P-U11] decorative motion is off and print shows only .print-area', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoAs(page, 'santa', '#/');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await page.locator('canvas').count()).toBe(0);
  await page.evaluate(() => {
    const el = document.createElement('div');
    el.className = 'print-area';
    el.textContent = 'Printable card';
    document.getElementById('app').append(el);
  });
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.print-area')).toBeVisible();
  await expect(page.getByTestId('brand')).toBeHidden();
});
