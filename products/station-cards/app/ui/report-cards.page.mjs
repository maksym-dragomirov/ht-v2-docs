import { ApiError, h } from './dom.mjs';
import { banner, scroll } from './common.mjs';
import { hallBanner, hallSelector, reportTabs } from './report-cards-parts.mjs';
import { cellTd, privacyLink, suppressionNote } from './report-privacy-parts.mjs';

export const page = {
  id: 'report',
  route: ['/report', '/report/:hallId'],
  title: 'Report by hall',
  nav: { label: 'Report', order: 90, perm: 'PERM-04' },
  perm: 'PERM-04',
  async render(ctx) {
    const { hallId } = ctx.params;
    const { halls } = await ctx.api('/api/report/halls');
    if (!ctx.el.isConnected) return;
    ctx.el.append(
      h('h1', { testid: 'report-title' }, 'Report by hall'),
      hallBanner(), hallSelector(ctx, halls, hallId, 'cards'), ' ', privacyLink()
    );
    if (!hallId) {
      ctx.el.append(h('p', { testid: 'report-choose-hall' },
        'Choose a hall to see its report. The report shows one hall at a time.'));
      return;
    }

    let report;
    try {
      report = await ctx.api(`/api/report/halls/${encodeURIComponent(hallId)}/cards`);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 404) throw error;
      ctx.el.append(banner('err', null, error.message, 'report-error'));
      return;
    }
    if (!ctx.el.isConnected) return;
    ctx.el.append(
      reportTabs(report.hall.id, 'cards'),
      h('h2', { testid: 'report-hall-name' }, report.hall.name),
      h('dl', null,
        h('dt', null, 'Stations with a role'),
        h('dd', { testid: 'stat-stations-with-role' }, `${report.stations_with_role} of ${report.stations_in_hall}`),
        h('dt', null, 'Open requests with no role'),
        h('dd', { testid: 'stat-open-requests-no-role' }, report.open_requests_without_role),
        h('dt', null, 'Days from request to paper replaced, average'),
        h('dd', { testid: 'stat-days' }, report.days.text)),
      h('p', { testid: 'report-days-note' }, 'No target is set for this figure yet. Only closed requests count.'),
      h('h3', { testid: 'report-notes-title' }, 'Near-miss notes per month (all notes, dealt with or not)'),
      scroll(h('table', { testid: 'report-notes-table' },
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Month'), h('th', { scope: 'col' }, 'Notes'))),
        h('tbody', null, report.notes.map(({ month, cell }) =>
          h('tr', { testid: `report-notes-row-${month}` },
            h('th', { scope: 'row' }, month), cellTd(cell, `notes-count-${month}`)))))),
      suppressionNote(report.min_group_size, report.min_group_size_source)
    );
  }
};
