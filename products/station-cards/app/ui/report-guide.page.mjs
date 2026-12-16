import { ApiError, h } from './dom.mjs';
import { banner, scroll } from './common.mjs';
import { hallBanner, hallSelector, reportTabs } from './report-cards-parts.mjs';
import { cellTd, privacyLink, suppressionNote } from './report-privacy-parts.mjs';

export const page = {
  id: 'report-guide',
  route: '/report/:hallId/guide',
  title: 'Guide questions report',
  nav: null,
  perm: 'PERM-04',
  async render(ctx) {
    const { hallId } = ctx.params;
    const { halls } = await ctx.api('/api/report/halls');
    if (!ctx.el.isConnected) return;
    ctx.el.append(
      h('h1', { testid: 'report-title' }, 'Report by hall'),
      hallBanner(), hallSelector(ctx, halls, hallId, 'guide'), ' ', privacyLink()
    );

    let report;
    try {
      report = await ctx.api(`/api/report/halls/${encodeURIComponent(hallId)}/guide`);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 404) throw error;
      ctx.el.append(banner('err', null, error.message, 'report-error'));
      return;
    }
    if (!ctx.el.isConnected) return;
    ctx.el.append(
      reportTabs(report.hall.id, 'guide'),
      h('h2', { testid: 'report-hall-name' }, report.hall.name),
      h('h3', { testid: 'guide-title' }, "Newcomers' questions to the hall's responsible"),
      h('p', { testid: 'guide-explain' },
        '"New": the question was not in the binder and was written down. "Already there": the answer was in the binder and the responsible showed the sheet. Hall and month only.'),
      scroll(h('table', { testid: 'guide-table' },
        h('thead', null, h('tr', null,
          ['Month', 'New', 'Already there'].map(label => h('th', { scope: 'col' }, label)))),
        h('tbody', null, report.months.map(row =>
          h('tr', { testid: `guide-row-${row.month}` },
            h('th', { scope: 'row' }, row.month),
            cellTd(row.new, `guide-new-count-${row.month}`),
            cellTd(row.already_there, `guide-already-count-${row.month}`)))))),
      h('dl', null,
        h('dt', null, 'Sheets in binders'),
        h('dd', { testid: 'guide-sheets-count' }, report.sheets_in_binders),
        h('dt', null, 'Open questions'),
        h('dd', { testid: 'guide-open-count' }, report.open_questions)),
      h('p', { testid: 'guide-limit' }, h('b', null, 'Limit.'), ' ', report.limit),
      suppressionNote(report.min_group_size, report.min_group_size_source)
    );
  }
};
