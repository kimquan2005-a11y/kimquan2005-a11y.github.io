#!/usr/bin/env node
/* AI Graphic Studio — static server zero-dependency cho dev/preview.
   Hỗ trợ Range request (video MP4 tua được), extensionless → .html, 404.html, header bảo mật. */
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const out = { dir: 'src', port: 4173, host: '127.0.0.1', quiet: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dir') out.dir = argv[++i] || out.dir;
    else if (arg === '--port') out.port = Number(argv[++i] || out.port);
    else if (arg === '--host') out.host = argv[++i] || out.host;
    else if (arg === '--quiet') out.quiet = true;
    else if (arg === '--help' || arg === '-h') {
      console.log('Cách dùng: node scripts/serve.mjs [--dir src|dist] [--port 4173] [--host 127.0.0.1] [--quiet]');
      process.exit(0);
    } else {
      console.error(`Tham số không hợp lệ: ${arg}`);
      process.exit(2);
    }
  }
  if (!Number.isInteger(out.port) || out.port < 0 || out.port > 65535) {
    console.error('--port phải là số nguyên 0–65535');
    process.exit(2);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const ROOT = path.resolve(PROJECT_ROOT, args.dir);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.md': 'text/markdown; charset=utf-8'
};

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cache-Control': 'no-store'
};

function contentType(filePath) {
  return MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...BASE_HEADERS, ...headers });
  res.end(body);
}

async function statSafe(filePath) {
  try {
    return await fsp.stat(filePath);
  } catch {
    return null;
  }
}

async function resolveRequest(pathname) {
  const rel = pathname.replace(/^\/+/, '');
  const candidate = path.resolve(ROOT, rel);
  if (candidate !== ROOT && !candidate.startsWith(ROOT + path.sep)) return null;

  const hasTrailingSlash = pathname.endsWith('/');
  const info = await statSafe(candidate);

  if (info && info.isDirectory()) {
    // /thu-muc → /thu-muc/ để đường dẫn tương đối trong trang hoạt động đúng
    if (!hasTrailingSlash) return { directoryRedirect: pathname + '/' };
    const indexPath = path.join(candidate, 'index.html');
    const indexInfo = await statSafe(indexPath);
    if (indexInfo && indexInfo.isFile()) return { filePath: indexPath, stat: indexInfo };
    return null;
  }
  if (info && info.isFile()) return { filePath: candidate, stat: info };

  if (!path.extname(candidate)) {
    const htmlPath = candidate + '.html';
    const htmlInfo = await statSafe(htmlPath);
    if (htmlInfo && htmlInfo.isFile()) return { filePath: htmlPath, stat: htmlInfo };
  }
  return null;
}

function parseRange(header, size) {
  if (!header || typeof header !== 'string') return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return { invalid: true };
  const [, startRaw, endRaw] = match;
  if (startRaw === '' && endRaw === '') return { invalid: true };
  let start;
  let end;
  if (startRaw === '') {
    const suffix = Number(endRaw);
    if (!Number.isFinite(suffix) || suffix <= 0) return { invalid: true };
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(startRaw);
    end = endRaw === '' ? size - 1 : Math.min(Number(endRaw), size - 1);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return { invalid: true };
  }
  return { start, end };
}

async function serveFile(req, res, filePath, stat) {
  const type = contentType(filePath);
  const range = parseRange(req.headers.range, stat.size);
  if (range && range.invalid) {
    send(res, 416, '', { 'Content-Range': `bytes */${stat.size}`, 'Accept-Ranges': 'bytes' });
    return 416;
  }

  const headers = {
    'Content-Type': type,
    'Accept-Ranges': 'bytes'
  };

  if (range) {
    const chunkSize = range.end - range.start + 1;
    headers['Content-Range'] = `bytes ${range.start}-${range.end}/${stat.size}`;
    headers['Content-Length'] = String(chunkSize);
    res.writeHead(206, { ...BASE_HEADERS, ...headers });
    if (req.method === 'HEAD') {
      res.end();
      return 206;
    }
    await new Promise((resolve, reject) => {
      const stream = fs.createReadStream(filePath, { start: range.start, end: range.end });
      stream.on('error', reject);
      stream.on('end', resolve);
      res.on('close', resolve);
      stream.pipe(res);
    });
    return 206;
  }

  headers['Content-Length'] = String(stat.size);
  res.writeHead(200, { ...BASE_HEADERS, ...headers });
  if (req.method === 'HEAD') {
    res.end();
    return 200;
  }
  await new Promise((resolve, reject) => {
    const stream = fs.createReadStream(filePath);
    stream.on('error', reject);
    stream.on('end', resolve);
    res.on('close', resolve);
    stream.pipe(res);
  });
  return 200;
}

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  let status = 500;
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      status = 405;
      send(res, 405, 'Phương thức không được hỗ trợ.', { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      status = 400;
      send(res, 400, 'Đường dẫn không hợp lệ.', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }
    if (pathname.includes('\0')) {
      status = 400;
      send(res, 400, 'Đường dẫn không hợp lệ.', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }

    const result = await resolveRequest(pathname);
    if (result && result.directoryRedirect) {
      status = 301;
      send(res, 301, '', { Location: encodeURI(result.directoryRedirect) });
      return;
    }

    if (!result) {
      const notFoundPath = path.join(ROOT, '404.html');
      const notFoundInfo = await fsp.stat(notFoundPath).catch(() => null);
      status = 404;
      if (notFoundInfo && notFoundInfo.isFile()) {
        const body = await fsp.readFile(notFoundPath);
        send(res, 404, req.method === 'HEAD' ? '' : body, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': String(body.length)
        });
      } else {
        send(res, 404, 'Không tìm thấy trang.', { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      return;
    }

    status = await serveFile(req, res, result.filePath, result.stat);
  } catch (err) {
    status = 500;
    if (!res.headersSent) {
      send(res, 500, 'Lỗi máy chủ nội bộ.', { 'Content-Type': 'text/plain; charset=utf-8' });
    } else {
      res.destroy();
    }
    if (!args.quiet) console.error('[serve] lỗi:', err.message);
  } finally {
    if (!args.quiet) {
      const ms = Date.now() - started;
      console.log(`[serve] ${req.method} ${req.url} → ${status} (${ms} ms)`);
    }
  }
});

async function main() {
  const rootInfo = await fsp.stat(ROOT).catch(() => null);
  if (!rootInfo || !rootInfo.isDirectory()) {
    console.error(`Không tìm thấy thư mục: ${ROOT}`);
    process.exit(1);
  }

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Cổng ${args.port} đang được sử dụng. Thử --port khác.`);
    } else {
      console.error('Lỗi server:', err.message);
    }
    process.exit(1);
  });

  server.listen(args.port, args.host, () => {
    const address = server.address();
    const shownHost = args.host === '0.0.0.0' || args.host === '::' ? 'localhost' : args.host;
    console.log(`[serve] AI Graphic Studio đang chạy tại http://${shownHost}:${address.port}/`);
    console.log(`[serve] Thư mục: ${path.relative(PROJECT_ROOT, ROOT) || '.'} (${ROOT})`);
    console.log('[serve] Nhấn Ctrl+C để dừng.');
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
