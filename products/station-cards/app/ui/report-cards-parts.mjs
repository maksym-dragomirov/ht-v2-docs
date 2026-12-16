import { h } from './dom.mjs';
import { banner } from './common.mjs';

export function hallBanner() {
  return banner('info', 'Hall and month only',
    'No figure per position, shift or elf. Who confirmed a card or left a note is not stored.',
    'report-privacy-note');
}

export function hallSelector(ctx, halls, hallId, view) {
  return h('label', null, 'Hall ', h('select', {
    testid: 'report-hall-select',
    'aria-label': 'Hall',
    onchange(event) {
      const id = event.target.value;
      ctx.navigate(id ? `#/report/${id}${view === 'guide' ? '/guide' : ''}` : '#/report');
    }
  }, h('option', { value: '' }, 'Choose a hall'), halls.map(({ id, name }) =>
    h('option', { value: id, selected: String(id) === hallId }, name))));
}

export function reportTabs(hallId, active) {
  return h('nav', { testid: 'report-tabs', 'aria-label': 'Report sections' },
    h('a', {
      testid: 'link-report-cards', href: `#/report/${hallId}`,
      'aria-current': active === 'cards' ? 'page' : null
    }, 'Cards and notes'),
    ' ',
    h('a', {
      testid: 'link-report-guide', href: `#/report/${hallId}/guide`,
      'aria-current': active === 'guide' ? 'page' : null
    }, 'Guide questions'));
}
