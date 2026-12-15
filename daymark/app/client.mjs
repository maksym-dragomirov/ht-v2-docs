import { bindComposer } from './composer.mjs'
import { completion, meter } from './completion.mjs'
import { star, visible } from './stars.mjs'
const $ = selector => document.querySelector(selector)
const list = $('#tasks')
const empty = $('#empty')
const error = $('#error')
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
async function update(id, change) {
  error.textContent = ''
  try {
    const changed = await api('/api/tasks/' + id, 'PATCH', change)
    const index = tasks.findIndex(task => task.id === id)
    if (index >= 0) tasks[index] = { ...tasks[index], ...change, id: changed.id }
    render()
  } catch {
    error.textContent = 'Could not update. Reload your list and try again.'
  }
}
let focused = false
$('#all').onclick = () => { focused = false; render() }
$('#focus').onclick = () => { focused = true; render() }

function render() {
  const rows = visible(tasks, focused)
  list.replaceChildren()
  for (const task of rows) {
    const row = document.createElement('li')
    const title = document.createElement('span')
    title.className = 'title'
    title.textContent = task.title
    const area = document.createElement('span')
    area.className = 'area ' + task.area
    area.textContent = task.area
    row.append(completion(task, update), title, area, star(task, update))
    list.append(row)
  }
  empty.hidden = rows.length > 0
  empty.textContent = focused ? 'Star a task to see it here.' : 'A clear page. Add your first task above.'
  meter(tasks)
  $('#all').setAttribute('aria-pressed', String(!focused))
  $('#focus').setAttribute('aria-pressed', String(focused))
}

bindComposer(async input => {
  const task = await api('/api/tasks', 'POST', input)
  tasks.unshift(task)
  focused = false
  render()
})
try {
  tasks = await api('/api/tasks')
  render()
  $('#add').disabled = false
} catch {
  empty.textContent = 'Could not open your list. Reload to try again.'
}
