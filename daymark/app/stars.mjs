export function star(task, update) {
  const starred = task.starred === true;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'star';
  button.textContent = starred ? '★' : '☆';
  button.setAttribute('aria-pressed', String(starred));
  button.setAttribute('aria-label', (starred ? 'Unstar ' : 'Star ') + task.title);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await update(task.id, { starred: !starred });
    } finally {
      button.disabled = false;
    }
  });
  return button;
}

export function visible(tasks, focused) {
  return focused ? tasks.filter((task) => task.starred === true) : [...tasks];
}
