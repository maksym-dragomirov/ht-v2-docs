const form = document.querySelector('form');
const status = document.querySelector('output');
form.onsubmit = async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  const field = form.querySelector('input');
  const size = field.valueAsNumber;
  button.disabled = field.disabled = true;
  status.textContent = 'Checking…';
  try {
    const response = await fetch('/quote', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ size })
    });
    if (!response.ok) throw new Error();
    const { fits } = await response.json();
    status.textContent = fits ? 'Your group fits.' : 'Too many people. Try a smaller group.';
  } catch {
    status.textContent = 'Check unavailable. Please try again.';
  } finally {
    button.disabled = field.disabled = false;
  }
};
form.oninput = () => { status.textContent = ''; };
