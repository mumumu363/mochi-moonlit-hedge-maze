// A tiny static server for game/ (Node 22, standard library only), so
// the maze can be played locally without a build step:
//   node serve.ts        then open http://localhost:8080
// It serves only files under game/ and refuses any path outside it.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const port = 8080;
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const path = normalize(join(root, rel));
  if (!path.startsWith(root + sep) && path !== root) {
    response.writeHead(403).end('outside the garden');
    return;
  }
  try {
    const stat = statSync(path);
    if (!stat.isFile()) throw new Error('not a file');
    response.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream' });
    createReadStream(path).pipe(response);
  } catch {
    response.writeHead(404).end('no such path in the hedge');
  }
}).listen(port, () => {
  console.log(`Mochi and the Moonlit Hedge Maze at http://localhost:${port}`);
});
