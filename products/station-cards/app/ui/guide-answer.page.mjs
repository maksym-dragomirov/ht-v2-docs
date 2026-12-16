import { h, mount, api, errorBox, ApiError } from './dom.mjs';
import { breadcrumb } from './common.mjs';

let generation = 0;
const KIND = { machine: 'Machine translation', corrected: 'Corrected translation' };
const STATE = { open: 'Open', closed: 'Closed', printed: 'Printed' };
const msgOf = e => (e instanceof ApiError && e.status === 403 ? 'You cannot do this as the current role.' : e?.message ?? 'Something went wrong');
const notice = (kind, message, testid) => h('div', { class: `note n-${kind}`, role: 'status', testid }, message);

function draw(ctx, { base, stationId, questionId }, meta, q, handsText, notices) {
  const gen = generation;
  let handMode = false;
  const others = meta.languages.filter(l => l.code !== 'en').map(({ code, label }) => {
    const t = q.translations[code];
    const el = h('textarea', { id: `field-answer-${code}`, testid: `field-answer-${code}`, placeholder: 'Translation to come', value: t.answer ?? '', 'data-following': t.kind === 'machine' ? 'true' : 'false', 'aria-describedby': `help-${code}`, oninput: () => { handMode = false; el.setAttribute('data-following', 'false'); } });
    return { code, label, el, kind: t.kind };
  });
  const en = h('textarea', { id: 'field-answer-en', testid: 'field-answer-en', value: q.answer ?? '', oninput: () => {
    handMode = false;
    for (const o of others) if (o.el.getAttribute('data-following') === 'true') o.el.value = en.value.trim();
  } });
  const handsBtn = h('button', { type: 'button', testid: 'answer-hands', onclick: () => {
    handMode = true;
    en.value = handsText.en;
    for (const o of others) { o.el.value = handsText.translations[o.code]; o.el.setAttribute('data-following', 'true'); }
  } }, 'The veteran shows this');
  const role = h('select', { id: 'field-role', testid: 'field-role' }, meta.roles.map(r => h('option', { value: r, selected: r === meta.defaultRole }, r)));
  const readBack = h('input', { type: 'checkbox', id: 'field-readback', testid: 'field-readback' });
  const formError = h('div', { class: 'note n-err', role: 'alert', testid: 'form-error-answer', hidden: true });
  const saveBtn = h('button', { type: 'submit', testid: 'save-answer' }, 'Save the answer');
  let saving = false;
  const save = async () => {
    if (saving) return;
    saving = true; saveBtn.disabled = true; formError.hidden = true; formError.textContent = '';
    const body = { readBack: readBack.checked, role: role.value, hands: handMode };
    if (!handMode) {
      body.answer = en.value;
      body.translations = Object.fromEntries(others.filter(o => o.el.getAttribute('data-following') === 'false').map(o => [o.code, { answer: o.el.value }]));
    }
    try {
      const res = await api(`${base}/questions/${questionId}/answer`, { method: 'POST', body });
      if (gen !== generation) return;
      const saved = [notice('ok', res.message, 'banner-saved')];
      if (res.reprintWarning) saved.push(notice('warn', 'The sheet is already in the binder. Print it again and replace it.', 'banner-reprint'));
      saved.push(h('a', { href: `#/stations/${stationId}/guide`, testid: 'back-to-guide' }, 'Back to the guide'));
      draw(ctx, { base, stationId, questionId }, meta, res.question, handsText, saved);
    } catch (e) {
      if (gen !== generation) return;
      formError.textContent = msgOf(e); formError.hidden = false; saving = false; saveBtn.disabled = false;
    }
  };
  mount(ctx.el,
    breadcrumb([['Halls', '#/halls'], [meta.station.hall, `#/halls/${meta.station.hallId}`], [meta.station.name, `#/stations/${stationId}/guide`], ['Answer']]),
    h('h1', { testid: 'answer-question' }, q.question),
    h('p', null, h('span', { class: 'chip', testid: 'answer-state' }, STATE[q.state]), ' ', h('span', { class: 'chip', testid: 'answer-topic' }, q.topic)),
    q.state === 'printed' ? h('p', { class: 'note', testid: 'note-printed' }, 'The sheet is already in the binder. Changing the answer returns the question to "Closed". The sheet must be reprinted and replaced in the binder.') : null,
    notices,
    h('form', { onsubmit: e => { e.preventDefault(); save(); } },
      h('label', { for: 'field-answer-en' }, 'Answer in English'), en,
      others.map(o => [
        h('label', { for: `field-answer-${o.code}` }, `Answer in ${o.label}`), o.el,
        h('span', { class: 'chip', testid: `kind-${o.code}` }, KIND[o.kind]),
        h('p', { id: `help-${o.code}`, class: 'help' }, `Machine translation of the English: for now a copy of the English. Correct it if someone who reads ${o.label} and knows the station checks it. If you change the English, check this again.`),
      ]),
      handsBtn,
      h('label', { for: 'field-role' }, 'Which veteran checked it (role, no name)'), role,
      h('p', null, readBack, ' ', h('label', { for: 'field-readback' }, 'I read the answer back to the veteran, and the veteran confirmed it')),
      formError,
      h('p', null, saveBtn, ' ', h('a', { href: `#/stations/${stationId}/guide`, testid: 'cancel-answer' }, 'Cancel'))));
}

export const page = {
  id: 'guide-answer',
  route: '/stations/:stationId/guide/questions/:questionId',
  title: 'Answer',
  nav: null,
  perm: 'PERM-01',
  async render(ctx) {
    const gen = ++generation;
    const { stationId, questionId } = ctx.params;
    const base = `/api/stations/${stationId}/guide`;
    mount(ctx.el, h('p', { testid: 'loading' }, 'Loading...'));
    let meta, q, handsText;
    try {
      [meta, { question: q }, handsText] = await Promise.all([api(`${base}/meta`), api(`${base}/questions/${questionId}`), api(`${base}/hands`)]);
    } catch (e) {
      if (gen === generation) mount(ctx.el, errorBox(e));
      return;
    }
    if (gen === generation) draw(ctx, { base, stationId, questionId }, meta, q, handsText, []);
  },
};
