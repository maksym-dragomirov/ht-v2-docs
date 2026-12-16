import { h, api, mount } from './dom.mjs';
import { bell, breadcrumb } from './common.mjs';

const GRID = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(16rem,100%),1fr))', gap: '1rem' };
const VACANT = { color: '#8a5a00', fontWeight: '700' };
const HALL_LEGEND = 'A red bell on a hall: open board change requests · A yellow bell: open questions in the station guides';
const STATION_LEGEND = 'A red bell on a station: cards under a STOP card, or paper cards to replace · A yellow bell: open questions in the station guide';
const plural = (n, one, many) => (n === 1 ? one : many);

function hallTile(hall) {
  return h('a', { href: `#/halls/${hall.id}`, testid: `hall-tile-${hall.id}`, class: 'panel' },
    hall.icon ? h('img', { src: `/static/icons/${hall.icon}.svg`, alt: '' }) : null,
    h('h2', null, hall.name),
    h('p', { testid: 'stations-count' }, `${hall.stations} ${plural(hall.stations, 'station', 'stations')}`),
    bell(hall.redBell, 'red'),
    bell(hall.yellowBell, 'yellow'));
}

function stationTile(s) {
  return h('div', { testid: `station-tile-${s.id}`, class: 'panel' },
    h('h2', null, h('a', { href: `#/stations/${s.id}`, testid: 'link-station-page' }, s.name)),
    bell(s.redBell, 'red'),
    bell(s.yellowBell, 'yellow'),
    h('span', null, 'Workers: ', h('span', { testid: 'workers-count' }, String(s.workers))),
    h('a', { href: `#/stations/${s.id}/cards`, testid: 'link-station-cards' }, 'Cards: ', h('span', { testid: 'cards-count' }, String(s.cards))),
    s.responsible
      ? h('div', { testid: 'station-responsible' }, `Responsible: ${s.responsible}`)
      : h('div', { testid: 'station-responsible', class: 'vacant', style: VACANT }, 'No responsible assigned'),
    s.openNotes > 0 ? h('a', { href: `#/stations/${s.id}/notes`, testid: 'link-station-notes' }, 'Near-miss notes: ', h('span', { testid: 'open-notes-count' }, String(s.openNotes))) : null,
    h('a', { href: `#/stations/${s.id}/guide`, testid: 'link-station-guide' },
      'Station guide: ', h('span', { testid: 'guide-sheets-count' }, String(s.guideSheets)),
      ` ${plural(s.guideSheets, 'sheet', 'sheets')}`,
      s.yellowBell > 0 ? [' · ', h('span', { testid: 'open-questions-count' }, String(s.yellowBell)), ` ${plural(s.yellowBell, 'open question', 'open questions')}`] : null));
}

async function renderHalls(ctx) {
  mount(ctx.el, breadcrumb([['Halls']]), h('h1', null, 'Halls'), h('p', { testid: 'loading' }, 'Loading halls…'));
  const { halls } = await api('/api/halls');
  if (!ctx.el.isConnected) return;
  mount(ctx.el, breadcrumb([['Halls']]), h('h1', null, 'Halls'),
    halls.length ? h('div', { style: GRID }, halls.map(hallTile)) : h('p', { testid: 'no-halls' }, 'No halls yet.'),
    h('p', { testid: 'legend' }, HALL_LEGEND));
}

async function renderHall(ctx) {
  mount(ctx.el, h('p', { testid: 'loading' }, 'Loading stations…'));
  const { hall, stations } = await api(`/api/halls/${ctx.params.hallId}`);
  if (!ctx.el.isConnected) return;
  mount(ctx.el, breadcrumb([['Halls', '#/halls'], [hall.name], ['Stations']]), h('h1', null, hall.name),
    stations.length ? h('div', { style: GRID }, stations.map(stationTile)) : h('p', { testid: 'no-stations' }, 'No stations in this hall yet.'),
    h('p', { testid: 'legend' }, STATION_LEGEND));
}

export const page = {
  id: 'halls',
  route: ['/halls', '/halls/:hallId'],
  nav: { label: 'Halls', order: 10, perm: 'PERM-01' },
  perm: 'PERM-01',
  title: 'Halls',
  render(ctx) {
    return ctx.params.hallId ? renderHall(ctx) : renderHalls(ctx);
  }
};
