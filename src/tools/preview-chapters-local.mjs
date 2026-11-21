import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const publicRoot = fileURLToPath(new URL('../../out/chapters/', import.meta.url));
const testRoot = fileURLToPath(new URL('../../out/chapters-local/', import.meta.url));
const host = '127.0.0.1';
const port = Number(process.argv[2] ?? 5180);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const url = new URL(request.url, `http://${host}`);
    if (url.pathname === '/test') {
      response.writeHead(302, { Location: '/test/' + url.search }).end();
      return;
    }
    const test = url.pathname.startsWith('/test/');
    const root = test ? testRoot : publicRoot;
    const pathname = decodeURIComponent(url.pathname.slice(test ? '/test/'.length : 1));
    const path = resolve(root, pathname || 'index.html');
    const withinRoot = relative(root, path);
    if (isAbsolute(withinRoot) || withinRoot === '..' || withinRoot.startsWith('..' + sep)) {
      response.writeHead(404).end();
      return;
    }
    const info = await stat(path);
    if (!info.isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': types[extname(path)] ?? 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(path).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});

server.listen(port, host, () => {
  console.log(`로컬 미리보기 http://${host}:${port}/ · 테스트 http://${host}:${port}/test`);
});
