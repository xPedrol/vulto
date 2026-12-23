// Servidor local: node servidor.mjs [porta]
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const raiz = path.dirname(fileURLToPath(import.meta.url)), porta = +process.argv[2] || 5191;
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.gz': 'application/octet-stream' };
http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(raiz, u.endsWith('/') ? u + 'index.html' : u);
  if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('404'); }
  r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(porta, '127.0.0.1', () => console.log('http://localhost:' + porta));
