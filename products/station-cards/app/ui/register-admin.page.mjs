import { h, mount, errorBox } from './dom.mjs';
import { banner, breadcrumb, panel, scroll } from './common.mjs';

const ICONS = ['chip', 'saw', 'sew', 'book', 'gift', 'gear'];
const STATIONS_HEAD = ['Station', 'Responsible', 'Cards', 'Status'];
const fieldsetStyle = { border: '0', margin: '0', padding: '0', minWidth: '0' };

export const page = {
  id: 'admin', route: '/admin', title: 'Administration',
  nav: { label: 'Admin', order: 90, perm: 'PERM-02' }, perm: 'PERM-02',
  render(ctx) {
    const { api } = ctx;
    const state = { hall: null, station: null };
    const hallControls = h('fieldset', { style: fieldsetStyle });
    const stationControls = h('fieldset', { style: fieldsetStyle });
    const msgs = h('div', { testid: 'admin-messages' });
    const hallName = h('input', { testid: 'field-hall-name', type: 'text' });
    const hallIcon = h('select', { testid: 'field-hall-icon' }, h('option', { value: '' }, 'No icon'), ICONS.map(i => h('option', { value: i }, i)));
    const hallSubmit = h('button', { type: 'submit', testid: 'save-hall' }, 'Add hall');
    const hallCancel = h('span');
    const hallsBody = h('tbody');
    const stationHall = h('select', { testid: 'field-station-hall', onchange: () => task(loadStations) });
    const stationName = h('input', { testid: 'field-station-name', type: 'text' });
    const stationResp = h('select', { testid: 'field-station-responsible' });
    const stationSubmit = h('button', { type: 'submit', testid: 'save-station' }, 'Add station');
    const stationCancel = h('span');
    const stationsBody = h('tbody');

    const setHallEdit = on => {
      hallSubmit.textContent = on ? 'Save hall' : 'Add hall';
      mount(hallCancel, on ? h('button', { type: 'button', testid: 'cancel-hall-edit', onclick: resetHall }, 'Cancel') : null);
    };
    const setStationEdit = on => {
      stationSubmit.textContent = on ? 'Save station' : 'Add station';
      stationHall.disabled = on;
      mount(stationCancel, on ? h('button', { type: 'button', testid: 'cancel-station-edit', onclick: resetStation }, 'Cancel') : null);
    };
    const resetHall = () => {
      mount(msgs);
      state.hall = null;
      hallName.value = '';
      hallIcon.value = '';
      setHallEdit(false);
    };
    const resetStation = () => {
      mount(msgs);
      state.station = null;
      stationName.value = '';
      stationResp.value = '';
      setStationEdit(false);
    };
    const editHall = hall => {
      mount(msgs);
      state.hall = hall.id;
      hallName.value = hall.name;
      hallIcon.value = hall.icon ?? '';
      setHallEdit(true);
    };
    const editStation = station => {
      mount(msgs);
      state.station = station.id;
      stationName.value = station.name;
      stationResp.value = station.responsibleId == null ? '' : String(station.responsibleId);
      setStationEdit(true);
    };

    const task = async action => {
      if (hallControls.disabled) return;
      hallControls.disabled = stationControls.disabled = true;
      mount(msgs);
      try {
        await action();
      } catch (e) {
        mount(msgs, errorBox(e));
      } finally {
        hallControls.disabled = stationControls.disabled = false;
      }
    };
    const mutate = (request, message) => task(async () => {
      await request();
      resetHall();
      resetStation();
      await reloadAll();
      mount(msgs, banner('ok', null, message));
    });
    const saveHall = () => {
      const body = { name: hallName.value, icon: hallIcon.value || null };
      return state.hall ? api(`/api/admin/halls/${state.hall}`, { method: 'PUT', body }) : api('/api/admin/halls', { method: 'POST', body });
    };
    const saveStation = () => {
      const body = { name: stationName.value, responsibleId: stationResp.value ? Number(stationResp.value) : null };
      return state.station ? api(`/api/admin/stations/${state.station}`, { method: 'PUT', body })
        : api('/api/admin/stations', { method: 'POST', body: { hallId: Number(stationHall.value), ...body } });
    };

    const hallRow = x => h('tr', { testid: `admin-hall-row-${x.id}` },
      h('td', null, x.name),
      h('td', null, h('span', { testid: `admin-hall-stations-${x.id}` }, String(x.stations))),
      h('td', null, x.retired ? 'Retired' : 'Active'),
      h('td', null,
        h('button', { type: 'button', testid: `edit-hall-${x.id}`, onclick: () => editHall(x) }, 'Edit'),
        x.retired
          ? h('button', { type: 'button', testid: `restore-hall-${x.id}`, onclick: () => mutate(() => api(`/api/admin/halls/${x.id}`, { method: 'PUT', body: { retired: false } }), 'Hall restored.') }, 'Restore')
          : h('button', { type: 'button', testid: `retire-hall-${x.id}`, onclick: () => mutate(() => api(`/api/admin/halls/${x.id}`, { method: 'DELETE' }), 'Hall retired.') }, 'Retire')));

    const stationRow = s => h('tr', { testid: `admin-station-row-${s.id}` },
      h('td', null, h('a', { href: `#/stations/${s.id}`, testid: `link-station-page-${s.id}` }, s.name)),
      h('td', null, s.responsible ?? 'No responsible assigned'),
      h('td', null, h('span', { testid: `admin-station-cards-${s.id}` }, String(s.cards))),
      h('td', null, s.retired ? 'Retired' : 'Active'),
      h('td', null,
        h('button', { type: 'button', testid: `edit-station-${s.id}`, onclick: () => editStation(s) }, 'Edit'),
        s.retired
          ? h('button', { type: 'button', testid: `restore-station-${s.id}`, onclick: () => mutate(() => api(`/api/admin/stations/${s.id}`, { method: 'PUT', body: { retired: false } }), 'Station restored.') }, 'Restore')
          : h('button', { type: 'button', testid: `retire-station-${s.id}`, onclick: () => mutate(() => api(`/api/admin/stations/${s.id}`, { method: 'DELETE' }), 'Station retired.') }, 'Retire')));

    async function loadStations() {
      mount(stationsBody);
      const hallId = stationHall.value;
      const { stations } = hallId ? await api(`/api/admin/stations?hallId=${hallId}`) : { stations: [] };
      mount(stationsBody, stations.map(stationRow));
    }
    async function reloadAll() {
      const { halls } = await api('/api/admin/halls');
      const prev = stationHall.value;
      const live = halls.filter(x => !x.retired);
      mount(stationHall, live.map(x => h('option', { value: String(x.id) }, x.name)));
      stationHall.value = live.some(x => String(x.id) === prev) ? prev : String(live[0]?.id ?? '');
      stationSubmit.disabled = live.length === 0;
      mount(hallsBody, halls.map(hallRow));
      await loadStations();
    }
    hallControls.append(
      h('form', { onsubmit: e => { e.preventDefault(); mutate(saveHall, state.hall ? 'Hall saved.' : 'Hall added.'); } },
        h('label', null, 'Name', hallName), h('label', null, 'Icon', hallIcon), hallSubmit, hallCancel),
      scroll(h('table', { testid: 'halls-table' },
        h('thead', null, h('tr', null, ['Hall', 'Stations', 'Status'].map(t => h('th', null, t)), h('th'))), hallsBody))
    );
    stationControls.append(
      h('label', null, 'Hall', stationHall),
      h('form', { onsubmit: e => { e.preventDefault(); mutate(saveStation, state.station ? 'Station saved.' : 'Station added.'); } },
        h('label', null, 'Name', stationName), h('label', null, 'Responsible role', stationResp), stationSubmit, stationCancel),
      scroll(h('table', { testid: 'stations-table' },
        h('thead', null, h('tr', null, STATIONS_HEAD.map(t => h('th', null, t)), h('th'))), stationsBody))
    );

    ctx.el.append(
      breadcrumb([['Administration']]),
      h('h1', null, 'Administration'),
      h('a', { href: '#/admin/catalogue', testid: 'link-admin-catalogue' }, 'Boards and responsible roles'),
      msgs,
      panel('Halls', hallControls),
      panel('Stations', stationControls)
    );
    return task(async () => {
      const { roles } = await api('/api/admin/roles');
      mount(stationResp, h('option', { value: '' }, 'No responsible assigned'), roles.map(r => h('option', { value: String(r.id) }, r.name)));
      await reloadAll();
    });
  }
};
