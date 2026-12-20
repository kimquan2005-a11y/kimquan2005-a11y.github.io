#!/usr/bin/env node
/* AI Graphic Studio — build tĩnh: copy src → dist, kiểm tra link/asset nội bộ,
   và chỉ khi có SITE_URL mới sinh canonical, og:url, og:image tuyệt đối, sitemap.xml + robots Sitemap.
   Không bao giờ bịa domain khi chưa có SITE_URL. */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const errors = [];
const notes = [];

function rel(p) {
  return path.relative(ROOT, p).split(path.sep).join('/');
}

async function walk(dir, base = dir, out = []) {
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}

function readSiteUrl() {
  const raw = (process.env.SITE_URL || '').trim();
  if (!raw) return '';
  let url;
  try {
    url = new URL(raw);
  } catch {
    errors.push(`SITE_URL không phải URL hợp lệ: ${raw}`);
    return '';
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    errors.push(`SITE_URL phải dùng http:// hoặc https://: ${raw}`);
    return '';
  }
  if (url.search || url.hash) {
    errors.push(`SITE_URL không được chứa query hoặc hash: ${raw}`);
    return '';
  }
  return raw.replace(/\/+$/, '');
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function escapeXml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ---------- 1. Copy src → dist ---------- */

await fsp.rm(DIST, { recursive: true, force: true });
await fsp.mkdir(DIST, { recursive: true });
await fsp.cp(SRC, DIST, { recursive: true });
let files = await walk(DIST);
console.log(`[build] Đã copy ${files.length} tệp từ src/ sang dist/.`);

/* ---------- 2. SITE_URL (tùy chọn) ---------- */

const siteUrl = readSiteUrl();
const SITEMAP_PAGES = [
  { file: 'index.html', path: '', priority: '1.0' },
  { file: 'studio.html', path: 'studio.html', priority: '0.9' },
  { file: 'kho.html', path: 'kho.html', priority: '0.8' },
  { file: 'mau.html', path: 'mau.html', priority: '0.9' },
  { file: 'quy-trinh.html', path: 'quy-trinh.html', priority: '0.8' },
  { file: 'brief.html', path: 'brief.html', priority: '0.8' }
];

if (siteUrl) {
  for (const file of files.filter((f) => f.endsWith('.html') && f !== '404.html')) {
    const full = path.join(DIST, file);
    let html = await fsp.readFile(full, 'utf8');
    const relUrl = file === 'index.html' ? '' : file;
    const pageUrl = `${siteUrl}/${relUrl}`;

    if (!/rel="canonical"/.test(html)) {
      const inject = `  <link rel="canonical" href="${pageUrl}">\n  <meta property="og:url" content="${pageUrl}">\n</head>`;
      html = html.replace('</head>', () => inject);
    }
    html = html.replaceAll('content="assets/img/og-cover.jpg"', () => `content="${siteUrl}/assets/img/og-cover.jpg"`);
    await fsp.writeFile(full, html, 'utf8');
  }

  const today = new Date().toISOString().slice(0, 10);
  const urls = SITEMAP_PAGES
    .filter((page) => files.includes(page.file))
    .map((page) => {
      const loc = `${siteUrl}/${page.path}`;
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${page.priority}</priority>\n  </url>`;
    })
    .join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  await fsp.writeFile(path.join(DIST, 'sitemap.xml'), sitemap, 'utf8');

  const robotsPath = path.join(DIST, 'robots.txt');
  if (fs.existsSync(robotsPath)) {
    let robots = await fsp.readFile(robotsPath, 'utf8');
    if (!/^Sitemap:/m.test(robots)) {
      robots = robots.trimEnd() + `\nSitemap: ${siteUrl}/sitemap.xml\n`;
      await fsp.writeFile(robotsPath, robots, 'utf8');
    }
  }
  notes.push(`SITE_URL=${siteUrl} → đã chèn canonical, og:url, og:image tuyệt đối và sinh sitemap.xml (${SITEMAP_PAGES.length} trang).`);
} else {
  notes.push('SITE_URL chưa đặt → bỏ qua canonical, og:url tuyệt đối và sitemap.xml (không bịa domain).');
}

files = await walk(DIST);

/* ---------- 3. Kiểm tra liên kết / tài nguyên nội bộ ---------- */

const htmlCache = new Map();
function readHtmlCached(filePath) {
  if (!htmlCache.has(filePath)) htmlCache.set(filePath, fs.readFileSync(filePath, 'utf8'));
  return htmlCache.get(filePath);
}

function resolveLocal(cleanPath, fromDir, currentFile) {
  if (cleanPath === '') return currentFile;
  let target = cleanPath.startsWith('/')
    ? path.join(DIST, cleanPath)
    : path.resolve(fromDir, cleanPath);
  if (target !== DIST && !target.startsWith(DIST + path.sep)) return null;
  if (!fs.existsSync(target)) {
    if (!path.extname(target) && fs.existsSync(target + '.html')) return target + '.html';
    return null;
  }
  const st = fs.statSync(target);
  if (st.isDirectory()) {
    const index = path.join(target, 'index.html');
    return fs.existsSync(index) ? index : null;
  }
  return st.isFile() ? target : null;
}

const EXTERNAL_RE = /^(?:https?:|mailto:|tel:|data:)/i;
const ATTR_RE = /\b(href|src|poster)="([^"]*)"/g;
let checkedRefs = 0;
let htmlPages = 0;

for (const file of files.filter((f) => f.endsWith('.html'))) {
  htmlPages += 1;
  const full = path.join(DIST, file);
  const html = await fsp.readFile(full, 'utf8');
  const fromDir = path.dirname(full);

  if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${file}: thiếu hoặc rỗng <title>.`);
  if (/\{\{|\}\}/.test(html)) errors.push(`${file}: còn dấu placeholder template {{ }}.`);
  if (/lorem ipsum/i.test(html)) errors.push(`${file}: còn văn bản giữ chỗ “lorem ipsum”.`);

  let match;
  ATTR_RE.lastIndex = 0;
  while ((match = ATTR_RE.exec(html)) !== null) {
    const attr = match[1];
    const raw = match[2].trim();
    if (raw === '') {
      errors.push(`${file}: thuộc tính ${attr} rỗng.`);
      continue;
    }
    if (EXTERNAL_RE.test(raw)) continue;
    if (raw.startsWith('//')) {
      errors.push(`${file}: ${attr}="${raw}" dùng URL không scheme — không cho phép tài nguyên ngoài.`);
      continue;
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw) && !raw.startsWith('#')) {
      errors.push(`${file}: ${attr}="${raw}" có scheme lạ.`);
      continue;
    }

    checkedRefs += 1;
    const hashIndex = raw.indexOf('#');
    const fragment = hashIndex >= 0 ? raw.slice(hashIndex + 1) : '';
    let withoutHash = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
    const qIndex = withoutHash.indexOf('?');
    if (qIndex >= 0) withoutHash = withoutHash.slice(0, qIndex);

    let cleanPath = withoutHash;
    try {
      cleanPath = decodeURIComponent(withoutHash);
    } catch {
      errors.push(`${file}: ${attr}="${raw}" mã hóa URL không hợp lệ.`);
      continue;
    }

    const target = resolveLocal(cleanPath, fromDir, full);
    if (!target) {
      errors.push(`${file}: ${attr}="${raw}" trỏ tới tệp không tồn tại trong dist/.`);
      continue;
    }
    if (fragment) {
      let frag = fragment;
      try {
        frag = decodeURIComponent(fragment);
      } catch {
        /* giữ nguyên */
      }
      if (target.endsWith('.html')) {
        const targetHtml = readHtmlCached(target);
        const hasFragment =
          targetHtml.includes(`id="${frag}"`) || targetHtml.includes(`id='${frag}'`) || targetHtml.includes(`name="${frag}"`);
        if (!hasFragment) {
          errors.push(`${file}: ${attr}="${raw}" — không tìm thấy id="${frag}" trong ${rel(target)}.`);
        }
      }
    }
  }
}

/* Tài nguyên nhắc trong CSS (font self-host, ảnh nền nếu có) */
const CSS_URL_RE = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
let cssChecked = 0;
for (const file of files.filter((f) => f.endsWith('.css'))) {
  const full = path.join(DIST, file);
  const css = await fsp.readFile(full, 'utf8');
  let m;
  CSS_URL_RE.lastIndex = 0;
  while ((m = CSS_URL_RE.exec(css)) !== null) {
    const raw = m[2].trim();
    if (!raw || raw.startsWith('data:') || EXTERNAL_RE.test(raw) || raw.startsWith('#')) continue;
    cssChecked += 1;
    const clean = raw.split('#')[0].split('?')[0];
    const target = path.resolve(path.dirname(full), clean);
    if (!target.startsWith(DIST + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
      errors.push(`${file}: url(${raw}) trỏ tới tệp không tồn tại trong dist/.`);
    }
  }
}

/* Kiểm tra tệp bắt buộc */
for (const required of ['index.html', 'studio.html', 'kho.html', 'mau.html', 'quy-trinh.html', 'brief.html', '404.html', 'robots.txt']) {
  if (!files.includes(required)) errors.push(`Thiếu tệp bắt buộc trong dist/: ${required}`);
}

/* Kiểm tra Kho sản phẩm: manifest thật, tệp & ảnh xem trước tồn tại, kích thước khớp */
{
  const manifestPath = path.join(DIST, 'kho', 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    errors.push('Thiếu kho/manifest.json trong dist/ (Kho sản phẩm cần manifest thật).');
  } else {
    let manifest = null;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch (err) {
      errors.push(`kho/manifest.json không phải JSON hợp lệ: ${err.message}`);
    }
    if (manifest) {
      if (manifest.version !== 1) errors.push('kho/manifest.json: version phải là 1.');
      if (!Array.isArray(manifest.items) || manifest.items.length === 0) {
        errors.push('kho/manifest.json: items phải là mảng không rỗng.');
      } else {
        const ids = new Set();
        const referenced = new Set();
        manifest.items.forEach((item, index) => {
          const at = `kho/manifest.json items[${index}]`;
          if (!item || typeof item !== 'object') {
            errors.push(`${at}: không phải object.`);
            return;
          }
          if (typeof item.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/i.test(item.id)) errors.push(`${at}: id không hợp lệ (${item.id}).`);
          else if (ids.has(item.id)) errors.push(`${at}: id trùng (${item.id}).`);
          else ids.add(item.id);
          if (typeof item.title !== 'string' || !item.title.trim()) errors.push(`${at}: thiếu title.`);
          if (!['poster', 'infographic', 'slides'].includes(item.type)) errors.push(`${at}: type không hợp lệ (${item.type}).`);
          const ext = { PNG: 'png', PDF: 'pdf', PPTX: 'pptx' }[item.format];
          if (!ext) {
            errors.push(`${at}: format không hợp lệ (${item.format}).`);
            return;
          }
          if (typeof item.file !== 'string' || !/^files\/[a-z0-9][a-z0-9._-]*$/i.test(item.file) || !item.file.toLowerCase().endsWith(`.${ext}`)) {
            errors.push(`${at}: file phải là files/<tên>.<${ext}> (nhận ${item.file}).`);
          } else {
            const filePath = path.join(DIST, 'kho', item.file);
            if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
              errors.push(`${at}: không tìm thấy tệp kho/${item.file} trong dist/.`);
            } else {
              referenced.add(item.file);
              const actual = fs.statSync(filePath).size;
              if (item.bytes !== actual) errors.push(`${at}: bytes=${item.bytes} nhưng tệp thật ${actual} B.`);
            }
          }
          if (item.thumb != null && item.thumb !== '') {
            if (typeof item.thumb !== 'string' || !/^thumbs\/[a-z0-9][a-z0-9._-]*\.(jpe?g|png|webp)$/i.test(item.thumb)) {
              errors.push(`${at}: thumb không hợp lệ (${item.thumb}).`);
            } else if (!fs.existsSync(path.join(DIST, 'kho', item.thumb))) {
              errors.push(`${at}: không tìm thấy ảnh xem trước kho/${item.thumb} trong dist/.`);
            }
          }
          if (!Number.isInteger(item.width) || item.width <= 0 || !Number.isInteger(item.height) || item.height <= 0) {
            errors.push(`${at}: width/height phải là số nguyên dương.`);
          }
          if (item.pages != null && (!Number.isInteger(item.pages) || item.pages <= 0)) errors.push(`${at}: pages không hợp lệ.`);
        });
        const onDisk = files.filter((f) => f.startsWith('kho/files/'));
        for (const relFile of onDisk) {
          const key = relFile.slice('kho/'.length);
          if (!referenced.has(key)) errors.push(`kho/files có tệp thừa không nằm trong manifest: ${relFile}`);
        }
      }
    }
  }
}

/* Không cho lọt tệp nguồn nhạy cảm / node_modules vào dist */
for (const file of files) {
  if (/(^|\/)\.env|node_modules|\.map$|\.mjs$/.test(file)) {
    errors.push(`dist/ chứa tệp không nên bàn giao: ${file}`);
  }
}

/* ---------- 4. Báo cáo ---------- */

let totalSize = 0;
const byExt = new Map();
const largest = [];
for (const file of files) {
  const stat = fs.statSync(path.join(DIST, file));
  totalSize += stat.size;
  const ext = path.extname(file).toLowerCase() || '(không đuôi)';
  const entry = byExt.get(ext) || { count: 0, size: 0 };
  entry.count += 1;
  entry.size += stat.size;
  byExt.set(ext, entry);
  largest.push({ file, size: stat.size });
}
largest.sort((a, b) => b.size - a.size);

console.log(`[build] Kiểm tra nội bộ: ${htmlPages} trang HTML, ${checkedRefs} tham chiếu href/src/poster, ${cssChecked} url() trong CSS.`);
for (const note of notes) console.log(`[build] ${note}`);

if (errors.length) {
  console.error(`\n[build] THẤT BẠI — ${errors.length} lỗi:`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(`[build] Hoàn tất: ${files.length} tệp · ${formatBytes(totalSize)} trong dist/`);
console.log('[build] Phân loại:');
for (const [ext, entry] of [...byExt.entries()].sort((a, b) => b[1].size - a[1].size)) {
  console.log(`  ${ext.padEnd(12)} ${String(entry.count).padStart(3)} tệp  ${formatBytes(entry.size)}`);
}
console.log('[build] 5 tệp lớn nhất:');
for (const item of largest.slice(0, 5)) {
  console.log(`  ${item.file} — ${formatBytes(item.size)}`);
}
console.log('[build] Không có lỗi liên kết nội bộ. Sẵn sàng xem bằng: npm run preview');
