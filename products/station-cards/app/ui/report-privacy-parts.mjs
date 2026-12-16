import { h } from './dom.mjs';

export function cellText(cell) {
  return cell.suppressed ? '*' : String(cell.count);
}

export function cellTd(cell, testid) {
  const hidden = cell.suppressed === true;
  return h('td', {
    testid,
    'data-suppressed': hidden ? 'true' : 'false',
    'aria-label': hidden ? 'Hidden: fewer than the minimum group size' : null
  }, cellText(cell));
}

export function suppressionNoteText(k, source) {
  const start = `* Fewer than ${k} events: hidden so that no count points to a few people.`;
  if (source === 'config') return `${start} Minimum group size set by the Elf Works Council: ${k}.`;
  return `${start} The Elf Works Council has not set a minimum group size yet; ${k} applies until it does.`;
}

export function suppressionNote(k, source) {
  return h('p', { testid: 'report-suppression-note' }, suppressionNoteText(k, source));
}

export function privacyLink() {
  return h('a', { testid: 'link-report-privacy', href: '#/report/privacy' }, 'How small counts are hidden');
}
