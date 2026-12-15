export function completion(task, update) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'tick'
  button.setAttribute('aria-pressed', String(task.done))
  button.setAttribute('aria-label', (task.done ? 'Reopen ' : 'Complete ') + task.title)
  button.textContent = task.done ? '\u2713' : ''
  button.addEventListener('click', async () => {
    button.disabled = true
    try {
      await update(task.id, { done: !task.done })
    } finally {
      button.disabled = false
    }
  })
  return button
}

export function meter(tasks) {
  const total = tasks.length
  const done = tasks.filter(task => task.done).length
  const percent = total === 0 ? 0 : Math.round((done / total) * 100)
  document.querySelector('#count').textContent = done + ' of ' + total + ' complete'
  document.querySelector('#meter').value = percent
}
