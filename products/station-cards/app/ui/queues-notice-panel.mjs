import { h } from './dom.mjs';

const NOTE = 'This list shows what is open right now, for whoever looks. It does not record who has read it.';

function row(r) {
  const cards = r.openCards === 1 ? '1 card stopped' : `${r.openCards} cards stopped`;
  return h('div', { class: 'notice-row', testid: `notice-row-${r.id}`, style: { overflowWrap: 'anywhere' } },
    h('strong', { testid: `notice-code-${r.id}` }, r.code),
    h('div', { testid: `notice-where-${r.id}` }, `${r.hall} › ${r.station}`),
    h('div', { testid: `notice-board-${r.id}` }, `${r.board} · ${r.boardName}`),
    h('p', { testid: `notice-reason-${r.id}` }, r.reason),
    h('div', { testid: `notice-filed-${r.id}` }, `Filed ${r.filedOn}`),
    h('div', { testid: `notice-cards-${r.id}` }, cards),
    h('div', { testid: `notice-responsible-${r.id}` }, `Responsible: ${r.responsible ?? 'not assigned'}`),
    h('a', { href: `#/stations/${r.stationId}/cards`, testid: `notice-station-${r.id}` }, "Open the station's cards"));
}

/** Open requests at the actor's scope. A failed read throws; it never renders as an empty list. */
export async function noticePanel(api) {
  const { requests } = await api('/api/queues/notices');
  return h('section', { class: 'panel', testid: 'notice-panel' },
    h('h2', null, 'Requests waiting at stations ', h('span', { testid: 'notice-count' }, String(requests.length))),
    h('p', { class: 'muted', testid: 'notice-note' }, NOTE),
    requests.length
      ? requests.map(row)
      : h('p', { class: 'muted', testid: 'notice-empty' }, 'No request is waiting at a station.'));
}
