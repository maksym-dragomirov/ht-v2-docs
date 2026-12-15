const path = window.location.pathname;
const { fields, payload, summary } = await import(path + '-ui.mjs');
const form = document.querySelector('form');
const submit = form.querySelector('button');
const result = document.querySelector('output');
const group = form.querySelector('fieldset');
fields(group);
submit.disabled = false;
form.addEventListener('input', () => { result.textContent = ''; });
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  submit.disabled = true;
  result.textContent = 'Calculating…';
  try {
    const body = JSON.stringify(payload(new FormData(form)));
    group.disabled = true;
    const response = await fetch('/api' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body
    });
    result.textContent = response.ok ? summary((await response.json()).value) : 'Invalid input';
  } catch {
    result.textContent = 'Try again';
  } finally {
    group.disabled = submit.disabled = false;
  }
});
