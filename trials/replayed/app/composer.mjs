export function bindComposer(add) {
  const form = document.querySelector('#composer')
  const title = document.querySelector('#title')
  const area = document.querySelector('#area')
  const button = document.querySelector('#add')
  const error = document.querySelector('#error')
  let pending = false

  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (pending) return
    const text = title.value.trim()
    if (text.length < 1 || text.length > 80) {
      error.textContent = 'Enter 1\u201380 characters.'
      return
    }
    pending = true
    button.disabled = true
    try {
      await add({ title: text, area: area.value })
      title.value = ''
      error.textContent = ''
      title.focus()
    } catch {
      error.textContent = 'Could not save. Try again.'
    } finally {
      pending = false
      button.disabled = false
    }
  })
}
