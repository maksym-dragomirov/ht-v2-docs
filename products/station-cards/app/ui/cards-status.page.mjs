import { h, mount } from './dom.mjs';
import { banner } from './common.mjs';
import { cardHooks } from './cards-list.page.mjs';

export const page = { id: 'cards-status', route: [], nav: null, perm: 'PERM-01', render() {} };

const UNTICKED = 'Tick that the STOP card is taken down at every position and the new card hangs.';
const statusOf = (ctx, card, shared) => (shared.status ??= ctx.api('/api/cards/' + card.code + '/status'));

function replacementForm(ctx, card) {
  const tick = h('input', { type: 'checkbox', testid: 'field-stop-card-down' });
  const button = h('button', { type: 'submit', testid: 'confirm-replacement' }, 'Confirm replacement');
  let errorEl = null;
  let busy = false;
  const showError = message => {
    if (!errorEl) button.before((errorEl = h('p', { testid: 'form-error-confirm', role: 'alert' })));
    mount(errorEl, message);
  };
  const onSubmit = async event => {
    event.preventDefault();
    if (busy) return;
    if (!tick.checked) return showError(UNTICKED);
    busy = true;
    button.disabled = true;
    try {
      await ctx.api('/api/cards/' + card.code + '/confirm', { method: 'POST', body: { stopCardDown: true } });
      ctx.refresh();
    } catch (error) {
      busy = false;
      button.disabled = false;
      showError(error.message);
    }
  };
  return h('form', { testid: 'confirm-form', onsubmit: onSubmit },
    h('label', {}, tick, ' STOP card taken down at every position, the new card hangs'), button);
}

async function buildNotice({ card, ctx, shared }) {
  if (!card) return null;
  const s = await statusOf(ctx, card, shared);
  if (s.status === 'needs_update') {
    const where = s.request ? 'Board ' + s.board.code + ', request ' + s.request.code + ': ' + s.request.reason : 'Board ' + s.board.code;
    return banner('err', 'The board changed: a STOP card hangs at the positions',
      h('div', {}, h('p', { testid: 'notice-request' }, where), h('p', {}, 'Update the card so the STOP card can be replaced with the new one.')),
      'notice-needs-update');
  }
  if (s.status === 'needs_replacement') {
    return [banner('warn', 'Print revision ' + s.revision + ' and replace the paper card',
      h('p', {}, 'When the new card hangs in place of the STOP card at every position, confirm the replacement below.'),
      'notice-needs-replacement'), replacementForm(ctx, card)];
  }
  return null;
}

async function buildBeside({ card, ctx, shared }) {
  if (!card) return null;
  const { sampleImage } = await statusOf(ctx, card, shared);
  return h('section', { class: 'panel', testid: 'card-sample', style: { minWidth: 0, maxWidth: '100%' } }, sampleImage
    ? h('figure', { style: { margin: 0 } },
      h('img', { testid: 'sample-image', src: sampleImage, alt: 'Sample picture of the finished card', style: { maxWidth: '100%' } }),
      h('figcaption', {}, 'Sample'))
    : h('div', { testid: 'sample-placeholder' }, 'No sample picture for this card.'));
}

async function buildActions({ card, ctx, shared }) {
  if (!card) return null;
  const { status } = await statusOf(ctx, card, shared);
  return h('a', { testid: 'edit-card', href: '#/cards/' + card.code + '/edit' }, status === 'needs_update' ? 'Update card' : 'Edit');
}

cardHooks.push({ slot: 'notice', order: 10, build: buildNotice });
cardHooks.push({ slot: 'beside', order: 10, build: buildBeside });
cardHooks.push({ slot: 'actions', order: 10, build: buildActions });
