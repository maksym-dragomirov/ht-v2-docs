// Reusable loopback harness. A pair of modules registers one operation and its form.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';

const origin = 'http://127.0.0.1:43284';
const files = await readdir('app');
const actions = new Map();
for (const file of files) {
  const match = /^([a-z]+)-ui\.mjs$/.exec(file);
  if (!match) continue;
  const slug = match[1];
  const { run } = await import('./' + slug + '.mjs');
  if (typeof run !== 'function') throw Error('Missing run for ' + slug);
  actions.set(slug, run);
}

export function start() {
  const server = createServer(async (req, res) => {
    res.setHeader('content-security-policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'");
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('cache-control', 'no-store');
    function send(status, value, type = 'application/json') {
      res.writeHead(status, { 'content-type': type + '; charset=utf-8' });
      res.end(type === 'application/json' ? JSON.stringify(value) : value);
    }
    const match = /^\/(api\/)?([a-z]+)(-ui\.mjs)?$/.exec(req.url);
    const slug = match?.[2];
    try {
      if (req.headers.host !== new URL(origin).host ||
          (req.headers.origin && req.headers.origin !== origin)) return send(403, null);
      if (req.method === 'GET') {
        if (req.url === '/') return send(200, [...actions.keys()]);
        if (req.url === '/shell.mjs') return send(200, await readFile('app/shell.mjs'), 'text/javascript');
        if (actions.has(slug) && !match[1]) {
          if (match[3]) return send(200, await readFile('app/' + slug + '-ui.mjs'), 'text/javascript');
          return send(200, await readFile('app/index.html'), 'text/html');
        }
      }
      if (req.method !== 'POST' || !actions.has(slug) || !match[1] || match[3]) return send(404, null);
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415, null);
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 1024) return send(413, null);
        chunks.push(chunk);
      }
      let input;
      try { input = JSON.parse(Buffer.concat(chunks).toString()); }
      catch { return send(400, { error: 'Invalid input' }); }
      const value = actions.get(slug)(input);
      if (value === null) return send(400, { error: 'Invalid input' });
      return send(200, { value });
    } catch {
      return send(500, null);
    }
  });
  return server.listen(43284, '127.0.0.1');
}

if (import.meta.main) start();
