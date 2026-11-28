import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const DEFAULT_PORT = Number(process.env.PORT) || 3000;
const SHOULD_OPEN = !process.argv.includes('--no-open') && process.env.NO_OPEN !== '1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.csv': 'text/csv; charset=utf-8',
};

/**
 * Resolve a URL pathname safely inside PUBLIC_DIR, supporting `/` and clean
 * extensionless routes like `/dashboard` -> `/dashboard.html`.
 */
function resolvePublicFile(reqPathname) {
  let cleanPath = '/';
  try {
    cleanPath = decodeURIComponent(reqPathname || '/');
  } catch {
    return null;
  }

  const relative = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const candidate = path.resolve(PUBLIC_DIR, relative);

  if (candidate !== PUBLIC_DIR && !candidate.startsWith(PUBLIC_DIR + path.sep)) {
    return null;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  if (!path.extname(candidate)) {
    const withHtml = candidate + '.html';
    if (
      withHtml.startsWith(PUBLIC_DIR + path.sep) &&
      fs.existsSync(withHtml) &&
      fs.statSync(withHtml).isFile()
    ) {
      return withHtml;
    }
  }

  return null;
}

/**
 * Open the running URL in the user's default browser without blocking startup.
 */
function openBrowser(url) {
  const cmd =
    process.platform === 'win32'
      ? `cmd /c start "" "${url}"`
      : process.platform === 'darwin'
      ? `open "${url}"`
      : `xdg-open "${url}"`;

  exec(cmd, () => {});
}

function createAppServer() {
  return http.createServer((req, res) => {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');

    if (parsedUrl.pathname === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, service: 'circulca', uptimeSec: Math.round(process.uptime()) }));
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const filePath = resolvePublicFile(parsedUrl.pathname);
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType });
      if (req.method === 'HEAD') {
        res.end();
      } else {
        res.end(data);
      }
    });
  });
}

function listenWithFallback(port) {
  const server = createAppServer();

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && !process.env.PORT && port < DEFAULT_PORT + 10) {
      listenWithFallback(port + 1);
      return;
    }
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });

  server.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${port}`;
    console.log('');
    console.log('  CircuLCA Platform running');
    console.log(`  Local:     ${url}`);
    console.log(`  Login:     ${url}/login.html`);
    console.log(`  Dashboard: ${url}/dashboard.html`);
    console.log('  Press Ctrl+C to stop.');
    console.log('');

    if (SHOULD_OPEN) {
      openBrowser(url);
    }
  });

  function shutdown() {
    server.close(() => process.exit(0));
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

listenWithFallback(DEFAULT_PORT);
