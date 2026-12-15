import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { capture } from './capture.mjs'
import { progress } from './progress.mjs'
import { focus } from './focus.mjs'

const host = '127.0.0.1:43283'
const assets = new Map(['index.html', 'style.css', 'client.mjs', 'composer.mjs', 'capture.mjs', 'completion.mjs', 'stars.mjs'].map(name => [
  name === 'index.html' ? '/' : '/' + name,
  { type: name.endsWith('.mjs') ? 'text/javascript' : name.endsWith('css') ? 'text/css' : 'text/html',
    body: readFileSync(new URL(name, import.meta.url)) }
]))
const sessions = new Map()
function tasksFor(req, res) {
  const now = Date.now()
  for (const [id, entry] of sessions) if (now >= entry.expires) sessions.delete(id)
  let id = req.headers.cookie?.match(/(?:^|; *)daymark=([a-f0-9-]{36})(?:;|$)/)?.[1]
  if (!sessions.has(id)) {
    if (sessions.size >= 256) return null
    id = randomUUID()
    res.setHeader('Set-Cookie', 'daymark=' + id + '; HttpOnly; SameSite=Strict; Path=/')
    sessions.set(id, { tasks: [] })
  }
  const session = sessions.get(id)
  session.expires = now + 60 * 60 * 1000
  return session.tasks
}

async function body(req) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') return null
  let bytes = 0
  const chunks = []
  for await (const chunk of req) {
    bytes += chunk.length
    if (bytes > 4096) return null
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()) } catch { return null }
}

createServer(async (req, res) => {
  const json = (code, data) => {
    res.writeHead(code, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(data))
  }
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)) {
    return json(403, { error: 'Forbidden' })
  }
  const asset = assets.get(req.url)
  if (asset && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': asset.type + '; charset=utf-8' })
    return res.end(asset.body)
  }
  if (!req.url.startsWith('/api/tasks')) return json(404, { error: 'Not found' })
  const invalid = () => json(400, { error: 'Invalid task' })
  try {
    const tasks = tasksFor(req, res)
    if (!tasks) return json(503, { error: 'Session limit' })
    if (req.url === '/api/tasks') {
      if (req.method === 'GET') return json(200, tasks)
      if (req.method === 'POST') {
        const input = capture(await body(req))
        if (!input) return invalid()
        if (tasks.length >= 100) return json(409, { error: 'List full' })
        const task = { id: randomUUID(), ...input, done: false, starred: false }
        tasks.unshift(task)
        return json(201, task)
      }
    }
    const match = req.url.match(/^\/api\/tasks\/([a-f0-9-]{36})$/)
    if (match && req.method === 'PATCH') {
      const input = await body(req)
      const index = tasks.findIndex(task => task.id === match[1])
      if (index < 0) return json(404, { error: 'Not found' })
      const changed = progress(tasks[index], input) ?? focus(tasks[index], input)
      if (!changed) return invalid()
      tasks[index] = changed
      return json(200, changed)
    }
    return json(404, { error: 'Not found' })
  } catch {
    return invalid()
  }
}).listen(43283, '127.0.0.1')
