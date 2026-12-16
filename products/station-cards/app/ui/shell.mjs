// The SPA shell. Platform-owned (locked). Discovers pages from /api/ui-modules, builds the nav
// from their `nav` entries, runs the "Working as" switch and the hash router.
import { h, mount, api, getActor, setActor, errorBox, ApiError } from './dom.mjs';
import { register, resolve, canOpen, landing, navigate, currentHash, registeredPages } from './router.mjs';
import { ROLES, ROLE_LABELS, SCOPED_ROLES, canOpenPage } from '../shared/permissions.mjs';

const app = document.getElementById('app');
const navEl = document.getElementById('nav');
const actorEl = document.getElementById('actor');
const alertsEl = document.getElementById('alerts');
const navCounts = new Map(); // page.id -> navCount function from the page module
const counts = new Map();    // page.id -> number
let halls = [];
let token = 0;

async function loadModules() {
  const problems = [];
  const { modules } = await api('/api/ui-modules');
  for (const url of modules) {
    try {
      const mod = await import(url);
      if (!mod.page?.id || !mod.page.route || !mod.page.perm || typeof mod.page.render !== 'function') throw new Error('bad page export');
      register(mod.page);
      if (typeof mod.navCount === 'function') navCounts.set(mod.page.id, mod.navCount);
    } catch (e) {
      problems.push(h('div', { class: 'note n-err', role: 'alert' }, `UI module ${url} did not load: ${e.message}`));
    }
  }
  mount(alertsEl, problems);
}

function renderActor() {
  const { role, hall } = getActor();
  const roleSelect = h('select', { 'aria-label': 'Working as', testid: 'role-switch', onchange: e => switchRole(e.target) },
    ROLES.map(r => h('option', { value: r, selected: r === role }, ROLE_LABELS[r])));
  const hallSelect = SCOPED_ROLES.includes(role)
    ? h('select', { 'aria-label': 'Hall', testid: 'hall-switch', onchange: e => { setActor(role, Number(e.target.value)); afterActorChange(); } },
      halls.map(x => h('option', { value: x.id, selected: x.id === hall }, x.name)))
    : null;
  mount(actorEl, h('label', { class: 'working-as' }, 'Working as ', roleSelect), hallSelect);
}

async function switchRole(select) {
  const role = select.value;
  const scoped = SCOPED_ROLES.includes(role);
  if (scoped) {
    select.disabled = true;
    try {
      ({ halls } = await api('/api/roles'));
    } catch (e) {
      renderActor();
      actorEl.append(errorBox(e, 'role-switch-error'));
      return;
    }
  }
  const hall = getActor().hall;
  setActor(role, scoped ? activeHall(hall) : null);
  afterActorChange();
}

function activeHall(hall) {
  return halls.some(option => option.id === hall) ? hall : halls[0]?.id ?? null;
}

function afterActorChange() {
  renderActor();
  counts.clear();
  route();
}

function renderNav() {
  const { role, hall } = getActor();
  const current = resolve(currentHash())?.page;
  const items = registeredPages()
    .filter(p => p.nav && canOpenPage(role, hall, { ...p, perm: p.nav.perm ?? p.perm }))
    .sort((a, b) => a.nav.order - b.nav.order);
  mount(navEl, items.map(p => {
    const count = counts.get(p.id);
    const label = !count ? p.nav.label : `${p.nav.label} (${count})`;
    return h('a', { href: p.nav.href ?? '#' + [].concat(p.route)[0], testid: `nav-${p.id}`, 'aria-current': p === current ? 'page' : null }, label);
  }));
  return items;
}

async function refreshCounts(items) {
  const mine = token;
  await Promise.all(items.map(async p => {
    try {
      let value;
      if (p.nav.badgeApi) { const r = await api(p.nav.badgeApi); value = typeof r === 'number' ? r : r?.count; }
      else if (navCounts.has(p.id)) value = await navCounts.get(p.id)(api);
      counts.set(p.id, Number.isFinite(value) ? value : null);
    } catch { counts.set(p.id, null); }
  }));
  if (mine === token) renderNav();
}

function notFound(detailId) {
  const content = [
    h('h1', null, 'Not found'),
    h('p', null, 'There is no such page.'),
    h('a', { href: '#/halls', testid: 'not-found-halls' }, 'Halls')
  ];
  mount(app, h('section', { class: 'page', testid: 'not-found' },
    detailId ? h('div', { testid: detailId }, content) : content));
}

function forbidden(hash) {
  const target = landing();
  if (target !== hash && canOpen(target)) return navigate(target, { replace: true });
  mount(app, h('section', { class: 'page', testid: 'not-available' },
    h('h1', null, 'Not available'),
    h('p', null, `This page is not available for ${ROLE_LABELS[getActor().role]}.`)));
}

async function route() {
  const mine = ++token;
  const hash = currentHash();
  const found = resolve(hash);
  const { role, hall } = getActor();
  if (!found) {
    if (role === 'anyone') return forbidden(hash);
    notFound();
    renderNav();
    return;
  }
  if (!canOpenPage(role, hall, found.page, found.params.hallId)) { forbidden(hash); renderNav(); return; }
  const el = h('section', { class: 'page', testid: `page-${found.page.id}` });
  mount(app, el);
  document.title = (found.page.title ?? found.page.nav?.label ?? 'Station Cards') + ' · Station Cards';
  try {
    await found.page.render({
      params: found.params, query: found.query, el, api, h, navigate, role, hall, refresh: route
    });
  } catch (e) {
    if (mine !== token) return;
    if (e instanceof ApiError && e.status === 403) { forbidden(hash); return; }
    if (e instanceof ApiError && e.status === 404) { notFound(found.page.notFoundId); renderNav(); return; }
    mount(el, errorBox(e, 'page-error'));
  }
  if (mine !== token) return;
  refreshCounts(renderNav());
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

async function boot() {
  const roles = await api('/api/roles');
  halls = roles.halls;
  const { role, hall } = getActor();
  if (SCOPED_ROLES.includes(role)) setActor(role, activeHall(hall));
  await loadModules();
  renderActor();
  window.addEventListener('hashchange', route);
  await route();
  document.body.dataset.ready = 'true';
}

boot().catch(e => mount(app, errorBox(e, 'boot-error')));
