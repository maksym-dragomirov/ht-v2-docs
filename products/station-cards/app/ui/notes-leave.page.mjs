import { h, ApiError, clear } from './dom.mjs';
import { banner, breadcrumb } from './common.mjs';
import { canOpen } from './router.mjs';

export const page = {
  id: 'note-leave',
  route: '/cards/:code/note',
  perm: 'PERM-05',
  section: 'note',
  nav: null,
  title: 'Leave a note',
  async render(ctx) {
    const code = ctx.params.code;
    const info = await ctx.api('/api/notes/offer/' + encodeURIComponent(code));
    const notice = h('div');
    const errorSlot = h('div');
    const text = h('textarea', { rows: 4, testid: 'field-text' });
    const submit = h('button', { type: 'submit', testid: 'leave-note' }, 'Leave a note');
    const privacy = 'No name. The note keeps only the card and the month: no shift, no time, nothing about who wrote it. '
      + (info.responsible ? 'Only the ' + info.responsible + ' reads it, to fix the card.' : 'Nobody reads it: no responsible is assigned.');
    let busy = false;
    const onSubmit = async event => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      submit.disabled = true;
      clear(notice);
      clear(errorSlot);
      try {
        await ctx.api('/api/cards/' + encodeURIComponent(code) + '/notes', { method: 'POST', body: { text: text.value } });
        text.value = '';
        notice.replaceChildren(banner('ok', null, 'Note left. Thank you.'));
      } catch (error) {
        const message = error instanceof ApiError ? error.message : 'Something went wrong';
        errorSlot.replaceChildren(h('div', { role: 'alert', testid: 'form-error-text' }, message));
      } finally {
        busy = false;
        submit.disabled = false;
      }
    };
    const form = h('form', { testid: 'note-form', onsubmit: onSubmit },
      h('p', { testid: 'note-privacy' }, privacy),
      h('label', null, 'What happened, or nearly happened', text),
      errorSlot,
      submit);
    const back = canOpen('#/cards/' + code)
      ? h('a', { href: '#/cards/' + code, testid: 'link-back-card' }, 'Back to the card')
      : null;
    ctx.el.append(
      breadcrumb([['Halls', '#/halls'], [info.hall, '#/halls/' + info.hallId], [info.station, '#/stations/' + info.stationId], [info.code, '#/cards/' + info.code], ['Leave a note']]),
      h('h1', { testid: 'note-card-title' }, info.code + ' · ' + info.title),
      notice,
      info.offered ? form : h('div', { testid: 'note-not-offered' }, info.reason),
      back);
  }
};
