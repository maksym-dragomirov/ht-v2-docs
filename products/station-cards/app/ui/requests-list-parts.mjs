// Pure view pieces for the Requests list. No top-level browser access, so node can import it.
import { h } from './dom.mjs';

/** '2026-12-10T08:30:00Z' -> '2026-12-10 08:30' (UTC). */
export const formatTime = iso => new Date(iso).toISOString().slice(0, 16).replace('T', ' ');

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** A card code: a link to the card, or plain text for the board changer (PERM-03/06). */
export function cardCodeEl(code, role) {
  return role === 'board-changer' ? h('span', null, code) : h('a', { href: `#/cards/${code}` }, code);
}

/** Step 1 is informational; steps 2 and 3 show counts and their done state. */
export function progressEl(request) {
  return h('div', { class: 'flow' }, request.progress.steps.map(step => {
    const testid = `request-step-${step.step}-${request.id}`;
    if (step.informational) {
      return h('span', { class: 'chip', 'data-informational': 'true', testid }, `${step.step}. ${step.label}`);
    }
    return h('span', {
      class: step.done ? 'chip chip-current' : 'chip chip-needs-replacement',
      'data-done': step.done ? 'true' : 'false',
      testid
    }, `${step.step}. ${step.label} ${step.count}/${step.total}`);
  }));
}

/** Open or Closed, derived by the server (BR-03). */
export function stateEl(request) {
  const open = request.state === 'open';
  return h('span', {
    class: open ? 'chip chip-needs-replacement' : 'chip chip-current',
    testid: `request-state-${request.id}`
  }, open ? 'Open' : 'Closed');
}
