import { breadcrumb, banner } from './common.mjs';
import { mount, errorBox } from './dom.mjs';
import { newQuestionPanel } from './guide-ask-parts.mjs';

const STATE = { open: 'Open', closed: 'Closed', printed: 'Printed' };
const GROUPS = [
  ['open', 'group-open', 'Open: waiting for the veteran'],
  ['closed', 'group-closed', 'Closed: answered, to be printed'],
  ['printed', 'group-printed', 'Printed: in the binder'],
];

export const page = {
  id: 'guide',
  route: '/stations/:stationId/guide',
  title: 'Station guide',
  nav: null,
  perm: 'PERM-01',
  async render(ctx) {
    const { h, api, el, params } = ctx;
    const id = params.stationId;
    const st = { q: '', lang: 'en', seq: 0, data: null, panel: null, tabs: [] };
    const top = h('div');
    const search = h('input', { id: 'field-search', type: 'search', testid: 'field-search', oninput: () => { st.q = search.value; load(); } });
    const bannerSlot = h('div');
    const listArea = h('div', { testid: 'guide-list' });
    const panelSlot = h('div');
    const footerSlot = h('div');
    mount(el, top, h('div', null, h('label', { for: 'field-search' }, 'What the newcomer asks (words from the question or the answer)'), search), bannerSlot, listArea, panelSlot, footerSlot);

    const syncTabs = () => st.tabs.forEach(t => t.el.setAttribute('aria-selected', String(t.code === st.lang)));
    const pick = q => {
      if (st.lang === 'en') return { question: q.question, answer: q.answer };
      return q.translations[st.lang] ?? { question: q.question, answer: q.answer };
    };
    async function repeat(questionId, button) {
      button.disabled = true;
      try {
        const res = await api(`/api/stations/${id}/guide/questions/${questionId}/repeat`, { method: 'POST' });
        mount(bannerSlot, banner('ok', 'Counted', res.message, 'banner-repeat'));
      } catch (error) {
        mount(bannerSlot, errorBox(error, 'error-repeat'));
      } finally {
        button.disabled = false;
      }
    }
    const row = q => {
      const t = pick(q);
      const n = q.id;
      const by = q.checkedByRole ? ` · checked by the ${q.checkedByRole}${q.checkedAt ? `, ${q.checkedAt.slice(0, 10)}` : ''}` : '';
      return h('li', { testid: `question-row-${n}` },
        h('p', { testid: `question-text-${n}` }, t.question),
        h('span', { class: 'badge', testid: `question-state-${n}` }, STATE[q.state]),
        h('p', { testid: `question-meta-${n}` }, `${q.topic}${by}`),
        t.answer ? h('p', { testid: `question-answer-${n}` }, t.answer) : null,
        h('p', null,
          q.state === 'printed' ? h('button', { type: 'button', testid: `repeat-${n}`, onclick: e => repeat(n, e.currentTarget) }, 'Already in the binder: show the sheet') : null,
          q.state === 'closed' ? h('a', { href: `#/stations/${id}/guide/print?question=${n}`, testid: `print-question-${n}` }, 'Print the sheet and contents') : null,
          h('a', { href: `#/stations/${id}/guide/questions/${n}`, testid: `answer-link-${n}` }, q.state === 'open' ? `Enter the veteran's answer` : 'Change the answer')));
    };

    function draw() {
      const d = st.data;
      const none = st.q.trim() !== '' && d.questions.length === 0;
      if (none) st.panel.setText(st.q.trim());
      mount(listArea,
        none ? h('p', { testid: 'search-none', role: 'status' }, 'Not in the binder. Write the new question down below.') : null,
        GROUPS.map(([state, testid, label]) => {
          const rows = d.questions.filter(q => q.state === state);
          return h('section', null, h('h2', { testid }, `${label} (${d.counts[state]})`),
            rows.length ? h('ul', null, rows.map(q => row(q))) : h('p', null, 'None.'));
        }));
      const printAll = d.binderCount > 0
        ? h('a', { class: 'button', href: `#/stations/${id}/guide/print`, testid: 'print-binder' }, 'Print the whole binder')
        : h('button', { type: 'button', disabled: true, testid: 'print-binder' }, 'Print the whole binder');
      mount(footerSlot, h('a', { href: `#/stations/${id}/guide/review`, testid: 'link-guide-review' }, 'January binder review'), ' ', printAll);
    }

    function build(d) {
      const { station, languages } = d;
      st.tabs = languages.map(l => ({ code: l.code, el: h('button', { type: 'button', role: 'tab', testid: `guide-lang-${l.code}`, onclick: () => { st.lang = l.code; syncTabs(); draw(); } }, l.label) }));
      st.panel = newQuestionPanel({ meta: d, onRecorded: () => load() });
      mount(top,
        breadcrumb([['Halls', '#/halls'], [station.hall, `#/halls/${station.hallId}`], [station.name, `#/stations/${station.id}`], ['Station guide']]),
        h('h1', { testid: 'guide-title' }, `Station guide: ${station.name}`),
        banner('info', 'The station guide: one binder per station', `Kept by the hall's responsible (one person per shift). A newcomer looks in the binder first, then goes to the responsible. The responsible searches for the question here. If a question is not in the binder, the responsible writes it down and takes it to the veteran in a batch at the end of the shift, or at once if the newcomer is standing without work. Who asked, when and on which shift is not recorded. Station languages: ${languages.map(l => l.label).join(', ')}.`, 'guide-note'),
        h('div', { role: 'tablist' }, st.tabs.map(t => t.el)));
      mount(panelSlot, st.panel.el);
      syncTabs();
    }

    async function load() {
      const seq = ++st.seq;
      let data;
      try {
        data = await api(`/api/stations/${id}/guide?q=${encodeURIComponent(st.q)}`);
      } catch (error) {
        if (!st.data && (error.status === 403 || error.status === 404)) throw error;
        if (seq === st.seq) mount(listArea, errorBox(error, 'error-guide'));
        return;
      }
      if (seq !== st.seq) return;
      if (!st.data) build(data);
      st.data = data;
      draw();
    }
    await load();
  },
};
