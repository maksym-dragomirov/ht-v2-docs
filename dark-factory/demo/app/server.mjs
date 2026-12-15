import { env } from 'node:process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { quote } from './rule.mjs';

const page = readFileSync(new URL('./index.html', import.meta.url));
const client = readFileSync(new URL('./client.mjs', import.meta.url));
createServer(async (req, res) => {
  function send(status, type, body) {
    res.writeHead(status, {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'",
      'Cache-Control': 'no-store'
    });
    res.end(body);
  }
  if (req.method === 'GET' && req.url === '/') return send(200, 'text/html', page);
  if (req.method === 'GET' && req.url === '/client.mjs') return send(200, 'text/javascript', client);
  if (req.method !== 'POST' || req.url !== '/quote') return send(404, 'text/plain', 'Missing');
  const reject = () => send(400, 'application/json', '{"error":"Invalid group"}');
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return reject();
  try {
    let data = '';
    for await (const chunk of req) {
      data += chunk;
      if (data.length > 512) return reject();
    }
    const result = quote(JSON.parse(data));
    if (result.error) return reject();
    send(200, 'application/json', JSON.stringify(result));
  } catch {
    reject();
  }
}).listen(43179, env.DEMO_CONTAINER === '1' ? '0.0.0.0' : '127.0.0.1');
