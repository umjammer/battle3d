// Zero-dependency static server (localhost only).
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('.', import.meta.url));
const models = process.env.MODELS_DIR || join(root, 'models'); // user-supplied machines
const port = Number(process.env.PORT || 8123);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };

http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') p = '/index.html';
    if (p === '/models.json') { const l = await readdir(models).catch(() => []); res.writeHead(200, { 'content-type': types['.json'], 'cache-control': 'no-cache' }); return res.end(JSON.stringify(l)); }
    const base = p.startsWith('/models/') ? normalize(models + sep) : root, file = normalize(join(base, base === root ? p : p.slice(8)));
    if (!file.startsWith(base) || file.split(sep).includes('.git')) throw new Error('forbidden');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(port, '127.0.0.1', () => {
  const url = `http://localhost:${port}/`;
  console.log(`RUSTWAKE  ->  ${url}`);
  if (process.argv.includes('--open') && process.platform === 'darwin')
    spawn('open', ['-a', 'Google Chrome', url]).on('exit', c => { if (c) spawn('open', [url]); });
});
