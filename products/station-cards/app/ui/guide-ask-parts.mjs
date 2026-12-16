import { h, api, mount } from './dom.mjs';
import { banner } from './common.mjs';

export function newQuestionPanel({ meta, text = '', onRecorded = () => {} }) {
  const areas = [];
  const fields = [];
  let busy = false;
  const failure = h('div', { class: 'note n-err', role: 'alert', testid: 'form-error-question', hidden: true });
  const done = h('div');
  const submit = h('button', { type: 'submit', testid: 'record-question', disabled: true }, 'Record the question');
  const refresh = () => { submit.disabled = busy || !areas.some(({ area }) => area.value.trim() !== ''); };
  for (const lang of meta.languages) {
    const id = `question-${lang.code}`;
    const en = lang.code === 'en';
    const area = h('textarea', {
      id, testid: `field-question-${lang.code}`, rows: 3, 'aria-describedby': 'question-hint',
      'data-auto': en ? '1' : '0', value: en ? text : '',
      oninput: () => { if (en) area.setAttribute('data-auto', '0'); refresh(); },
    });
    areas.push({ code: lang.code, area });
    fields.push(h('div', null, h('label', { for: id }, `Question in ${lang.label}`), area));
  }
  const topic = h('select', { id: 'question-topic', testid: 'field-topic' },
    meta.topics.map(name => h('option', { value: name }, name)));
  async function record(event) {
    event.preventDefault();
    if (busy) return;
    const texts = {};
    for (const { code, area } of areas) {
      if (area.value.trim() !== '') texts[code] = area.value.trim();
    }
    busy = true;
    failure.hidden = true;
    mount(done);
    refresh();
    let response;
    try {
      response = await api(`/api/stations/${meta.station.id}/guide/questions`, { method: 'POST', body: { topic: topic.value, texts } });
    } catch (error) {
      mount(failure, error.message);
      failure.hidden = false;
      busy = false;
      refresh();
      return;
    }
    busy = false;
    for (const { area } of areas) area.value = '';
    refresh();
    mount(done, banner('ok', 'Question recorded', response.message, 'banner-recorded'));
    onRecorded(response);
  }
  function setText(value) {
    const english = areas.find(({ code }) => code === 'en')?.area;
    if (!english || (english.value.trim() !== '' && english.getAttribute('data-auto') !== '1')) return;
    english.value = value;
    english.setAttribute('data-auto', '1');
    refresh();
  }
  const el = h('section', null,
    done,
    h('form', { testid: 'new-question-form', onsubmit: record },
      h('h2', null, 'New question'),
      h('div', null, h('label', { for: 'question-topic' }, 'Topic'), topic),
      fields,
      h('p', { id: 'question-hint' }, 'Write the question in English, with no name, shift or time. Add it in another language of the station if the newcomer asked it in that language.'),
      submit,
      failure));
  refresh();
  return { el, setText };
}
