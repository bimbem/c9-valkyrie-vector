import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import worker from './worker.ts';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

function loadLocalEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of ['.env', '.dev.vars']) {
    const p = path.join(ROOT_DIR, name);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const localVars = loadLocalEnv();
const port = Number(process.env.PORT || localVars.PORT || 4220);

const assetsBinding = {
  async fetch(req: Request): Promise<Response> {
    const u = new URL(req.url);
    const rel = u.pathname === '/' ? 'index.html' : u.pathname.replace(/^\/+/, '');
    const resolved = path.resolve(PUBLIC_DIR, rel);
    if (!resolved.startsWith(PUBLIC_DIR) || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      return new Response('Not Found', { status: 404 });
    }
    const ext = path.extname(resolved).toLowerCase();
    return new Response(fs.readFileSync(resolved), {
      status: 200,
      headers: { 'Content-Type': MIME[ext] || 'application/octet-stream' },
    });
  },
};

const server = http.createServer(async (req, res) => {
  const url = `http://127.0.0.1:${port}${req.url || '/'}`;
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(Buffer.from(c));
  const body =
    chunks.length > 0 && req.method !== 'GET' && req.method !== 'HEAD'
      ? Buffer.concat(chunks)
      : undefined;
  const webReq = new Request(url, {
    method: req.method || 'GET',
    headers: req.headers as Record<string, string>,
    body,
  });
  const webRes = await worker.fetch(webReq, { ...localVars, ASSETS: assetsBinding });
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
  const buf = Buffer.from(await webRes.arrayBuffer());
  res.end(buf);
});

server.listen(port, '127.0.0.1', () => {
  console.log(JSON.stringify({ event: 'dev_server_listening', url: `http://127.0.0.1:${port}` }));
});
