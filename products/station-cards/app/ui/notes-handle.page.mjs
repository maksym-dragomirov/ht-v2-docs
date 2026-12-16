import { ApiError, errorBox } from './dom.mjs';
import { breadcrumb } from './common.mjs';

export const page = {
  id: 'station-notes',
  route: '/stations/:stationId/notes',
  perm: 'PERM-02',
  nav: null,
  title: 'Notes',
  async render(ctx) {
    const { h } = ctx;
    const data = await ctx.api('/api/stations/' + ctx.params.stationId + '/notes');
    const { station, responsible, offered, offerReason, openCount, notes } = data;
    const markDone = async (note, btn, row) => {
      btn.disabled = true;
      try {
        await ctx.api('/api/notes/' + note.id + '/dealt-with', { method: 'POST' });
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        btn.disabled = false;
        row.append(errorBox(error));
        return;
      }
      await ctx.refresh();
    };
    const rowFor = note => {
      const done = note.handled;
      const btn = done ? null : h('button', { type: 'button', testid: 'mark-dealt-with', onclick: () => markDone(note, btn, row) }, 'Dealt with');
      const row = h('article', { class: done ? 'nm done' : 'nm', testid: 'note-row-' + note.id, style: done ? { opacity: '0.6' } : null },
        h('div', { class: 'muted', testid: 'note-meta-' + note.id }, note.month + ' · ',
          h('a', { href: '#/cards/' + note.code, testid: 'note-card-link-' + note.id }, note.code + ' · ' + note.title)),
        done ? h('span', { class: 'chip', testid: 'status-dealt-with' }, 'dealt with') : null,
        h('div', { testid: 'note-text-' + note.id }, note.text),
        btn);
      return row;
    };
    ctx.el.append(...[
      breadcrumb([['Halls', '#/halls'], [station.hall, '#/halls/' + station.hallId], [station.name, '#/stations/' + station.id], ['Notes']]),
      h('h1', null, 'Near misses at ' + station.name),
      h('div', { class: 'note', testid: 'notes-privacy-note' },
        h('b', null, 'Only the ' + (responsible ?? `station's responsible`) + ' reads these notes.'),
        ' Notes are only for fixing the card. They do not go into the incident log and are shown to nobody in the hall.'),
      responsible === null ? h('div', { class: 'note n-warn', role: 'status', testid: 'banner-no-responsible' }, 'No responsible assigned. Nobody reads these notes.') : null,
      offered === false ? h('div', { class: 'note', testid: 'notes-not-offered' }, offerReason) : null,
      h('p', null, 'Open notes: ', h('span', { testid: 'open-notes-count' }, String(openCount))),
      notes.length ? notes.map(rowFor) : h('p', { testid: 'notes-empty' }, 'No notes.')
    ].flat().filter(Boolean));
  }
};
