import { h, api, errorBox } from './dom.mjs';
import { cellText } from './report-privacy-parts.mjs';

const RULE_TEXT = 'A count of events for a hall and month (near-miss notes, new questions, questions already in the binder) that is more than 0 and below the minimum group size is hidden and shown as *. A count of 0 is shown as 0.';
const NO_TOTALS_TEXT = 'No totals are shown, so a hidden count cannot be worked out by subtraction.';
const NOT_HIDDEN_TEXT = 'Counts of stations, requests, sheets and open questions describe equipment and paper, not people, and are shown as they are.';

export const page = {
  id: 'report-privacy',
  route: '/report/privacy',
  title: 'How small counts are hidden',
  nav: null,
  perm: 'PERM-04',
  async render(ctx) {
    ctx.el.append(h('h1', null, 'How small counts are hidden'));
    let info;
    try {
      info = await api('/api/report/privacy');
    } catch (error) {
      if (!ctx.el.isConnected) return;
      ctx.el.append(errorBox(error, 'privacy-error'));
      return;
    }
    if (!ctx.el.isConnected) return;
    const sourceText = info.source === 'config'
      ? 'Set by the Elf Works Council.'
      : `Not set by the Elf Works Council yet: ${info.min_group_size} applies until it is set.`;
    ctx.el.append(
      h('p', { testid: 'privacy-k' }, `Minimum group size: ${info.min_group_size}`),
      h('p', { testid: 'privacy-source' }, sourceText),
      h('p', { testid: 'privacy-rule' }, RULE_TEXT),
      h('p', { testid: 'privacy-no-totals' }, NO_TOTALS_TEXT),
      h('p', { testid: 'privacy-not-hidden' }, NOT_HIDDEN_TEXT),
      h('ul', { testid: 'privacy-examples' }, info.examples.map(ex =>
        h('li', {
          testid: `privacy-example-${ex.actual}`,
          'data-suppressed': ex.cell.suppressed ? 'true' : 'false'
        }, `${ex.actual} → ${cellText(ex.cell)}`)
      )),
      h('a', { testid: 'link-report-back', href: '#/report' }, 'Back to the report')
    );
  }
};
