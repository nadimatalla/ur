// Serves the exported web app with the same rewrites as vercel.json.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const [dir, port] = process.argv.slice(2);
const root = path.resolve(dir);
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
};

const toFile = (pathname) => {
  if (pathname === '/') return 'index.html';
  if (pathname.startsWith('/match/')) return 'match/[id].html';
  return path.extname(pathname) ? pathname : `${pathname}.html`;
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = path.join(root, toFile(decodeURIComponent(pathname)));
  try {
    if (!file.startsWith(root + path.sep)) throw new Error('Outside the served folder');
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(Number(port), '127.0.0.1');
