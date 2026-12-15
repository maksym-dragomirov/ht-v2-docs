export function star(task, update) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'star'
  button.setAttribute('aria-pressed', String(task.starred))
  button.setAttribute('aria-label', (task.starred ? 'Unstar ' : 'Star ') + task.title)
  button.textContent = task.starred ? '\u2605' : '\u2606'
  button.addEventListener('click', async () => {
    button.disabled = true
    try {
      await update(task.id, { starred: !task.starred })
    } finally {
      button.disabled = false
    }
  })
  return button
}

export function visible(tasks, focused) {
  return tasks.filter(task => !focused || task.starred)
}
