import { h, api } from './dom.mjs';
import { banner, breadcrumb, scroll } from './common.mjs';

const label = s => s.charAt(0).toUpperCase() + s.slice(1);
const FIELDS = [
  ['changed', 'What changed at the station this season?'],
  ['missing', 'What was missing from the binder?'],
  ['wrong', 'What in the binder is no longer true?'],
];

export const page = {
  id: 'guide-review',
  route: '/stations/:stationId/guide/review',
  title: 'January binder review',
  nav: null,
  perm: 'PERM-01',
  async render(ctx) {
    const sid = ctx.params.stationId;
    const base = `/api/stations/${encodeURIComponent(sid)}/guide`;
    const live = () => ctx.el.isConnected;
    ctx.el.replaceChildren(h('p', { role: 'status' }, 'Loading the review…'));
    let data;
    try {
      data = await api(`${base}/review`);
    } catch (err) {
      if (err.status === 403) throw err; // the shell shows 'Not available'
      ctx.el.replaceChildren(h('div', { class: 'note n-err', role: 'alert', testid: 'review-error' }, err.message));
      return;
    }
    if (!live()) return;
    const { station, season, talk, binderCount, rows } = data;

    // Talk form: the DOM keeps the typed text on refusal (the form is never rebuilt on error).
    const inputs = {};
    const fieldEls = FIELDS.map(([key, text]) => {
      inputs[key] = h('textarea', { testid: `field-${key}`, value: talk?.[key] ?? '' });
      return h('label', null, text, inputs[key]);
    });
    const formError = h('div', { class: 'note n-err', role: 'alert', testid: 'form-error-talk' });
    const talkSlot = h('div', null);
    const saveBtn = h('button', { type: 'submit', testid: 'save-talk' }, 'Save the talk');
    const talkForm = h('form', {
      testid: 'talk-form',
      onsubmit: async e => {
        e.preventDefault();
        saveBtn.disabled = true;
        formError.textContent = '';
        try {
          const body = Object.fromEntries(FIELDS.map(([key]) => [key, inputs[key].value]));
          const res = await api(`${base}/review/talk`, { method: 'PUT', body });
          if (live()) talkSlot.replaceChildren(banner('ok', res.message, null, 'banner-talk'));
        } catch (err) {
          if (live()) formError.textContent = err.message;
        } finally {
          saveBtn.disabled = false;
        }
      },
    }, h('h2', { testid: 'review-season' }, `Talk with the veteran, season ${season}`),
      h('p', null, 'The responsible writes down what the veteran says. No names.'),
      ...fieldEls, formError, saveBtn);

    // Sheets: each row owns its action cell; 'remove' needs a second press before DELETE.
    const bannerReview = h('div', null);
    const empty = h('p', { testid: 'review-empty' }, 'The binder is empty.');
    const tbody = h('tbody', null);
    const table = h('table', { testid: 'review-table' },
      h('caption', null, 'Sheets in the binder'),
      h('thead', null, h('tr', null, h('th', null, 'Question'), h('th', null, 'Checked'), h('th', null, 'Action'))),
      tbody);
    const box = h('div', null, rows.length ? scroll(table) : empty);
    let remaining = rows.length;

    const sheetConfirm = async (q, btn, checked) => {
      btn.disabled = true;
      try {
        const res = await api(`${base}/questions/${q.id}/confirm`, { method: 'POST' });
        if (!live()) return;
        checked.textContent = res.question.checkedAt;
        bannerReview.replaceChildren(banner('ok', res.message, null, 'banner-review'));
      } catch (err) {
        if (live()) bannerReview.replaceChildren(banner('err', err.message, null, 'banner-review'));
      } finally {
        btn.disabled = false;
      }
    };

    const removeSheet = async (q, cell, yes) => {
      yes.disabled = true;
      try {
        const res = await api(`${base}/questions/${q.id}?confirm=yes`, { method: 'DELETE' });
        if (!live()) return;
        cell.parentElement.remove();
        remaining -= 1;
        if (remaining === 0) box.replaceChildren(empty);
        bannerReview.replaceChildren(banner('ok', res.message, null, 'banner-review'));
      } catch (err) {
        if (live()) {
          yes.disabled = false;
          bannerReview.replaceChildren(banner('err', err.message, null, 'banner-review'));
        }
      }
    };

    const actions = (q, checked, cell) => {
      const items = [];
      if (q.state !== 'open') {
        const btn = h('button', { testid: `confirm-${q.id}`, onclick: () => sheetConfirm(q, btn, checked) }, 'Confirmed');
        items.push(btn, h('a', { testid: `correct-${q.id}`, href: `#/stations/${sid}/guide/questions/${q.id}` }, 'Correct'));
      }
      items.push(h('button', { testid: `remove-${q.id}`, onclick: () => askRemove(q, checked, cell) }, 'Remove'));
      cell.replaceChildren(...items);
    };

    const askRemove = (q, checked, cell) => {
      const yes = h('button', { testid: `remove-yes-${q.id}`, onclick: () => removeSheet(q, cell, yes) }, 'Remove for good');
      const no = h('button', { testid: `remove-no-${q.id}`, onclick: () => actions(q, checked, cell) }, 'No');
      cell.replaceChildren(yes, no);
    };

    const rowFor = q => {
      const checked = h('span', { testid: `review-checked-${q.id}` }, q.checkedAt ?? '—');
      const cell = h('td', null);
      actions(q, checked, cell);
      return h('tr', { testid: `review-row-${q.id}` },
        h('td', null, h('div', null, q.question),
          h('small', null, `${q.topic} · `, h('span', { testid: `review-state-${q.id}` }, label(q.state)))),
        h('td', null, checked),
        cell);
    };
    for (const q of rows) tbody.append(rowFor(q));

    const print = binderCount > 0
      ? h('a', { class: 'button', href: `#/stations/${sid}/guide/print`, testid: 'print-binder' }, 'Print the whole binder')
      : h('button', { disabled: true, testid: 'print-binder' }, 'Print the whole binder');

    ctx.el.replaceChildren(
      breadcrumb([['Halls', '#/halls'], [station.hall, `#/halls/${station.hallId}`], [station.name, `#/stations/${sid}/guide`], ['January review']]),
      h('h1', { testid: 'review-title' }, `January binder review: ${station.name}`),
      h('div', { class: 'note', testid: 'review-note' },
        h('strong', null, 'January: two days at the station'),
        h('p', null, 'The responsible reads the binder aloud, and the veteran says what is true. The veteran writes nothing. Each sheet is confirmed, corrected or removed. Then the binder is printed again.')),
      talkForm, talkSlot, box, bannerReview,
      print,
      h('a', { href: `#/stations/${sid}/guide`, testid: 'back-to-guide' }, 'Back to the guide'));
  },
};
