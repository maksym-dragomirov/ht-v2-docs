import { bindComposer } from './composer.mjs'

const $ = selector => document.querySelector(selector)
const list = $('#tasks')
const empty = $('#empty')

$('#date').textContent = new Intl.DateTimeFormat('en-US', {
  weekday: 'long', month: 'short', day: 'numeric'
}).format(new Date())

async function api(url, method = 'GET', body) {
  const response = await fetch(url, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  })
  if (!response.ok) throw new Error('Task request failed')
  return response.json()
}

let tasks = []

function render() {
  const rows = tasks
  list.replaceChildren()
  for (const task of rows) {
    const row = document.createElement('li')
    const title = document.createElement('span')
    title.className = 'title'
    title.textContent = task.title
    const area = document.createElement('span')
    area.className = 'area ' + task.area
    area.textContent = task.area
    row.append(title, area)
    list.append(row)
  }
  empty.hidden = rows.length > 0
  empty.textContent = 'A clear page. Add your first task above.'

}

bindComposer(async input => {
  const task = await api('/api/tasks', 'POST', input)
  tasks.unshift(task)

  render()
})
try {
  tasks = await api('/api/tasks')
  render()
  $('#add').disabled = false
} catch {
  empty.textContent = 'Could not open your list. Reload to try again.'
}
