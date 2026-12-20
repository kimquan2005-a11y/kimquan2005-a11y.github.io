#!/usr/bin/env node
/* AI Graphic Studio — bộ kiểm thử chức năng thật (Playwright + Google Chrome).
   Chạy: npm test            (mặc định kiểm trên dist/ nếu đã build, ngược lại src/)
         npm test -- --dir src
   Kết quả ghi ra docs/evidence/test-results.json. Mọi kiểm tra đều chạy trên site thật qua HTTP local. */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { startServer, scrollThrough, assert, PROJECT_ROOT } from './helpers.mjs';

const argv = process.argv.slice(2);
const dirArgIndex = argv.indexOf('--dir');
const DIR = dirArgIndex >= 0 ? argv[dirArgIndex + 1] : (fs.existsSync(path.join(PROJECT_ROOT, 'dist', 'index.html')) ? 'dist' : 'src');
const PORT = 4317;
const BASE = `http://127.0.0.1:${PORT}`;
const EVIDENCE_DIR = path.join(PROJECT_ROOT, 'docs', 'evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

const MAIN_PAGES = ['index.html', 'mau.html', 'quy-trinh.html', 'brief.html', 'studio.html'];
const results = [];
let currentGroup = 'Khác';
const startedAt = Date.now();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function section(name) {
  currentGroup = name;
  console.log(`\n■ ${name}`);
}

async function check(id, name, fn) {
  try {
    const detail = await fn();
    results.push({ id, group: currentGroup, name, ok: true, detail: detail == null ? '' : String(detail) });
    console.log(`  ✓ ${id} ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (error) {
    results.push({ id, group: currentGroup, name, ok: false, detail: error.message });
    console.log(`  ✗ ${id} ${name}\n      → ${error.message}`);
  }
}

function watch(page, { allow = [], allowConsole = [] } = {}) {
  const issues = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      const text = msg.text();
      if (allowConsole.some((re) => re.test(text))) return;
      issues.push(`console.${msg.type()}: ${text.slice(0, 240)}`);
    }
  });
  page.on('pageerror', (err) => issues.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => {
    const failure = req.failure() ? req.failure().errorText : '';
    issues.push(`requestfailed: ${req.url()} (${failure})`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      const url = res.url();
      if (allow.some((re) => re.test(url))) return;
      issues.push(`http ${res.status()}: ${url}`);
    }
  });
  return issues;
}

async function withContext(browser, options, fn) {
  const context = await browser.newContext(options);
  try {
    return await fn(context);
  } finally {
    await context.close();
  }
}

async function withPage(context, fn) {
  const page = await context.newPage();
  try {
    return await fn(page);
  } finally {
    await page.close();
  }
}

async function collectFacts(page) {
  return page.evaluate(() => {
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const focusableSel = 'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';
    const focusables = Array.from(document.querySelectorAll(focusableSel)).filter((el) => el.getClientRects().length > 0 || el.classList.contains('skip-link'));
    const skip = document.querySelector('a.skip-link');
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    return {
      lang: document.documentElement.lang,
      title: norm(document.title),
      description: ((document.querySelector('meta[name="description"]') || {}).content || '').trim(),
      robots: ((document.querySelector('meta[name="robots"]') || {}).content || '').trim(),
      canonical: canonicalEl ? canonicalEl.getAttribute('href') : null,
      h1s: Array.from(document.querySelectorAll('h1')).map((h) => norm(h.textContent)),
      headings: Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((h) => ({ level: Number(h.tagName[1]), text: norm(h.textContent).slice(0, 70) })),
      hasMain: Boolean(document.querySelector('main#main')),
      headerCount: document.querySelectorAll('header.site-header').length,
      footerCount: document.querySelectorAll('footer.site-footer').length,
      labelledNavs: document.querySelectorAll('nav[aria-label]').length,
      skipHref: skip ? skip.getAttribute('href') : null,
      skipIsFirst: Boolean(skip && focusables[0] === skip),
      current: Array.from(document.querySelectorAll('.site-nav .nav-link[aria-current="page"]')).map((a) => ({ href: a.getAttribute('href'), text: norm(a.textContent) })),
      images: Array.from(document.images).map((img) => ({
        src: img.getAttribute('src'),
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        widthAttr: img.getAttribute('width'),
        heightAttr: img.getAttribute('height'),
        alt: img.getAttribute('alt'),
        loading: img.getAttribute('loading'),
        hidden: Boolean(img.closest('[hidden]'))
      })),
      anchors: Array.from(document.querySelectorAll('a')).map((a) => a.getAttribute('href')),
      errorActions: Array.from(document.querySelectorAll('.error-actions a')).map((a) => a.getAttribute('href')),
      buttons: Array.from(document.querySelectorAll('button')).map((b) => ({ type: b.getAttribute('type'), text: norm(b.textContent).slice(0, 40) })),
      jsonLd: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((s) => s.textContent),
      reveals: document.querySelectorAll('.reveal').length,
      revealsVisible: document.querySelectorAll('.reveal.is-visible').length,
      years: Array.from(document.querySelectorAll('[data-year]')).map((el) => el.textContent.trim()),
      text: norm(document.body.innerText)
    };
  });
}

function headingSkips(headings) {
  const bad = [];
  let prev = 0;
  for (const h of headings) {
    if (prev && h.level > prev + 1) bad.push(`h${prev} → h${h.level} tại “${h.text}”`);
    prev = h.level;
  }
  return bad;
}

/* =====================================================================
   NHÓM 1 — BUILD & SITE_URL
   ===================================================================== */
function runBuild(extraEnv = {}, removeEnv = []) {
  const env = { ...process.env, ...extraEnv };
  for (const key of removeEnv) delete env[key];
  return spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: PROJECT_ROOT, env, encoding: 'utf8' });
}

const browser = await chromium.launch({ channel: 'chrome' });
const browserVersion = browser.version();
let server = null;

try {
  if (DIR === 'dist') {
    section('1. Build & SITE_URL');
    const FAKE_SITE = 'https://vidu-kiem-thu.example';

    await check('G1', 'Build với SITE_URL: canonical, og:url, og:image tuyệt đối, sitemap, robots', async () => {
      const res = runBuild({ SITE_URL: FAKE_SITE });
      assert(res.status === 0, `build thoát mã ${res.status}: ${res.stderr || res.stdout}`);
      const dist = path.join(PROJECT_ROOT, 'dist');
      const expected = { 'index.html': `${FAKE_SITE}/`, 'mau.html': `${FAKE_SITE}/mau.html`, 'quy-trinh.html': `${FAKE_SITE}/quy-trinh.html`, 'brief.html': `${FAKE_SITE}/brief.html`, 'studio.html': `${FAKE_SITE}/studio.html` };
      for (const [file, pageUrl] of Object.entries(expected)) {
        const html = fs.readFileSync(path.join(dist, file), 'utf8');
        assert(html.includes(`<link rel="canonical" href="${pageUrl}">`), `${file}: thiếu canonical ${pageUrl}`);
        assert(html.includes(`<meta property="og:url" content="${pageUrl}">`), `${file}: thiếu og:url`);
        assert(html.includes(`content="${FAKE_SITE}/assets/img/og-cover.jpg"`), `${file}: og:image chưa tuyệt đối`);
        assert(!html.includes('content="assets/img/og-cover.jpg"'), `${file}: còn og:image tương đối`);
      }
      const html404 = fs.readFileSync(path.join(dist, '404.html'), 'utf8');
      assert(!html404.includes('rel="canonical"'), '404.html không được có canonical');
      assert(html404.includes('name="robots" content="noindex, follow"'), '404.html thiếu noindex');
      const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
      const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
      assert(locs.length === 5, `sitemap có ${locs.length} loc, cần 5`);
      for (const url of Object.values(expected)) assert(locs.includes(url), `sitemap thiếu ${url}`);
      assert(!sitemap.includes('404'), 'sitemap không được chứa 404');
      const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
      assert(robots.includes(`Sitemap: ${FAKE_SITE}/sitemap.xml`), 'robots.txt thiếu dòng Sitemap');
      return '5 canonical + 5 og:url + sitemap 5 URL + robots Sitemap; 404 giữ noindex';
    });

    await check('G2', 'Build từ chối SITE_URL không hợp lệ (không bịa domain)', async () => {
      const res = runBuild({ SITE_URL: 'khong-phai-url' });
      assert(res.status !== 0, 'build phải thoát mã khác 0');
      assert(/SITE_URL/.test(res.stderr + res.stdout), 'thông báo lỗi phải nêu SITE_URL');
      return `exit=${res.status}`;
    });

    await check('G3', 'Build không SITE_URL: không canonical, không sitemap, đủ 6 trang HTML + robots', async () => {
      const res = runBuild({}, ['SITE_URL']);
      assert(res.status === 0, `build thoát mã ${res.status}: ${res.stderr || res.stdout}`);
      const dist = path.join(PROJECT_ROOT, 'dist');
      for (const file of ['index.html', 'mau.html', 'quy-trinh.html', 'brief.html', 'studio.html']) {
        const html = fs.readFileSync(path.join(dist, file), 'utf8');
        assert(!html.includes('rel="canonical"'), `${file}: không được có canonical khi thiếu SITE_URL`);
        assert(!html.includes('og:url'), `${file}: không được có og:url khi thiếu SITE_URL`);
      }
      const htmlCount = fs.readdirSync(dist).filter((f) => f.endsWith('.html')).length;
      assert(htmlCount === 6, `dist có ${htmlCount} tệp HTML, cần 6 (5 trang + 404)`);
      assert(!fs.existsSync(path.join(dist, 'sitemap.xml')), 'không được sinh sitemap.xml khi thiếu SITE_URL');
      const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
      assert(!/^Sitemap:/m.test(robots), 'robots.txt không được có Sitemap khi thiếu SITE_URL');
      const fileCount = fs.readdirSync(dist, { recursive: true }).map(String).filter((rel) => {
        try { return fs.statSync(path.join(dist, rel)).isFile(); } catch { return false; }
      }).length;
      return `dist sạch: ${fileCount} tệp, 6 HTML, không canonical/sitemap`;
    });

    const clean = runBuild({}, ['SITE_URL']);
    if (clean.status !== 0) throw new Error(`Không thể build sạch trước khi test: ${clean.stderr}`);
  }

  server = await startServer({ dir: DIR, port: PORT });
  console.log(`\n[test] Server test: ${BASE} (thư mục ${DIR}) · Chrome ${browser.version()}`);

  /* =====================================================================
     NHÓM 2 — TĨNH: NỘI DUNG, SEO, LIÊN KẾT, NHÃN TRUNG THỰC
     ===================================================================== */
  section('2. Nội dung tĩnh, SEO, liên kết, nhãn trung thực');
  const factsByPage = {};
  const issuesByPage = {};
  let facts404 = null;
  const ctxRead = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await withPage(ctxRead, async (page) => {
    for (const file of MAIN_PAGES) {
      const issues = watch(page);
      await page.goto(`${BASE}/${file}`, { waitUntil: 'networkidle' });
      await scrollThrough(page);
      await page.waitForFunction(() => Array.from(document.images).every((img) => img.complete), null, { timeout: 20000 }).catch(() => {});
      factsByPage[file] = await collectFacts(page);
      issuesByPage[file] = issues.slice();
    }
  });

  await withPage(ctxRead, async (page) => {
    // Ảnh trong tab đang ẩn hợp lệ chưa tải; trang 404 trả HTTP 404 nên Chrome tự log console.error — bỏ qua đúng mẫu đó.
    const issues = watch(page, { allow: [/\/khong-ton-tai-kiem-thu$/], allowConsole: [/Failed to load resource: the server responded with a status of 404/] });
    const resp = await page.goto(`${BASE}/khong-ton-tai-kiem-thu`, { waitUntil: 'networkidle' });
    await scrollThrough(page);
    facts404 = { ...(await collectFacts(page)), status: resp.status(), issues };
  });
  await ctxRead.close();

  await check('A1', '5 trang: title + description duy nhất, lang=vi, đúng 1 h1', async () => {
    const titles = new Set();
    const descriptions = new Set();
    for (const file of MAIN_PAGES) {
      const f = factsByPage[file];
      assert(f, `${file}: không thu được dữ liệu`);
      assert(f.title.length > 10, `${file}: title quá ngắn`);
      assert(f.description.length > 40, `${file}: description quá ngắn`);
      titles.add(f.title);
      descriptions.add(f.description);
      assert(f.lang === 'vi', `${file}: lang=${f.lang}`);
      assert(f.h1s.length === 1, `${file}: có ${f.h1s.length} h1`);
      assert(f.h1s[0].length > 5, `${file}: h1 rỗng`);
    }
    assert(titles.size === 5, 'title bị trùng giữa các trang');
    assert(descriptions.size === 5, 'description bị trùng giữa các trang');
    return '5 title & 5 description khác nhau; 1 h1/trang';
  });

  await check('A2', 'Landmarks đủ, skip-link là focusable đầu tiên và trỏ tới #main', async () => {
    for (const file of MAIN_PAGES) {
      const f = factsByPage[file];
      assert(f.headerCount === 1 && f.footerCount === 1 && f.hasMain, `${file}: thiếu header/main/footer`);
      assert(f.labelledNavs >= 1, `${file}: nav thiếu aria-label`);
      assert(f.skipHref === '#main' && f.skipIsFirst, `${file}: skip-link không phải focusable đầu tiên hoặc sai href`);
    }
    return 'header + main#main + footer + skip-link #main';
  });

  await check('A3', 'aria-current="page" đúng trên nav từng trang', async () => {
    const expected = { 'index.html': 'index.html', 'mau.html': 'mau.html', 'quy-trinh.html': 'quy-trinh.html', 'brief.html': 'brief.html', 'studio.html': 'studio.html' };
    for (const file of MAIN_PAGES) {
      const cur = factsByPage[file].current;
      assert(cur.length === 1 && cur[0].href === expected[file], `${file}: aria-current = ${JSON.stringify(cur)}`);
    }
    return 'mỗi trang đúng 1 nav-link aria-current';
  });

  await check('A4', 'Không console error/warning, pageerror, requestfailed hay HTTP ≥ 400', async () => {
    for (const file of MAIN_PAGES) {
      assert(issuesByPage[file].length === 0, `${file}: ${issuesByPage[file].slice(0, 3).join(' | ')}`);
    }
    return '5/5 trang sạch (sau khi cuộn hết trang)';
  });

  await check('A5', 'Ảnh hiển thị tải đủ; mọi ảnh có width/height/alt; ảnh dưới màn hình dùng loading="lazy" (ảnh trong tab ẩn kiểm ở C2)', async () => {
    let total = 0;
    let lazy = 0;
    let deferred = 0;
    for (const file of MAIN_PAGES) {
      const imgs = factsByPage[file].images;
      total += imgs.length;
      for (const img of imgs) {
        assert(img.widthAttr && img.heightAttr, `${file}: ${img.src} thiếu width/height`);
        assert(img.alt && img.alt.trim().length > 0, `${file}: ${img.src} thiếu alt`);
        if (img.hidden) { deferred += 1; continue; }
        assert(img.complete && img.naturalWidth > 0, `${file}: ảnh vỡ ${img.src}`);
        if (img.loading === 'lazy') lazy += 1;
      }
    }
    assert(lazy >= 10, `chỉ có ${lazy} ảnh lazy — cần tối thiểu 10`);
    return `${total} ảnh (${lazy} lazy đã tải, ${deferred} trong tab ẩn chờ mở) đủ kích thước & alt`;
  });

  await check('A6', 'Cấp heading không nhảy bậc trên cả 5 trang', async () => {
    for (const file of MAIN_PAGES) {
      const bad = headingSkips(factsByPage[file].headings);
      assert(bad.length === 0, `${file}: ${bad.join('; ')}`);
    }
    return 'h1 → h2 → h3 hợp lệ';
  });

  await check('A7', 'JSON-LD hợp lệ trên cả 5 trang', async () => {
    let scripts = 0;
    for (const file of MAIN_PAGES) {
      const blocks = factsByPage[file].jsonLd;
      assert(blocks.length >= 1, `${file}: thiếu JSON-LD`);
      for (const raw of blocks) {
        const parsed = JSON.parse(raw);
        assert(parsed['@context'] === 'https://schema.org', `${file}: @context không phải schema.org`);
        scripts += 1;
      }
    }
    return `${scripts} khối JSON-LD parse thành công`;
  });

  await check('A8', 'Mọi liên kết/tài nguyên nội bộ đều tồn tại (kể cả #fragment)', async () => {
    const targets = new Map();
    const pageUrls = {};
    for (const file of MAIN_PAGES) pageUrls[file] = `${BASE}/${file}`;
    const collect = (anchors, baseUrl) => {
      for (const href of anchors) {
        if (!href) continue;
        const resolved = new URL(href, baseUrl);
        if (resolved.origin !== BASE) continue;
        if (!targets.has(resolved.href)) targets.set(resolved.href, []);
        targets.get(resolved.href).push(baseUrl);
      }
    };
    for (const file of MAIN_PAGES) collect(factsByPage[file].anchors, pageUrls[file]);
    collect(facts404.anchors, `${BASE}/404.html`);
    const htmlCache = new Map();
    async function getText(url) {
      if (!htmlCache.has(url)) htmlCache.set(url, await (await fetch(url)).text());
      return htmlCache.get(url);
    }
    const missing = [];
    for (const rawUrl of targets.keys()) {
      const url = new URL(rawUrl);
      const res = await fetch(url.origin + url.pathname);
      if (!res.ok) {
        missing.push(`${res.status} ${rawUrl}`);
        continue;
      }
      if (url.hash && url.hash.length > 1) {
        const frag = decodeURIComponent(url.hash.slice(1));
        const text = await getText(url.origin + url.pathname);
        if (!text.includes(`id="${frag}"`)) missing.push(`#${frag} không có trong ${url.pathname}`);
      }
    }
    assert(missing.length === 0, missing.slice(0, 6).join(' | '));
    return `${targets.size} URL nội bộ (kèm fragment) đều 200 & tồn tại đích`;
  });

  await check('A9', 'Không anchor chết (href rỗng/#), mọi button có type hợp lệ', async () => {
    for (const file of MAIN_PAGES) {
      const f = factsByPage[file];
      const dead = f.anchors.filter((h) => h == null || h.trim() === '' || h.trim() === '#');
      assert(dead.length === 0, `${file}: anchor chết ${JSON.stringify(dead.slice(0, 4))}`);
      const badButtons = f.buttons.filter((b) => !['button', 'submit', 'reset'].includes(b.type));
      assert(badButtons.length === 0, `${file}: button thiếu/sai type: ${JSON.stringify(badButtons.slice(0, 3))}`);
    }
    return 'không href="#"/rỗng; mọi button có type';
  });

  await check('A10', 'Nhãn trung thực: dự án mẫu / hư cấu / CC0; không mailto-tel, không placeholder', async () => {
    for (const file of MAIN_PAGES) {
      const f = factsByPage[file];
      for (const phrase of ['Dự án mẫu', 'hư cấu', 'CC0']) assert(f.text.includes(phrase), `${file}: thiếu nhãn “${phrase}”`);
      assert(!/lorem ipsum/i.test(f.text), `${file}: còn lorem ipsum`);
      assert(!/\{\{|\}\}/.test(f.text), `${file}: còn placeholder {{ }}`);
      const contacts = f.anchors.filter((h) => h && /^(mailto:|tel:)/i.test(h));
      assert(contacts.length === 0, `${file}: có liên hệ chưa xác nhận ${contacts.join(', ')}`);
    }
    return 'cả 5 trang dán nhãn mẫu/hư cấu/CC0; không bịa liên hệ';
  });

  await check('A11', 'Reveal khi cuộn: mọi .reveal trên 4 trang giới thiệu đều .is-visible sau khi cuộn hết trang (studio không dùng reveal)', async () => {
    let summary = [];
    for (const file of MAIN_PAGES) {
      const f = factsByPage[file];
      if (file === 'studio.html') {
        assert(f.reveals === 0, `studio.html: không nên phụ thuộc .reveal (${f.reveals} phần tử)`);
        summary.push('studio.html:0 reveal (nội dung luôn hiện)');
        continue;
      }
      assert(f.reveals > 0, `${file}: không có .reveal`);
      assert(f.revealsVisible === f.reveals, `${file}: ${f.revealsVisible}/${f.reveals} reveal hiển thị`);
      summary.push(`${file}:${f.reveals}/${f.reveals}`);
    }
    return summary.join(' · ');
  });

  await check('A12', '[data-year] hiển thị năm hiện tại', async () => {
    const year = String(new Date().getFullYear());
    for (const file of MAIN_PAGES) {
      const years = factsByPage[file].years;
      assert(years.length >= 1 && years.every((y) => y === year), `${file}: năm = ${JSON.stringify(years)}`);
    }
    return `năm ${year}`;
  });

  await check('A13', '404: HTTP 404, noindex, 3 lối thoát, không aria-current/canonical', async () => {
    assert(facts404.status === 404, `HTTP status = ${facts404.status}`);
    assert(facts404.title.includes('404'), `title = ${facts404.title}`);
    assert(facts404.robots.includes('noindex'), 'thiếu meta robots noindex');
    assert(facts404.h1s.length === 1, 'phải có đúng 1 h1');
    assert(facts404.current.length === 0, '404 không được có aria-current');
    assert(facts404.canonical === null, '404 không được có canonical');
    assert(facts404.skipIsFirst && facts404.hasMain, '404 thiếu skip-link/main');
    const outLinks = facts404.errorActions;
    assert(outLinks.length === 3 && JSON.stringify(outLinks) === JSON.stringify(['/index.html', '/mau.html', '/brief.html']), `3 lối thoát = ${JSON.stringify(outLinks)}`);
    assert(facts404.issues.length === 0, `404 có lỗi runtime: ${facts404.issues.join(' | ')}`);
    return 'status 404 · title · noindex · 3 CTA tuyệt đối · 0 lỗi runtime';
  });

  await check('A14', 'robots.txt phục vụ được và cho phép thu thập', async () => {
    const res = await fetch(`${BASE}/robots.txt`);
    assert(res.status === 200, `robots.txt status ${res.status}`);
    const text = await res.text();
    assert(text.includes('User-agent: *') && text.includes('Allow: /'), 'nội dung robots.txt không đúng');
    return 'User-agent: * / Allow: /';
  });

  /* =====================================================================
     NHÓM 3 — RESPONSIVE 320 / 375 / 768 / 1024 / 1440
     ===================================================================== */
  section('3. Responsive 320 → 1440');
  for (const width of [320, 375, 768, 1024, 1440]) {
    await check(`B${[320, 375, 768, 1024, 1440].indexOf(width) + 1}`, `Không tràn ngang ở ${width}px (5 trang, sau khi cuộn hết)`, async () => {
      return withContext(browser, { viewport: { width, height: width < 500 ? 740 : 900 } }, async (context) => {
        return withPage(context, async (page) => {
          const bad = [];
          for (const file of MAIN_PAGES) {
            await page.goto(`${BASE}/${file}`, { waitUntil: 'networkidle' });
            await scrollThrough(page);
            const info = await page.evaluate(() => ({
              sw: document.documentElement.scrollWidth,
              bw: document.body.scrollWidth,
              iw: window.innerWidth
            }));
            if (info.sw > info.iw + 1 || info.bw > info.iw + 1) bad.push(`${file}: scrollWidth ${info.sw}/${info.bw} > ${info.iw}`);
          }
          assert(bad.length === 0, bad.join(' | '));
          return `scrollWidth = innerWidth ở 5/5 trang`;
        });
      });
    });
  }

  await check('B6', '404 không tràn ngang ở 320px và 1440px', async () => {
    for (const width of [320, 1440]) {
      await withContext(browser, { viewport: { width, height: 900 } }, async (context) => {
        await withPage(context, async (page) => {
          await page.goto(`${BASE}/khong-ton-tai`, { waitUntil: 'networkidle' });
          const info = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
          assert(info.sw <= info.iw + 1, `@${width}: ${info.sw} > ${info.iw}`);
        });
      });
    }
    return '404 ổn định ở 2 biên';
  });

  await check('B7', 'Vùng chạm chính ≥ 44px ở 375px (nút, tab, filter, summary, ô nhập, label choice)', async () => {
    return withContext(browser, { viewport: { width: 375, height: 812 } }, async (context) => {
      return withPage(context, async (page) => {
        let measured = 0;
        const small = [];
        for (const file of MAIN_PAGES) {
          await page.goto(`${BASE}/${file}`, { waitUntil: 'networkidle' });
          const list = await page.evaluate(() => {
            const out = [];
            const selector = 'button, a.btn, .nav-link, .filter-btn, .cap-tab, summary, select, input:not([type=checkbox]), label.choice';
            document.querySelectorAll(selector).forEach((el) => {
              const rect = el.getBoundingClientRect();
              const style = getComputedStyle(el);
              if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) return;
              out.push({ w: rect.width, h: rect.height, label: `${el.tagName.toLowerCase()}#${el.id || ''}.${String(el.className || '').split(' ')[0]}` });
            });
            return out;
          });
          measured += list.length;
          for (const item of list) {
            if (item.h < 44 || item.w < 44) small.push(`${file} ${item.label} ${Math.round(item.w)}×${Math.round(item.h)}`);
          }
        }
        assert(small.length === 0, small.slice(0, 6).join(' | '));
        return `${measured} phần tử tương tác đều ≥ 44×44px`;
      });
    });
  });

  /* =====================================================================
     NHÓM 4 — TƯƠNG TÁC TRANG CHỦ
     ===================================================================== */
  section('4. Trang chủ: tabs, dải định dạng, FAQ, reveal, skip-link');
  await withContext(browser, { viewport: { width: 1440, height: 900 } }, async (context) => {
    const issues = [];
    await check('C1', '7 tab năng lực: ARIA khớp panel, mặc định chỉ tab 1 & panel 1 mở', async () => {
      return withPage(context, async (page) => {
        const localIssues = watch(page);
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        const data = await page.evaluate(() => {
          const tabs = Array.from(document.querySelectorAll('[role="tablist"] [role="tab"]'));
          const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
          return {
            tabs: tabs.map((t) => ({ id: t.id, controls: t.getAttribute('aria-controls'), selected: t.getAttribute('aria-selected'), tabIndex: t.tabIndex })),
            panels: panels.map((p) => ({ id: p.id, labelledby: p.getAttribute('aria-labelledby'), hidden: p.hidden })),
            visiblePanels: panels.filter((p) => !p.hidden).map((p) => p.id)
          };
        });
        assert(data.tabs.length === 7 && data.panels.length === 7, `tabs=${data.tabs.length} panels=${data.panels.length}`);
        data.tabs.forEach((t, i) => {
          assert(t.controls === data.panels[i].id, `tab ${t.id}: aria-controls lệch`);
          assert(data.panels[i].labelledby === t.id, `panel ${data.panels[i].id}: aria-labelledby lệch`);
          assert(t.selected === (i === 0 ? 'true' : 'false'), `tab ${t.id}: aria-selected sai`);
          assert(t.tabIndex === (i === 0 ? 0 : -1), `tab ${t.id}: tabindex sai`);
        });
        assert(JSON.stringify(data.visiblePanels) === JSON.stringify(['cap-panel-1']), `panel mở: ${data.visiblePanels}`);
        issues.push(...localIssues);
        return '7 tab ↔ 7 panel; roving tabindex; panel 1 mở';
      });
    });

    await check('C2', 'Click tab đổi panel, aria-selected và tabindex', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await page.click('#cap-tab-5');
        const state = await page.evaluate(() => ({
          selected: Array.from(document.querySelectorAll('[role="tab"]')).filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.id),
          tabZero: Array.from(document.querySelectorAll('[role="tab"]')).filter((t) => t.tabIndex === 0).map((t) => t.id),
          visible: Array.from(document.querySelectorAll('[role="tabpanel"]')).filter((p) => !p.hidden).map((p) => p.id)
        }));
        assert(state.selected.join() === 'cap-tab-5', `selected=${state.selected}`);
        assert(state.tabZero.join() === 'cap-tab-5', `tabindex0=${state.tabZero}`);
        assert(state.visible.join() === 'cap-panel-5', `visible=${state.visible}`);
        return 'tab 5 mở panel 5, aria/tabindex đồng bộ';
      });
    });

    await check('C3', 'Bàn phím tab: ArrowRight/Down/Left/Up, Home, End, vòng đầu–cuối', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await page.focus('#cap-tab-5');
        const trace = [];
        const press = async (key, expected) => {
          await page.keyboard.press(key);
          const active = await page.evaluate(() => document.activeElement.id);
          const visible = await page.evaluate(() => Array.from(document.querySelectorAll('[role="tabpanel"]')).filter((p) => !p.hidden).map((p) => p.id));
          trace.push(`${key}→${active}`);
          assert(active === expected, `sau ${key}: focus=${active}, cần ${expected}`);
          assert(visible.length === 1 && visible[0] === expected.replace('cap-tab-', 'cap-panel-'), `sau ${key}: panel=${visible}`);
        };
        await press('ArrowRight', 'cap-tab-6');
        await press('ArrowDown', 'cap-tab-7');
        await press('ArrowRight', 'cap-tab-1');
        await press('ArrowLeft', 'cap-tab-7');
        await press('ArrowUp', 'cap-tab-6');
        await press('Home', 'cap-tab-1');
        await press('End', 'cap-tab-7');
        return trace.join(' ');
      });
    });

    await check('C4', 'Dải định dạng: hover/focus-within tạm dừng; nút toggle bật/tắt aria-pressed', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        const animState = () => page.evaluate(() => getComputedStyle(document.querySelector('.marquee-track')).animationPlayState);
        await page.mouse.move(2, 2);
        await sleep(80);
        assert((await animState()) === 'running', 'mặc định phải chạy');
        await page.hover('#format-band');
        await sleep(80);
        assert((await animState()) === 'paused', 'hover phải tạm dừng');
        await page.mouse.move(2, 2);
        await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
        await sleep(80);
        assert((await animState()) === 'running', 'rời chuột phải chạy lại');
        await page.focus('#marquee-toggle');
        await sleep(80);
        assert((await animState()) === 'paused', 'focus trong dải phải tạm dừng');
        await page.click('#marquee-toggle');
        let st = await page.evaluate(() => ({
          paused: document.getElementById('format-band').classList.contains('is-paused'),
          pressed: document.getElementById('marquee-toggle').getAttribute('aria-pressed'),
          text: document.getElementById('marquee-toggle').textContent.replace(/\s+/g, ' ').trim(),
          label: document.getElementById('marquee-toggle').getAttribute('aria-label')
        }));
        assert(st.paused && st.pressed === 'true' && st.text === 'Tiếp tục' && /Tiếp tục/.test(st.label), `trạng thái dừng: ${JSON.stringify(st)}`);
        await page.mouse.move(2, 2);
        await page.click('#marquee-toggle');
        st = await page.evaluate(() => ({
          paused: document.getElementById('format-band').classList.contains('is-paused'),
          pressed: document.getElementById('marquee-toggle').getAttribute('aria-pressed'),
          text: document.getElementById('marquee-toggle').textContent.replace(/\s+/g, ' ').trim()
        }));
        assert(!st.paused && st.pressed === 'false' && st.text === 'Tạm dừng', `trạng thái chạy: ${JSON.stringify(st)}`);
        await page.mouse.move(2, 2);
        await page.evaluate(() => document.getElementById('marquee-toggle').blur());
        await sleep(120);
        assert((await animState()) === 'running', 'sau khi tiếp tục + rời chuột/blur phải chạy lại');
        return 'hover/focus pause → running; toggle: is-paused + aria-pressed + nhãn đổi';
      });
    });

    await check('C5', 'FAQ 6 câu hỏi mở/đóng được bằng chuột & bàn phím', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html#minh-bach`, { waitUntil: 'networkidle' });
        const count = await page.locator('#minh-bach details').count();
        assert(count === 6, `số details = ${count}`);
        const first = page.locator('#minh-bach details summary').nth(0);
        await first.click();
        assert(await page.locator('#minh-bach details').nth(0).evaluate((d) => d.open), 'click không mở');
        await page.locator('#minh-bach details summary').nth(3).click();
        assert(await page.locator('#minh-bach details').nth(3).evaluate((d) => d.open), 'click câu 4 không mở');
        await page.locator('#minh-bach details summary').nth(1).focus();
        await page.keyboard.press('Enter');
        assert(await page.locator('#minh-bach details').nth(1).evaluate((d) => d.open), 'Enter không mở');
        await first.click();
        assert(!(await page.locator('#minh-bach details').nth(0).evaluate((d) => d.open)), 'click lần 2 không đóng');
        return '6 details; mở câu 1, 4, 2 (Enter), đóng câu 1';
      });
    });

    await check('C6', 'Reveal chỉ chạy khi cuộn: ban đầu còn ẩn, sau khi cuộn hết thì hiện đủ', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await sleep(250);
        const before = await page.evaluate(() => ({
          total: document.querySelectorAll('.reveal').length,
          hidden: document.querySelectorAll('.reveal:not(.is-visible)').length
        }));
        assert(before.hidden > 0, `không còn phần tử nào chờ reveal (${before.hidden}/${before.total}) — IntersectionObserver không hoạt động?`);
        await scrollThrough(page);
        const after = await page.evaluate(() => ({
          total: document.querySelectorAll('.reveal').length,
          hidden: document.querySelectorAll('.reveal:not(.is-visible)').length
        }));
        assert(after.hidden === 0, `sau khi cuộn còn ${after.hidden}/${after.total} chưa hiện`);
        return `ban đầu ${before.hidden}/${before.total} chờ → sau cuộn 0/${after.total}`;
      });
    });

    await check('C7', 'Skip-link: Tab đầu tiên focus skip-link; Enter nhảy tới #main', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await page.keyboard.press('Tab');
        const first = await page.evaluate(() => ({ cls: document.activeElement.className, text: document.activeElement.textContent.trim().slice(0, 30) }));
        assert(first.cls.includes('skip-link'), `Tab đầu focus ${JSON.stringify(first)}`);
        const visible = await page.locator('.skip-link').evaluate((el) => getComputedStyle(el).transform !== 'none' || el.getBoundingClientRect().left >= 0);
        assert(visible, 'skip-link không hiển thị khi focus');
        await page.keyboard.press('Enter');
        await sleep(400);
        const hash = await page.evaluate(() => location.hash);
        assert(hash === '#main', `hash = ${hash}`);
        return 'Tab → skip-link hiện; Enter → #main';
      });
    });

    await check('C8', 'Không có request lỗi/console lỗi sau chuỗi tương tác trang chủ', async () => {
      assert(issues.length === 0, issues.slice(0, 4).join(' | '));
      return '0 lỗi tích lũy';
    });
  });

  /* =====================================================================
     NHÓM 5 — MENU MOBILE
     ===================================================================== */
  section('5. Menu mobile (375px)');
  await withContext(browser, { viewport: { width: 375, height: 812 } }, async (context) => {
    await check('D1', 'Mặc định ở 375px: nút menu hiện, nav ẩn, aria-expanded=false', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        const st = await page.evaluate(() => ({
          toggleVisible: document.querySelector('.nav-toggle').getBoundingClientRect().width > 0 && getComputedStyle(document.querySelector('.nav-toggle')).display !== 'none',
          navVisible: document.getElementById('site-nav').getBoundingClientRect().width > 0 && getComputedStyle(document.getElementById('site-nav')).display !== 'none',
          expanded: document.querySelector('.nav-toggle').getAttribute('aria-expanded')
        }));
        assert(st.toggleVisible, 'nút menu không hiện');
        assert(!st.navVisible, 'nav không được hiện mặc định');
        assert(st.expanded === 'false', `aria-expanded=${st.expanded}`);
        return 'toggle hiện · nav ẩn · aria-expanded=false';
      });
    });

    await check('D2', 'Mở menu: html.nav-open, nav hiện, focus link đầu, khóa cuộn', async () => {
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await page.click('.nav-toggle');
        await sleep(120);
        const st = await page.evaluate(() => ({
          navOpen: document.documentElement.classList.contains('nav-open'),
          expanded: document.querySelector('.nav-toggle').getAttribute('aria-expanded'),
          label: document.querySelector('.nav-toggle').getAttribute('aria-label'),
          navDisplay: getComputedStyle(document.getElementById('site-nav')).display,
          overflow: getComputedStyle(document.documentElement).overflow,
          active: document.activeElement.className + '|' + document.activeElement.textContent.trim()
        }));
        assert(st.navOpen && st.expanded === 'true', `class/aria sai: ${JSON.stringify(st)}`);
        assert(st.label === 'Đóng menu', `aria-label=${st.label}`);
        assert(st.navDisplay !== 'none', 'nav vẫn ẩn');
        assert(st.overflow === 'hidden', `overflow=${st.overflow} (không khóa cuộn)`);
        assert(st.active.startsWith('nav-link'), `focus không vào link đầu: ${st.active}`);
        assert(issues.length === 0, issues.join(' | '));
        return 'nav-open · display flex · focus link đầu · overflow hidden';
      });
    });

    await check('D3', 'Bẫy focus: Shift+Tab từ link đầu → nút đóng; Tab từ nút đóng → link đầu', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await page.click('.nav-toggle');
        await sleep(80);
        const active = () => page.evaluate(() => (document.activeElement.classList.contains('nav-toggle') ? 'toggle' : document.activeElement.classList.contains('nav-link') ? 'nav-link:' + document.activeElement.textContent.trim() : document.activeElement.tagName));
        const a0 = await active();
        await page.keyboard.press('Shift+Tab');
        const a1 = await active();
        await page.keyboard.press('Tab');
        const a2 = await active();
        assert(a0.startsWith('nav-link'), `ban đầu: ${a0}`);
        assert(a1 === 'toggle', `Shift+Tab: ${a1}`);
        assert(a2 === a0, `Tab từ toggle quay lại ${a2}, cần ${a0}`);
        return `${a0} → Shift+Tab → toggle → Tab → ${a2}`;
      });
    });

    await check('D4', 'Esc đóng menu, trả focus về nút toggle', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await page.click('.nav-toggle');
        await sleep(80);
        await page.keyboard.press('Escape');
        await sleep(80);
        const st = await page.evaluate(() => ({
          navOpen: document.documentElement.classList.contains('nav-open'),
          expanded: document.querySelector('.nav-toggle').getAttribute('aria-expanded'),
          label: document.querySelector('.nav-toggle').getAttribute('aria-label'),
          activeIsToggle: document.activeElement === document.querySelector('.nav-toggle'),
          overflow: getComputedStyle(document.documentElement).overflow
        }));
        assert(!st.navOpen && st.expanded === 'false' && st.label === 'Mở menu', JSON.stringify(st));
        assert(st.activeIsToggle, 'focus không trả về nút toggle');
        assert(st.overflow !== 'hidden', 'vẫn khóa cuộn');
        return 'đóng · aria-expanded=false · focus toggle · mở khóa cuộn';
      });
    });

    await check('D5', 'Bấm link trong menu: đóng menu và điều hướng sang trang đích', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await page.click('.nav-toggle');
        await sleep(80);
        await Promise.all([
          page.waitForURL('**/mau.html', { timeout: 10000 }),
          page.click('#site-nav a[href="mau.html"]')
        ]);
        await page.waitForLoadState('networkidle');
        const h1 = await page.locator('h1').innerText();
        assert(h1.includes('Mẫu thật'), `h1=${h1}`);
        return 'điều hướng mau.html, h1 “Mẫu thật…”';
      });
    });

    await check('D6', 'Đổi breakpoint lên desktop khi menu mở: tự đóng, không khóa cuộn', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await page.click('.nav-toggle');
        await sleep(80);
        await page.setViewportSize({ width: 1440, height: 900 });
        await sleep(200);
        const st = await page.evaluate(() => ({
          navOpen: document.documentElement.classList.contains('nav-open'),
          expanded: document.querySelector('.nav-toggle').getAttribute('aria-expanded'),
          toggleDisplay: getComputedStyle(document.querySelector('.nav-toggle')).display,
          navDisplay: getComputedStyle(document.getElementById('site-nav')).display
        }));
        assert(!st.navOpen && st.expanded === 'false', JSON.stringify(st));
        assert(st.toggleDisplay === 'none', 'nút toggle vẫn hiện ở desktop');
        assert(st.navDisplay !== 'none', 'nav ẩn ở desktop');
        return 'tự đóng · toggle ẩn · nav ngang hiện';
      });
    });
  });

  /* =====================================================================
     NHÓM 6 — GALLERY / HỒ SƠ MẪU
     ===================================================================== */
  section('6. Hồ sơ mẫu: bộ lọc, dialog, video lazy, focus, ghi công');
  await withContext(browser, { viewport: { width: 1440, height: 900 } }, async (context) => {
    await check('E1', 'Mặc định: 12 thẻ hiển thị, số đếm bộ lọc khớp DOM (12/5/2/2/3)', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        const info = await page.evaluate(() => {
          const cards = Array.from(document.querySelectorAll('#archive-grid .work-card'));
          return {
            total: cards.length,
            visible: cards.filter((c) => !c.hidden).length,
            counts: Array.from(document.querySelectorAll('.filter-btn')).map((b) => ({ filter: b.getAttribute('data-filter'), count: Number(b.querySelector('.count').textContent), pressed: b.getAttribute('aria-pressed') })),
            archiveCount: document.getElementById('archive-count').textContent.trim(),
            emptyHidden: document.getElementById('archive-empty').hidden
          };
        });
        assert(info.total === 12 && info.visible === 12, `total=${info.total} visible=${info.visible}`);
        const expected = { all: 12, print: 5, deck: 2, motion: 2, identity: 3 };
        for (const item of info.counts) {
          assert(item.count === expected[item.filter], `${item.filter}: count=${item.count}`);
          assert(item.pressed === (item.filter === 'all' ? 'true' : 'false'), `${item.filter}: aria-pressed sai`);
        }
        assert(info.archiveCount.includes('12/12'), `archive-count=${info.archiveCount}`);
        assert(info.emptyHidden, 'empty state phải ẩn khi có 12 mẫu');
        return '12 thẻ · 12/5/2/2/3 · aria-pressed chỉ "Tất cả"';
      });
    });

    const filters = [['print', 5, 'ấn phẩm'], ['deck', 2, 'trình bày'], ['motion', 2, 'chuyển động'], ['identity', 3, 'nhận diện'], ['all', 12, 'tất cả']];
    for (let i = 0; i < filters.length; i += 1) {
      const [filter, expectedCount, label] = filters[i];
      await check(`E${i + 2}`, `Lọc “${label}”: đúng ${expectedCount} thẻ, aria-pressed, #archive-count, empty ẩn`, async () => {
        return withPage(context, async (page) => {
          await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
          await page.click(`.filter-btn[data-filter="${filter}"]`);
          const info = await page.evaluate(() => {
            const cards = Array.from(document.querySelectorAll('#archive-grid .work-card'));
            const visible = cards.filter((c) => !c.hidden);
            return {
              visible: visible.length,
              categories: Array.from(new Set(visible.map((c) => c.getAttribute('data-category')))),
              pressed: Array.from(document.querySelectorAll('.filter-btn[aria-pressed="true"]')).map((b) => b.getAttribute('data-filter')),
              archiveCount: document.getElementById('archive-count').textContent.trim(),
              emptyHidden: document.getElementById('archive-empty').hidden
            };
          });
          assert(info.visible === expectedCount, `visible=${info.visible}, cần ${expectedCount}`);
          if (filter !== 'all') assert(info.categories.length === 1 && info.categories[0] === filter, `lẫn nhóm: ${info.categories}`);
          assert(info.pressed.length === 1 && info.pressed[0] === filter, `aria-pressed: ${info.pressed}`);
          assert(info.archiveCount.includes(`${expectedCount}/12`), `#archive-count=${info.archiveCount}`);
          assert(info.emptyHidden, 'empty state phải ẩn');
          return `visible=${info.visible} · “${info.archiveCount}”`;
        });
      });
    }

    await check('E7', 'Mở dialog poster: open, html.dialog-open, nội dung, nút tải, focus nút đóng, khóa cuộn', async () => {
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        await page.click('[data-work="poster"]');
        await sleep(120);
        const st = await page.evaluate(() => {
          const dialog = document.getElementById('work-dialog');
          const content = document.getElementById('work-dialog-content');
          return {
            open: dialog.open,
            htmlClass: document.documentElement.classList.contains('dialog-open'),
            title: content.querySelector('h2') ? content.querySelector('h2').textContent.trim() : '',
            credit: content.querySelector('.work-credit') ? content.querySelector('.work-credit').textContent.trim() : '',
            download: content.querySelector('.work-modal-actions a[download]') ? content.querySelector('.work-modal-actions a[download]').getAttribute('href') : null,
            focusOnClose: document.activeElement === dialog.querySelector('[data-dialog-close]'),
            overflow: getComputedStyle(document.documentElement).overflow
          };
        });
        assert(st.open && st.htmlClass, 'dialog không mở hoặc thiếu html.dialog-open');
        assert(st.title.includes('Suối nguồn'), `title=${st.title}`);
        assert(st.credit.includes('Dự án mẫu'), 'thiếu nhãn dự án mẫu trong dialog');
        assert(st.download === 'assets/img/poster-tra-may-1400.webp', `download=${st.download}`);
        assert(st.focusOnClose, 'focus không vào nút đóng');
        assert(st.overflow === 'hidden', `overflow=${st.overflow}`);
        assert(issues.length === 0, issues.join(' | '));
        return `“${st.title}” · focus nút đóng · overflow hidden`;
      });
    });

    await check('E8', 'Đóng bằng nút X: dialog đóng, nội dung xóa, focus trả về thẻ mở', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        await page.click('[data-work="poster"]');
        await sleep(100);
        await page.click('#work-dialog [data-dialog-close]');
        await sleep(120);
        const st = await page.evaluate(() => ({
          open: document.getElementById('work-dialog').open,
          htmlClass: document.documentElement.classList.contains('dialog-open'),
          contentChildren: document.getElementById('work-dialog-content').children.length,
          focusIsOpener: document.activeElement === document.querySelector('[data-work="poster"]'),
          overflow: getComputedStyle(document.documentElement).overflow
        }));
        assert(!st.open && !st.htmlClass && st.contentChildren === 0, JSON.stringify(st));
        assert(st.focusIsOpener, 'focus không trả về thẻ poster');
        assert(st.overflow !== 'hidden', 'chưa mở khóa cuộn');
        return 'đóng · content rỗng · focus về thẻ poster';
      });
    });

    await check('E9', 'Đóng bằng Esc: dialog đóng và trả focus', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        await page.click('[data-work="banner"]');
        await sleep(100);
        await page.keyboard.press('Escape');
        await sleep(150);
        const st = await page.evaluate(() => ({
          open: document.getElementById('work-dialog').open,
          empty: document.getElementById('work-dialog-content').children.length === 0,
          focus: document.activeElement === document.querySelector('[data-work="banner"]')
        }));
        assert(!st.open && st.empty && st.focus, JSON.stringify(st));
        return 'Esc đóng · xóa nội dung · focus về thẻ banner';
      });
    });

    await check('E10', 'Đóng bằng click backdrop (ngoài dialog)', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        await page.click('[data-work="infographic"]');
        await sleep(150);
        await page.mouse.click(8, 8);
        await sleep(150);
        const st = await page.evaluate(() => ({
          open: document.getElementById('work-dialog').open,
          focus: document.activeElement === document.querySelector('[data-work="infographic"]')
        }));
        assert(!st.open, 'click backdrop không đóng dialog');
        assert(st.focus, 'không trả focus');
        return 'click (8,8) ngoài dialog → đóng · trả focus';
      });
    });

    await check('E11', 'Bẫy focus trong dialog: 12 lần Tab/Shift+Tab vẫn ở trong dialog', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        await page.click('[data-work="poster"]');
        await sleep(100);
        const inside = () => page.evaluate(() => document.getElementById('work-dialog').contains(document.activeElement));
        for (let i = 0; i < 6; i += 1) {
          await page.keyboard.press('Tab');
          assert(await inside(), `Tab lần ${i + 1} thoát khỏi dialog`);
        }
        for (let i = 0; i < 6; i += 1) {
          await page.keyboard.press('Shift+Tab');
          assert(await inside(), `Shift+Tab lần ${i + 1} thoát khỏi dialog`);
        }
        return '12 lần di chuyển focus đều nằm trong dialog';
      });
    });

    await check('E12', 'Video lazy: chưa mở thì không có <video>; mở mẫu motion mới tải, đúng 1920×1080/33,3s, đóng thì xóa', async () => {
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        const before = await page.evaluate(() => document.querySelectorAll('video').length);
        assert(before === 0, `đã có ${before} video trước khi mở`);
        await page.click('[data-work="motion-video"]');
        const meta = await page.evaluate(() => {
          const v = document.querySelector('#work-dialog-content video');
          if (!v) return null;
          const src = v.querySelector('source');
          return { controls: v.controls, poster: v.getAttribute('poster'), src: src ? src.getAttribute('src') : null, preload: v.getAttribute('preload') };
        });
        assert(meta, 'không có video sau khi mở');
        assert(meta.controls, 'video thiếu controls');
        assert(meta.poster === 'assets/img/motion-cover-1600.webp', `poster=${meta.poster}`);
        assert(meta.src === 'assets/video/motion-tra-may-1080p.mp4', `src=${meta.src}`);
        await page.waitForFunction(() => {
          const v = document.querySelector('#work-dialog-content video');
          return v && v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0;
        }, null, { timeout: 20000 });
        const data = await page.evaluate(async () => {
          const v = document.querySelector('#work-dialog-content video');
          let played = false;
          try {
            v.muted = true;
            await v.play();
            await new Promise((r) => setTimeout(r, 350));
            played = v.currentTime > 0;
            v.pause();
          } catch (err) {
            played = false;
          }
          return { duration: v.duration, w: v.videoWidth, h: v.videoHeight, played, currentTime: v.currentTime };
        });
        assert(data.w === 1920 && data.h === 1080, `video ${data.w}×${data.h}`);
        assert(data.duration > 33 && data.duration < 34, `duration=${data.duration}`);
        assert(data.played, 'video không phát được trong trình duyệt');
        await page.click('#work-dialog [data-dialog-close]');
        await sleep(150);
        const after = await page.evaluate(() => ({ videos: document.querySelectorAll('video').length, open: document.getElementById('work-dialog').open, children: document.getElementById('work-dialog-content').children.length }));
        assert(after.videos === 0 && !after.open && after.children === 0, JSON.stringify(after));
        const realIssues = issues.filter((m) => !/ERR_ABORTED/.test(m));
        assert(realIssues.length === 0, realIssues.slice(0, 3).join(' | '));
        return `${data.w}×${data.h} · ${data.duration.toFixed(2)}s · phát được (t=${data.currentTime.toFixed(2)}s) · đóng → 0 video`;
      });
    });

    await check('E13', 'Cả 12 mẫu đều mở được dialog: tiêu đề + credit + đóng Esc + trả focus', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        const works = await page.evaluate(() => Array.from(document.querySelectorAll('#archive-grid .work-card')).map((c) => c.getAttribute('data-work')));
        assert(works.length === 12, `works=${works.length}`);
        for (const work of works) {
          await page.locator(`[data-work="${work}"]`).scrollIntoViewIfNeeded();
          await page.click(`[data-work="${work}"]`);
          await page.waitForFunction(() => document.getElementById('work-dialog').open, null, { timeout: 5000 });
          const info = await page.evaluate(() => {
            const content = document.getElementById('work-dialog-content');
            return {
              title: content.querySelector('h2') ? content.querySelector('h2').textContent.trim() : '',
              credit: content.querySelector('.work-credit') ? content.querySelector('.work-credit').textContent.trim() : '',
              labelled: document.getElementById('work-dialog').getAttribute('aria-labelledby')
            };
          });
          assert(info.title.length > 3, `${work}: thiếu tiêu đề`);
          assert(info.credit.includes('Dự án mẫu'), `${work}: thiếu credit`);
          assert(info.labelled === 'work-dialog-title', `${work}: aria-labelledby=${info.labelled}`);
          await page.keyboard.press('Escape');
          await page.waitForFunction(() => !document.getElementById('work-dialog').open, null, { timeout: 5000 });
          await sleep(60);
          const focused = await page.evaluate((w) => document.activeElement === document.querySelector(`[data-work="${w}"]`), work);
          assert(focused, `${work}: không trả focus`);
        }
        return '12/12 dialog mở–đóng–trả focus';
      });
    });

    await check('E14', 'Ghi công CC0: 5 nguồn trong #ghi-cong, link nguồn ngoài có noopener', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        const data = await page.evaluate(() => {
          const items = Array.from(document.querySelectorAll('#ghi-cong .credit-list > li'));
          const links = items.map((li) => {
            const a = li.querySelector('a');
            return { href: a ? a.href : '', target: a ? a.getAttribute('target') : '', rel: a ? a.getAttribute('rel') : '', strong: li.querySelector('strong') ? li.querySelector('strong').textContent : '' };
          });
          const tail = document.getElementById('ghi-cong').innerText;
          return { count: items.length, links, tail };
        });
        assert(data.count === 5, `credit items=${data.count}`);
        for (const link of data.links) {
          assert(/^https:\/\//.test(link.href), `link nguồn không phải https: ${link.href}`);
          assert(link.target === '_blank' && /noopener/.test(link.rel) && /noreferrer/.test(link.rel), `rel/target sai: ${JSON.stringify(link)}`);
          assert(/CC0/.test(link.strong), `thiếu CC0 trong “${link.strong}”`);
        }
        assert(/Creative Commons Zero/i.test(data.tail), 'thiếu dòng giấy phép CC0');
        assert(/Open Font License/i.test(data.tail), 'thiếu ghi công font OFL');
        return '5 nguồn CC0 + link nguồn https an toàn + giấy phép font';
      });
    });

    await check('E15', 'Nhãn trung thực trong gallery: 12/12 template có “Dự án mẫu”, trang nêu hư cấu/CC0', async () => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
        const data = await page.evaluate(() => {
          const templates = Array.from(document.querySelectorAll('template[id^="work-tpl-"]'));
          return {
            templates: templates.length,
            labelled: templates.filter((t) => t.innerHTML.includes('Dự án mẫu')).length,
            text: document.body.innerText.replace(/\s+/g, ' ')
          };
        });
        assert(data.templates === 12 && data.labelled === 12, `template labelled=${data.labelled}/${data.templates}`);
        assert(/thương hiệu hư cấu/i.test(data.text), 'thiếu nhãn “Thương hiệu hư cấu”');
        assert(data.text.includes('CC0'), 'thiếu CC0');
        assert(!/mailto:|tel:/i.test(await page.content()), 'không được có mailto/tel');
        return '12/12 template + notice đầu trang đều dán nhãn';
      });
    });
  });

  /* =====================================================================
     NHÓM 7 — BRIEF BUILDER
     ===================================================================== */
  section('7. Brief Builder: validation, preview, lưu nháp, copy, tải tệp, reset, XSS, lỗi lưu trữ');
  const BRIEF = `${BASE}/brief.html`;

  await withContext(browser, { viewport: { width: 1440, height: 1000 } }, async (context) => {
    const page = await context.newPage();
    const issues = watch(page);
    const nonGet = [];
    page.on('request', (req) => { if (req.method() !== 'GET' && req.method() !== 'HEAD') nonGet.push(`${req.method()} ${req.url()}`); });

    await page.goto(BRIEF, { waitUntil: 'networkidle' });
    const state = () => page.evaluate(() => {
      const q = (id) => document.getElementById(id);
      const preview = q('brief-preview');
      const blocks = Array.from(preview.querySelectorAll('.preview-block')).map((b) => ({
        title: b.querySelector('h3') ? b.querySelector('h3').textContent.trim() : '',
        text: b.querySelector('p') ? b.querySelector('p').textContent.trim() : '',
        tags: Array.from(b.querySelectorAll('.preview-tags li')).map((li) => li.textContent.trim()),
        missing: Array.from(b.querySelectorAll('.preview-missing')).map((m) => m.textContent.trim())
      }));
      const barSpan = q('completeness-bar') ? q('completeness-bar').querySelector('span') : null;
      return {
        empty: Boolean(preview.querySelector('.preview-empty')),
        previewText: preview.innerText.replace(/\s+/g, ' ').trim(),
        kicker: preview.querySelector('.preview-kicker') ? preview.querySelector('.preview-kicker').textContent.trim() : '',
        sheetTitle: preview.querySelector('.preview-sheet-title') ? preview.querySelector('.preview-sheet-title').textContent.trim() : '',
        blocks,
        foot: preview.querySelector('.preview-sheet-foot') ? preview.querySelector('.preview-sheet-foot').textContent.replace(/\s+/g, ' ').trim() : '',
        meterText: q('completeness-text').textContent.trim(),
        valuenow: q('completeness-bar').getAttribute('aria-valuenow'),
        valuemax: q('completeness-bar').getAttribute('aria-valuemax'),
        barWidth: barSpan ? barSpan.style.width : '',
        copyDisabled: q('copy-brief').disabled,
        downloadDisabled: q('download-brief').disabled,
        summaryHidden: q('brief-errors').hidden,
        summaryLinks: Array.from(document.querySelectorAll('#brief-errors a')).map((a) => a.textContent.trim()),
        fieldErrors: ['err-project-name', 'outputs-error', 'err-goal', 'err-audience', 'err-message'].filter((id) => q(id) && !q(id).hidden),
        ariaInvalid: Array.from(document.querySelectorAll('#brief-form [aria-invalid="true"]')).map((el) => el.id),
        status: q('brief-status').textContent.trim(),
        statusError: q('brief-status').classList.contains('is-error'),
        draftHidden: q('draft-status').hidden,
        draftText: q('draft-status').textContent.trim(),
        activeId: document.activeElement ? document.activeElement.id : '',
        activeClass: document.activeElement ? String(document.activeElement.className) : '',
        storage: (() => { try { return localStorage.getItem('ags.brief.v1'); } catch (e) { return '__blocked__'; } })(),
        url: location.href
      };
    });

    try {
      await check('F1', 'Trạng thái ban đầu: preview rỗng, 0/5, nút copy/tải bị khóa, chưa có nháp', async () => {
        const s = await state();
        assert(s.empty, 'preview không ở trạng thái rỗng');
        assert(s.previewText.includes('Brief đang trống'), 'thiếu thông điệp preview rỗng');
        assert(s.meterText === '0/5 mục bắt buộc' && s.valuenow === '0' && s.valuemax === '5', `meter: ${s.meterText}/${s.valuenow}/${s.valuemax}`);
        assert(s.barWidth === '0%', `bar width=${s.barWidth}`);
        assert(s.copyDisabled && s.downloadDisabled, 'nút copy/tải phải bị khóa');
        assert(s.draftHidden, 'draft-status phải ẩn');
        assert(s.storage === null, `localStorage ban đầu=${s.storage}`);
        assert(s.summaryHidden && s.fieldErrors.length === 0, 'không được hiện lỗi ban đầu');
        return 'preview-empty · 0/5 · copy/tải disabled · chưa có nháp';
      });

      await check('F2', 'Submit rỗng: 5 lỗi trường, summary 5 link, focus ô đầu, không điều hướng', async () => {
        await page.click('#check-brief');
        await sleep(120);
        const s = await state();
        assert(s.fieldErrors.length === 5, `field errors=${s.fieldErrors.join(',')}`);
        assert(s.summaryLinks.length === 5, `summary links=${s.summaryLinks.length}`);
        assert(s.ariaInvalid.includes('project-name') && s.ariaInvalid.includes('goal') && s.ariaInvalid.includes('output-poster'), `aria-invalid=${s.ariaInvalid}`);
        assert(s.activeId === 'project-name', `focus=${s.activeId}`);
        assert(s.statusError && s.status.includes('5 mục bắt buộc') && s.status.includes('còn 5'), `status=${s.status}`);
        assert(!s.url.includes('?') && s.url.endsWith('/brief.html'), `URL bị đổi: ${s.url}`);
        for (const id of ['err-project-name', 'outputs-error', 'err-goal', 'err-audience', 'err-message']) {
          const text = await page.locator(`#${id}`).innerText();
          assert(text.trim().length > 10, `#${id} rỗng`);
        }
        return '5 field errors + summary 5 link + aria-invalid + focus #project-name';
      });

      await check('F3', 'Link trong summary nhảy focus đúng trường (goal, outputs)', async () => {
        await page.locator('#brief-errors a').nth(2).click();
        let active = await page.evaluate(() => document.activeElement.id);
        assert(active === 'goal', `link 3 → focus=${active}`);
        await page.locator('#brief-errors a').nth(1).click();
        active = await page.evaluate(() => document.activeElement.id);
        assert(active === 'output-poster', `link 2 → focus=${active}`);
        return 'link “Mục tiêu chính” → #goal; link “Đầu ra” → #output-poster';
      });

      await check('F4', 'Sửa trực tiếp: lỗi biến mất theo từng trường; đủ 5/5 mở khóa copy/tải', async () => {
        await page.fill('#project-name', 'Dự án kiểm thử');
        let s = await state();
        assert(!s.fieldErrors.includes('err-project-name'), 'lỗi tên dự án chưa mất');
        assert(s.summaryLinks.length === 4, `summary còn ${s.summaryLinks.length} link, cần 4`);
        await page.locator('label[for="output-poster"]').click();
        await page.locator('label[for="output-motion"]').click();
        s = await state();
        assert(!s.fieldErrors.includes('outputs-error'), 'lỗi đầu ra chưa mất');
        assert(s.summaryLinks.length === 3, `summary còn ${s.summaryLinks.length}, cần 3`);
        await page.fill('#goal', 'Giới thiệu bộ sản phẩm mới đến nhóm khách hàng đô thị.');
        await page.fill('#audience', 'Người đi làm 25–40 tuổi, quan tâm sản phẩm nguồn gốc rõ ràng.');
        await page.fill('#message', 'Một câu chuyện, một hương vị.');
        s = await state();
        assert(s.summaryHidden && s.fieldErrors.length === 0 && s.ariaInvalid.length === 0, `lỗi còn: ${JSON.stringify({ hidden: s.summaryHidden, fe: s.fieldErrors, ai: s.ariaInvalid })}`);
        assert(s.meterText === '5/5 mục bắt buộc' && s.valuenow === '5' && s.barWidth === '100%', `meter: ${s.meterText}/${s.valuenow}/${s.barWidth}`);
        assert(!s.copyDisabled && !s.downloadDisabled, 'nút copy/tải vẫn bị khóa');
        return 'lỗi giảm 5→4→3→0; meter 5/5, 100%, nút mở khóa';
      });

      await check('F5', 'Preview dựng bằng DOM: kicker, tiêu đề, các block, tag đầu ra, foot 5/5', async () => {
        const s = await state();
        assert(s.kicker === 'Brief dự án · AI Graphic Studio', `kicker=${s.kicker}`);
        assert(s.sheetTitle === 'Dự án kiểm thử', `sheetTitle=${s.sheetTitle}`);
        const titles = s.blocks.map((b) => b.title);
        assert(JSON.stringify(titles) === JSON.stringify(['Đầu ra cần bàn giao', 'Mục tiêu chính', 'Khách hàng mục tiêu', 'Thông điệp chính']), `blocks=${JSON.stringify(titles)}`);
        const tags = s.blocks[0].tags;
        assert(JSON.stringify(tags) === JSON.stringify(['Poster / ấn phẩm chiến dịch', 'Video / chuyển động ngắn']), `tags=${JSON.stringify(tags)}`);
        assert(s.blocks[1].text.includes('Giới thiệu bộ sản phẩm'), 'block mục tiêu sai');
        assert(s.foot.includes('5/5 mục bắt buộc'), `foot=${s.foot}`);
        return 'kicker · tiêu đề · 4 block · tags đúng thứ tự · foot 5/5';
      });

      await check('F6', 'Submit hợp lệ: không reload, không request non-GET, báo thành công', async () => {
        const urlBefore = page.url();
        await page.click('#check-brief');
        await sleep(150);
        const s = await state();
        assert(page.url() === urlBefore, 'URL đổi sau submit');
        assert(!s.statusError && s.status.includes('Brief đã đủ 5/5'), `status=${s.status}`);
        assert(nonGet.length === 0, `có request non-GET: ${nonGet.join(', ')}`);
        return `status “${s.status.slice(0, 44)}…” · 0 request gửi đi`;
      });

      await check('F7', 'Tải tệp .txt: tên brief-du-an-kiem-thu-YYYYMMDD.txt, nội dung đủ mục', async () => {
        const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.click('#download-brief')]);
        const filename = download.suggestedFilename();
        const now = new Date();
        const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        assert(filename === `brief-du-an-kiem-thu-${stamp}.txt`, `tên tệp=${filename}`);
        const filePath = await download.path();
        const text = fs.readFileSync(filePath, 'utf8');
        assert(text.startsWith('BRIEF DỰ ÁN — AI GRAPHIC STUDIO\n'), 'thiếu dòng tiêu đề');
        assert(text.includes('Tên dự án: Dự án kiểm thử'), 'thiếu tên dự án');
        assert(text.includes('ĐẦU RA CẦN BÀN GIAO') && text.includes('- Poster / ấn phẩm chiến dịch') && text.includes('- Video / chuyển động ngắn'), 'thiếu mục đầu ra');
        assert(text.includes('MỤC TIÊU CHÍNH\nGiới thiệu bộ sản phẩm mới'), 'thiếu mục tiêu');
        assert(text.includes('KHÁCH HÀNG MỤC TIÊU') && text.includes('THÔNG ĐIỆP CHÍNH'), 'thiếu khách hàng/thông điệp');
        assert(text.includes('Tạo bằng Brief Builder của AI Graphic Studio'), 'thiếu dòng nguồn cuối');
        const status = await page.locator('#brief-status').innerText();
        assert(status.includes(filename), `status không nêu tên tệp: ${status}`);
        return `${filename} · ${Buffer.byteLength(text, 'utf8')} byte · đủ mục`;
      });

      await check('F8', 'Lưu nháp localStorage (ags.brief.v1) và khôi phục sau khi tải lại', async () => {
        await page.waitForFunction(() => localStorage.getItem('ags.brief.v1') !== null, null, { timeout: 3000 });
        const raw = await page.evaluate(() => localStorage.getItem('ags.brief.v1'));
        const parsed = JSON.parse(raw);
        assert(parsed.v === 1 && parsed.savedAt && parsed.data, 'cấu trúc bản nháp sai');
        assert(parsed.data.projectName === 'Dự án kiểm thử', 'nháp sai projectName');
        assert(JSON.stringify(parsed.data.outputs) === JSON.stringify(['poster', 'motion']), 'nháp sai outputs');
        await page.reload({ waitUntil: 'networkidle' });
        const s = await state();
        const restored = await page.evaluate(() => ({
          name: document.getElementById('project-name').value,
          goal: document.getElementById('goal').value,
          poster: document.getElementById('output-poster').checked,
          motion: document.getElementById('output-motion').checked,
          banner: document.getElementById('output-banner').checked
        }));
        assert(restored.name === 'Dự án kiểm thử' && restored.goal.includes('Giới thiệu bộ sản phẩm'), `khôi phục sai: ${JSON.stringify(restored)}`);
        assert(restored.poster && restored.motion && !restored.banner, 'checkbox khôi phục sai');
        assert(!s.empty && s.meterText === '5/5 mục bắt buộc' && !s.copyDisabled && !s.downloadDisabled, 'trạng thái sau khôi phục sai');
        assert(!s.draftHidden && s.draftText.includes('khôi phục') && /lúc \d{2}:\d{2}/.test(s.draftText), `draft-status=${s.draftText}`);
        assert(s.status.includes('khôi phục'), `status=${s.status}`);
        return `đã lưu JSON v1 → reload khôi phục đủ trường; “${s.draftText}”`;
      });

      await check('F9', '“Xóa toàn bộ” 2 bước: Hủy giữ dữ liệu & trả focus; Xác nhận xóa sạch form + localStorage', async () => {
        await page.click('#reset-open');
        await sleep(80);
        let r = await page.evaluate(() => ({
          shown: !document.getElementById('reset-confirm').hidden,
          expanded: document.getElementById('reset-open').getAttribute('aria-expanded'),
          focus: document.activeElement.id
        }));
        assert(r.shown && r.expanded === 'true' && r.focus === 'reset-confirm-btn', `bước 1: ${JSON.stringify(r)}`);
        await page.click('#reset-cancel');
        await sleep(80);
        r = await page.evaluate(() => ({
          hidden: document.getElementById('reset-confirm').hidden,
          expanded: document.getElementById('reset-open').getAttribute('aria-expanded'),
          focus: document.activeElement.id,
          name: document.getElementById('project-name').value
        }));
        assert(r.hidden && r.expanded === 'false' && r.focus === 'reset-open', `hủy: ${JSON.stringify(r)}`);
        assert(r.name === 'Dự án kiểm thử', 'Hủy làm mất dữ liệu');
        await page.click('#reset-open');
        await sleep(60);
        await page.click('#reset-confirm-btn');
        await sleep(150);
        const s = await state();
        const values = await page.evaluate(() => ({
          name: document.getElementById('project-name').value,
          goal: document.getElementById('goal').value,
          checked: Array.from(document.querySelectorAll('input[name="outputs"]:checked')).length
        }));
        assert(values.name === '' && values.goal === '' && values.checked === 0, `form còn dữ liệu: ${JSON.stringify(values)}`);
        assert(s.empty && s.meterText === '0/5 mục bắt buộc' && s.copyDisabled && s.downloadDisabled, 'preview/meter chưa reset');
        assert(s.storage === null, 'localStorage chưa bị xóa');
        assert(s.draftHidden, 'draft-status chưa ẩn');
        assert(s.status.includes('Đã xóa toàn bộ'), `status=${s.status}`);
        assert(s.activeId === 'project-name', `focus=${s.activeId}`);
        return 'Hủy giữ nguyên + focus về nút; Xác nhận xóa form, meter 0/5, nháp null, focus #project-name';
      });

      await check('F10', 'Sau khi xóa, tải lại trang: không khôi phục nháp cũ; 0 lỗi console/request', async () => {
        await page.reload({ waitUntil: 'networkidle' });
        const s = await state();
        assert(s.empty && s.meterText === '0/5 mục bắt buộc' && s.storage === null && s.draftHidden, 'nháp cũ sống lại sau reload');
        assert(issues.length === 0, `lỗi tích lũy: ${issues.slice(0, 3).join(' | ')}`);
        return 'form trống sau reload · 0 lỗi console/runtime/network';
      });
    } finally {
      await page.close();
    }
  });

  await check('F11', 'Ví dụ mẫu: điền đủ Trà Mây (hư cấu), 5 đầu ra, meter 5/5, có nhãn ví dụ, lưu nháp ngay', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 1000 } }, async (context) => {
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(BRIEF, { waitUntil: 'networkidle' });
        await page.click('#fill-example');
        await sleep(120);
        const s = await page.evaluate(() => ({
          name: document.getElementById('project-name').value,
          brand: document.getElementById('brand-name').value,
          type: document.getElementById('project-type').value,
          tone: document.getElementById('tone').value,
          outputs: Array.from(document.querySelectorAll('input[name="outputs"]:checked')).map((b) => b.value),
          checkedCount: document.querySelectorAll('input[name="outputs"]:checked').length,
          meter: document.getElementById('completeness-text').textContent.trim(),
          copyDisabled: document.getElementById('copy-brief').disabled,
          downloadDisabled: document.getElementById('download-brief').disabled,
          tags: Array.from(document.querySelectorAll('#brief-preview .preview-tags li')).map((li) => li.textContent.trim()),
          status: document.getElementById('brief-status').textContent.trim(),
          draftVisible: !document.getElementById('draft-status').hidden,
          draftText: document.getElementById('draft-status').textContent.trim(),
          stored: localStorage.getItem('ags.brief.v1') !== null
        }));
        assert(s.name.includes('Trà Mây') && /ví dụ mẫu/i.test(s.name), `name=${s.name}`);
        assert(s.brand.includes('hư cấu'), `brand=${s.brand}`);
        assert(s.type === 'campaign' && s.tone === 'editorial', `type/tone=${s.type}/${s.tone}`);
        assert(s.checkedCount === 5 && JSON.stringify(s.outputs) === JSON.stringify(['poster', 'banner', 'infographic', 'catalogue', 'deck']), `outputs=${s.outputs}`);
        assert(s.meter === '5/5 mục bắt buộc' && !s.copyDisabled && !s.downloadDisabled, 'chưa đủ điều kiện xuất');
        assert(s.tags.length === 5, `tags=${s.tags.length}`);
        assert(/ví dụ mẫu/i.test(s.status) && s.status.includes('hư cấu'), `status=${s.status}`);
        assert(s.draftVisible && /lúc \d{2}:\d{2}/.test(s.draftText) && s.stored, 'không lưu nháp ngay');
        assert(issues.length === 0, issues.slice(0, 3).join(' | '));
        return `“${s.name}” · 5 đầu ra · 5/5 · “${s.draftText}”`;
      });
    });
  });

  await check('F12', 'Sao chép brief: ghi clipboard thật (có quyền), nội dung đầy đủ + báo trạng thái', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] }, async (context) => {
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(BRIEF, { waitUntil: 'networkidle' });
        await page.click('#fill-example');
        await page.click('#copy-brief');
        await page.waitForFunction(() => document.getElementById('brief-status').textContent.includes('Đã sao chép'), null, { timeout: 5000 });
        const clip = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n?/g, '\n');
        assert(clip.startsWith('BRIEF DỰ ÁN — AI GRAPHIC STUDIO\n'), 'clipboard thiếu tiêu đề');
        assert(clip.includes('Tên dự án: Trà Mây — ra mắt bộ sưu tập 2026'), 'clipboard thiếu tên dự án');
        assert(clip.includes('- Poster / ấn phẩm chiến dịch') && clip.includes('- Bài trình bày') && clip.includes('- Catalogue'), 'clipboard thiếu đầu ra');
        assert(clip.includes('MỤC TIÊU CHÍNH') && clip.includes('KHÁCH HÀNG MỤC TIÊU') && clip.includes('THÔNG ĐIỆP CHÍNH'), 'clipboard thiếu mục nội dung');
        assert(clip.includes('RÀNG BUỘC & THAM CHIẾU') && clip.includes('Tham chiếu:'), 'clipboard thiếu ràng buộc/tham chiếu');
        assert(clip.includes('ví dụ mẫu/hư cấu chỉ dùng để minh hoạ'), 'clipboard thiếu ghi chú dữ liệu hư cấu');
        const status = await page.locator('#brief-status').innerText();
        assert(status.includes('Đã sao chép toàn bộ brief'), `status=${status}`);
        assert(issues.length === 0, issues.slice(0, 3).join(' | '));
        return `clipboard ${clip.length} ký tự · đủ 6 phần + ghi chú hư cấu`;
      });
    });
  });

  await check('F13', 'Chống XSS: dữ liệu `<img onerror>`, `<script>`, `<svg onload>` chỉ hiện thành chữ trong preview', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 1000 } }, async (context) => {
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(BRIEF, { waitUntil: 'networkidle' });
        await page.fill('#project-name', '<img src=x onerror="window.__xss=1">');
        await page.fill('#brand-name', '<svg/onload=window.__xss=6>');
        await page.fill('#goal', '<script>window.__xss=2</script> mục tiêu');
        await page.fill('#audience', '<b onmouseover="window.__xss=3">khách</b>');
        await page.fill('#message', '<iframe src="javascript:window.__xss=4"></iframe>');
        await page.fill('#constraints', '<img src=x onerror="window.__xss=5">');
        await page.fill('#references', '<math><mtext>ref</mtext></math>');
        await page.locator('label[for="output-poster"]').click();
        await page.locator('label[for="output-deck"]').click();
        await sleep(250);
        const result = await page.evaluate(() => {
          const preview = document.getElementById('brief-preview');
          const tags = Array.from(new Set(Array.from(preview.querySelectorAll('*')).map((el) => el.tagName)));
          return {
            xss: window.__xss,
            tags,
            text: preview.innerText,
            dangerous: preview.querySelectorAll('img, svg, script, iframe, b, math').length
          };
        });
        assert(result.xss === undefined, `XSS đã thực thi: window.__xss=${result.xss}`);
        assert(result.dangerous === 0, `có phần tử lạ được chèn vào preview: ${result.dangerous}`);
        const allowed = ['DIV', 'P', 'H3', 'UL', 'LI', 'SPAN', 'STRONG'];
        for (const tag of result.tags) assert(allowed.includes(tag), `tag lạ trong preview: ${tag}`);
        assert(result.text.includes('<img src=x onerror="window.__xss=1">'), 'project name không hiện nguyên văn thành chữ');
        assert(result.text.includes('<script>window.__xss=2</script>'), 'goal không hiện nguyên văn');
        assert(result.text.includes('<iframe src="javascript:window.__xss=4">'), 'message không hiện nguyên văn');
        assert(issues.length === 0, issues.slice(0, 3).join(' | '));
        return `0 phần tử chèn, 0 script chạy; chỉ tag ${result.tags.join('/')}; chữ giữ nguyên`;
      });
    });
  });

  await check('F14', 'Nháp độc hại trong localStorage được khôi phục an toàn (chỉ textContent)', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 1000 } }, async (context) => {
      await context.addInitScript(() => {
        const evil = '<img src=x onerror="window.__xss=9">';
        localStorage.setItem('ags.brief.v1', JSON.stringify({
          v: 1,
          savedAt: new Date().toISOString(),
          data: { projectName: evil, brandName: evil, projectType: 'campaign', timeline: evil, outputs: ['poster'], goal: evil, audience: evil, message: evil, tone: 'editorial', constraints: evil, references: evil }
        }));
      });
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(BRIEF, { waitUntil: 'networkidle' });
        await sleep(250);
        const r = await page.evaluate(() => ({
          xss: window.__xss,
          imgs: document.querySelectorAll('#brief-preview img').length,
          title: document.querySelector('#brief-preview .preview-sheet-title').textContent,
          draft: document.getElementById('draft-status').textContent,
          fieldValue: document.getElementById('project-name').value
        }));
        assert(r.xss === undefined && r.imgs === 0, `XSS từ nháp: xss=${r.xss}, imgs=${r.imgs}`);
        assert(r.title === '<img src=x onerror="window.__xss=9">', `title=${r.title}`);
        assert(r.fieldValue === r.title, 'input value bị biến dạng');
        assert(r.draft.includes('khôi phục'), `draft=${r.draft}`);
        assert(issues.length === 0, issues.slice(0, 3).join(' | '));
        return 'nháp chứa payload → hiện thành chữ, 0 phần tử chèn, 0 lỗi';
      });
    });
  });

  await check('F15', 'Nháp hỏng trong localStorage bị bỏ qua êm (không lỗi, form trống)', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 1000 } }, async (context) => {
      await context.addInitScript(() => localStorage.setItem('ags.brief.v1', '{không phải-json'));
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(BRIEF, { waitUntil: 'networkidle' });
        await sleep(150);
        const r = await page.evaluate(() => ({
          name: document.getElementById('project-name').value,
          empty: Boolean(document.querySelector('#brief-preview .preview-empty')),
          draftHidden: document.getElementById('draft-status').hidden,
          status: document.getElementById('brief-status').textContent.trim()
        }));
        assert(r.name === '' && r.empty && r.draftHidden, JSON.stringify(r));
        assert(issues.length === 0, issues.slice(0, 3).join(' | '));
        return 'JSON hỏng → bỏ qua, form trống, 0 lỗi console';
      });
    });
  });

  await check('F16', 'localStorage bị chặn: công cụ vẫn chạy, báo “Không lưu được nháp”, không lỗi', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 1000 } }, async (context) => {
      await context.addInitScript(() => {
        Storage.prototype.setItem = function () { throw new DOMException('Bị chặn', 'QuotaExceededError'); };
      });
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(BRIEF, { waitUntil: 'networkidle' });
        await page.click('#fill-example');
        await sleep(150);
        const r = await page.evaluate(() => ({
          draftHidden: document.getElementById('draft-status').hidden,
          draft: document.getElementById('draft-status').textContent.trim(),
          tags: document.querySelectorAll('#brief-preview .preview-tags li').length,
          copyDisabled: document.getElementById('copy-brief').disabled
        }));
        assert(!r.draftHidden && r.draft.includes('Không lưu được nháp'), `draft=${r.draft}`);
        assert(r.tags === 5 && !r.copyDisabled, 'preview/nút bị ảnh hưởng');
        assert(issues.length === 0, `lỗi: ${issues.slice(0, 3).join(' | ')}`);
        return 'báo lỗi lưu nháp thân thiện; preview & nút vẫn hoạt động; 0 lỗi';
      });
    });
  });

  await check('F17', 'Autosave debounce 400ms & flush khi rời trang (pagehide) không mất chữ', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 1000 } }, async (context) => {
      return withPage(context, async (page) => {
        await page.goto(BRIEF, { waitUntil: 'networkidle' });
        await page.fill('#project-name', 'Nháp kiểm thử');
        const immediate = await page.evaluate(() => localStorage.getItem('ags.brief.v1'));
        assert(immediate === null, 'đã lưu ngay trước khi hết debounce');
        await sleep(650);
        const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ags.brief.v1') || 'null'));
        assert(saved && saved.data.projectName === 'Nháp kiểm thử', 'debounce không lưu');
        await page.fill('#project-name', 'Nháp pagehide');
        await page.reload({ waitUntil: 'networkidle' });
        const restored = await page.evaluate(() => ({
          name: document.getElementById('project-name').value,
          draft: document.getElementById('draft-status').textContent
        }));
        assert(restored.name === 'Nháp pagehide', `pagehide không flush: “${restored.name}”`);
        assert(restored.draft.includes('khôi phục'), `draft=${restored.draft}`);
        return 'ngay sau khi gõ: chưa lưu → 650ms: đã lưu → reload tức thì: pagehide flush giữ “Nháp pagehide”';
      });
    });
  });

  await check('F18', 'maxlength các trường đúng thiết kế (80/600/400/500/600/500/80/80)', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 1000 } }, async (context) => {
      return withPage(context, async (page) => {
        await page.goto(BRIEF, { waitUntil: 'networkidle' });
        const attrs = await page.evaluate(() => Object.fromEntries(['project-name', 'brand-name', 'timeline', 'goal', 'audience', 'message', 'constraints', 'references'].map((id) => [id, document.getElementById(id).getAttribute('maxlength')])));
        const expected = { 'project-name': '80', 'brand-name': '80', timeline: '80', goal: '600', audience: '400', message: '500', constraints: '600', references: '500' };
        for (const [id, value] of Object.entries(expected)) assert(attrs[id] === value, `#${id}: maxlength=${attrs[id]}, cần ${value}`);
        return '8 trường đúng giới hạn ký tự';
      });
    });
  });

  /* =====================================================================
     NHÓM 8 — REDUCED MOTION & KHÔNG JAVASCRIPT
     ===================================================================== */
  section('8. prefers-reduced-motion & không JavaScript');
  await check('H1', 'Reduced motion: dừng marquee, ẩn nút pause, reveal hiện ngay không cần cuộn', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, async (context) => {
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await sleep(150);
        const st = await page.evaluate(() => {
          const toggle = document.getElementById('marquee-toggle');
          const band = document.getElementById('format-band');
          const track = document.querySelector('.marquee-track:not([aria-hidden="true"])');
          const faq = document.querySelector('.faq-layout');
          const reveals = document.querySelectorAll('.reveal');
          return {
            toggleVisible: toggle.getClientRects().length > 0,
            toggleDisabled: toggle.disabled,
            paused: band.classList.contains('is-paused'),
            anim: track ? getComputedStyle(track).animationName : 'missing',
            reveals: reveals.length,
            revealsVisible: document.querySelectorAll('.reveal.is-visible').length,
            faqOpacity: faq ? getComputedStyle(faq).opacity : 'missing'
          };
        });
        assert(!st.toggleVisible, 'nút pause không được hiện dưới reduced motion');
        assert(st.toggleDisabled && st.paused, `toggle/paused: ${st.toggleDisabled}/${st.paused}`);
        assert(st.anim === 'none', `animation-name=${st.anim}`);
        assert(st.revealsVisible === st.reveals && st.reveals > 0, `reveal ${st.revealsVisible}/${st.reveals}`);
        assert(st.faqOpacity === '1', `faq opacity=${st.faqOpacity}`);
        assert(issues.length === 0, issues.slice(0, 3).join(' | '));
        return `marquee animation:none · toggle ẩn/disabled · ${st.reveals}/${st.reveals} reveal hiện ngay`;
      });
    });
  });

  await check('H2', 'Reduced motion @320/375/1440: dải định dạng xuống dòng gọn, không tràn ngang, mọi mục nằm trong khung', async () => {
    const details = [];
    for (const width of [320, 375, 1440]) {
      await withContext(browser, { viewport: { width, height: 820 }, reducedMotion: 'reduce' }, async (context) => {
        await withPage(context, async (page) => {
          await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
          const info = await page.evaluate(() => {
            const m = document.querySelector('.marquee');
            const items = Array.from(document.querySelectorAll('.marquee-track:not([aria-hidden="true"]) li'));
            return {
              sw: document.documentElement.scrollWidth,
              iw: window.innerWidth,
              msw: m.scrollWidth,
              mcw: m.clientWidth,
              rows: new Set(items.map((li) => Math.round(li.getBoundingClientRect().top))).size,
              outside: items.filter((li) => {
                const r = li.getBoundingClientRect();
                return r.left < -1 || r.right > window.innerWidth + 1;
              }).length,
              dupHidden: getComputedStyle(document.querySelector('.marquee-track[aria-hidden="true"]')).display
            };
          });
          assert(info.sw <= info.iw + 1, `@${width}: trang tràn ${info.sw}>${info.iw}`);
          assert(info.msw <= info.mcw + 1, `@${width}: marquee tràn ${info.msw}>${info.mcw}`);
          assert(info.outside === 0, `@${width}: ${info.outside} mục vượt khung`);
          assert(info.dupHidden === 'none', `@${width}: track trùng không bị ẩn`);
          details.push(`@${width}: ${info.rows} dòng`);
        });
      });
    }
    return details.join(' · ');
  });

  await check('H3', 'Không JavaScript: nội dung vẫn đọc được, reveal không bị ẩn, brief có noscript-note', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 900 }, javaScriptEnabled: false }, async (context) => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
        const home = await page.evaluate(() => ({
          h1: document.querySelector('h1') ? document.querySelector('h1').innerText.replace(/\s+/g, ' ').trim() : '',
          faqOpacity: getComputedStyle(document.querySelector('.faq-layout')).opacity,
          navDisplay: getComputedStyle(document.getElementById('site-nav')).display,
          jsClass: document.documentElement.classList.contains('js')
        }));
        assert(home.h1.length > 5, 'h1 không hiện');
        assert(home.faqOpacity === '1', `reveal bị ẩn khi không JS: opacity=${home.faqOpacity}`);
        assert(!home.jsClass && home.navDisplay !== 'none', `nav/jsClass: ${JSON.stringify(home)}`);
        await page.goto(BRIEF, { waitUntil: 'load' });
        const note = await page.locator('.noscript-note').innerText().catch(() => '');
        assert(note.includes('JavaScript đang tắt'), `noscript-note=“${note}”`);
        const h1 = await page.locator('h1').innerText();
        assert(h1.includes('Brief rõ trước'), 'brief h1 không hiện');
        return 'trang chủ đọc được, reveal opacity 1, nav ngang hiện; brief hiện noscript-note';
      });
    });
  });

  /* =====================================================================
     NHÓM 9 — ĐIỀU HƯỚNG CHUỖI & ANCHOR SÂU
     ===================================================================== */
  section('9. Điều hướng chuỗi giữa các trang & anchor sâu');
  await check('I1', 'Click nav tuần tự: Trang chủ → Hồ sơ mẫu → Quy trình → Lập brief → Trang chủ', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 900 } }, async (context) => {
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        const steps = [
          ['mau.html', 'Mẫu thật'],
          ['quy-trinh.html', 'Từ tờ brief'],
          ['brief.html', 'Brief rõ trước']
        ];
        for (const [href, h1Part] of steps) {
          await Promise.all([
            page.waitForURL(`**/${href}`, { timeout: 10000 }),
            page.click(`.site-nav .nav-link[href="${href}"]`)
          ]);
          await page.waitForLoadState('networkidle');
          const h1 = (await page.locator('h1').innerText()).replace(/\s+/g, ' ');
          assert(h1.includes(h1Part), `${href}: h1=“${h1}” không chứa “${h1Part}”`);
        }
        await Promise.all([
          page.waitForURL('**/index.html', { timeout: 10000 }),
          page.click('.site-header .brand')
        ]);
        await page.waitForLoadState('networkidle');
        const h1 = (await page.locator('h1').innerText()).replace(/\s+/g, ' ');
        assert(h1.includes('Thiết kế đẹp'), `index: h1=“${h1}”`);
        assert(issues.length === 0, issues.slice(0, 3).join(' | '));
        return '4 lần điều hướng đúng trang, đúng h1, 0 lỗi';
      });
    });
  });

  await check('I2', 'Anchor sâu từ footer: index → quy-trinh.html#kiem-chung cuộn tới đúng mục', async () => {
    return withContext(browser, { viewport: { width: 1440, height: 900 } }, async (context) => {
      return withPage(context, async (page) => {
        await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
        await Promise.all([
          page.waitForURL('**/quy-trinh.html#kiem-chung', { timeout: 10000 }),
          page.click('.site-footer a[href="quy-trinh.html#kiem-chung"]')
        ]);
        await page.waitForFunction(() => {
          const el = document.getElementById('kiem-chung');
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.top < window.innerHeight - 40 && r.bottom > 40;
        }, null, { timeout: 8000 });
        const pos = await page.evaluate(() => ({ y: Math.round(window.scrollY), top: Math.round(document.getElementById('kiem-chung').getBoundingClientRect().top) }));
        return `URL có #kiem-chung · mục nằm trong khung nhìn (scrollY=${pos.y}, top=${pos.top})`;
      });
    });
  });
  section('10. Xưởng thiết kế: dự án, trình biên tập, xuất tệp, lưu trữ, responsive');

  const STUDIO = `${BASE}/studio.html`;
  const STUDIO_KEY = 'ags.studio.v1';
  const studioCard = (page, text) => page.locator('.project-card', { hasText: text });
  const studioExact = (page, name) => {
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return page.locator('.project-card').filter({ has: page.locator('.name-text', { hasText: new RegExp(`^${esc}$`) }) });
  };
  const waitStudio = async (page) => {
    await page.waitForFunction(() => document.documentElement.dataset.studioReady === '1', null, { timeout: 20000 });
    await page.waitForTimeout(150);
  };
  const openStudio = async (page, text) => {
    await studioCard(page, text).locator('[data-action="open"]').first().click();
    await page.waitForSelector('#view-editor:not([hidden])');
    await page.waitForTimeout(180);
  };
  const studioBack = async (page) => {
    await page.locator('#back-btn').click();
    await page.waitForSelector('#view-dashboard:not([hidden])');
    await page.waitForTimeout(140);
  };
  // Đọc pixel qua canvas phụ có willReadFrequently để không tự gây cảnh báo console của Chrome
  const canvasHash = (page) => page.evaluate(() => {
    const c = document.getElementById('preview-canvas');
    const off = document.createElement('canvas');
    off.width = c.width; off.height = c.height;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(c, 0, 0);
    const d = ctx.getImageData(0, 0, off.width, off.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i += 79) h = (h * 31 + d[i]) >>> 0;
    return `${c.width}x${c.height}:${h}`;
  });
  const saveDownload = async (page, trigger, name) => {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), trigger()]);
    const file = path.join(os.tmpdir(), `ags-test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${name}`);
    await dl.saveAs(file);
    return { file, suggested: dl.suggestedFilename(), bytes: fs.statSync(file).size, buf: fs.readFileSync(file) };
  };
  const studioWatch = async (browserRef, fn, options = {}) => {
    const { init = [], ...ctxOptions } = options;
    return withContext(browserRef, { viewport: { width: 1440, height: 950 }, acceptDownloads: true, ...ctxOptions }, async (context) => {
      for (const script of init) await context.addInitScript(script);
      return withPage(context, async (page) => {
        const issues = watch(page);
        await page.goto(STUDIO, { waitUntil: 'load' });
        await waitStudio(page);
        const detail = await fn(page, issues);
        assert(issues.length === 0, `lỗi runtime: ${issues.slice(0, 3).join(' | ')}`);
        return detail;
      });
    });
  };

  await check('J1', 'Bàn làm việc: 3 dự án mẫu Trà Mây (nhãn hư cấu/CC0), bộ lọc và bộ đếm đúng', async () => {
    return studioWatch(browser, async (page) => {
      const s = await page.evaluate(() => {
        const note = document.getElementById('sample-note');
        const r = note.getBoundingClientRect();
        return {
          appHidden: document.getElementById('studio-app').hidden,
          fallbackHidden: document.getElementById('app-fallback').hidden,
          cards: [...document.querySelectorAll('.project-card')].map((c) => c.querySelector('.name-text')?.textContent),
          tags: [...document.querySelectorAll('.project-card .tag-sample')].map((e) => e.textContent),
          count: document.getElementById('dash-count').textContent,
          counts: [...document.querySelectorAll('[data-count-for]')].map((e) => `${e.dataset.countFor}=${e.textContent}`),
          noteHidden: note.hidden,
          noteVisible: r.height > 0,
          noteText: note.textContent,
          emptyHidden: document.getElementById('dash-empty').hidden,
          gridHidden: document.getElementById('project-grid').hidden,
          thumbs: [...document.querySelectorAll('.project-card canvas')].filter((c) => c.width > 1 && c.height > 1).length,
          filters: [...document.querySelectorAll('[data-filter]')].map((b) => `${b.dataset.filter}:${b.getAttribute('aria-pressed')}`)
        };
      });
      assert(s.appHidden === false && s.fallbackHidden === true, 'app chưa hiện hoặc fallback còn hiện');
      assert(s.cards.length === 3 && s.cards.includes('Trà Mây — Poster ra mắt') && s.cards.includes('Trà Mây — Bản tin mùa trà') && s.cards.includes('Trà Mây — Bài trình bày 5 slide'), `cards=${JSON.stringify(s.cards)}`);
      assert(s.tags.length === 3 && s.tags.every((t) => t === 'Dự án mẫu · Hư cấu'), `tags=${JSON.stringify(s.tags)}`);
      assert(s.count === '3 dự án đã lưu trong trình duyệt này (tối đa 40).', `count=${s.count}`);
      assert(['all=3', 'poster=1', 'infographic=1', 'slides=1'].every((t, i) => s.counts[i] === t), `counts=${s.counts}`);
      assert(s.filters.includes('all:true') && s.filters.filter((f) => f.endsWith(':true')).length === 1, `filters=${s.filters}`);
      assert(s.noteHidden === false && s.noteVisible && /thương hiệu hư cấu/.test(s.noteText) && /CC0/.test(s.noteText), `sample-note=${s.noteText}`);
      assert(s.emptyHidden === true && s.gridHidden === false && s.thumbs === 3, `emptyHidden=${s.emptyHidden} gridHidden=${s.gridHidden} thumbs=${s.thumbs}`);
      return '3 thẻ mẫu gắn “Dự án mẫu · Hư cấu” + ghi chú hư cấu/CC0; đếm all=3 poster=1 infographic=1 slides=1; 3 ảnh thu nhỏ đã vẽ';
    });
  });

  await check('J2', 'Tạo dự án mới + đổi tên nội tuyến: validate, cắt 60 ký tự, Escape/Hủy, focus trả về', async () => {
    return studioWatch(browser, async (page) => {
      await page.locator('#new-buttons [data-new="poster"]').click();
      await page.waitForSelector('#view-editor:not([hidden])');
      await page.waitForTimeout(220);
      const created = await page.evaluate(() => ({
        status: document.getElementById('studio-status').textContent,
        name: document.getElementById('project-name').value,
        dashHidden: document.getElementById('view-dashboard').hidden,
        editorHidden: document.getElementById('view-editor').hidden
      }));
      assert(created.editorHidden === false && created.dashHidden === true, `view=${JSON.stringify(created)}`);
      assert(created.status === 'Đã tạo dự án mới: Poster mới.' && created.name === 'Poster mới', `created=${JSON.stringify(created)}`);
      await studioBack(page);
      const dash = await page.evaluate(() => ({
        cards: document.querySelectorAll('.project-card').length,
        first: document.querySelector('.project-card .name-text')?.textContent,
        counts: [...document.querySelectorAll('[data-count-for]')].map((e) => `${e.dataset.countFor}=${e.textContent}`)
      }));
      assert(dash.cards === 4 && dash.first === 'Poster mới', `dash=${JSON.stringify(dash)}`);
      assert(['all=4', 'poster=2', 'infographic=1', 'slides=1'].every((t, i) => dash.counts[i] === t), `counts=${dash.counts}`);

      let c = studioExact(page, 'Poster mới');
      await c.locator('[data-action="rename"]').click();
      await page.waitForTimeout(120);
      const r0 = await page.evaluate(() => {
        const f = document.querySelector('.rename-form:not([hidden])');
        const inp = f.querySelector('[data-rename-input]');
        return {
          focused: document.activeElement === inp, selStart: inp.selectionStart, selEnd: inp.selectionEnd, len: inp.value.length,
          actionsHidden: f.closest('.project-card').querySelector('.project-actions').hidden,
          maxlength: inp.getAttribute('maxlength'), label: inp.getAttribute('aria-label')
        };
      });
      assert(r0.focused && r0.selStart === 0 && r0.selEnd === r0.len && r0.len === 'Poster mới'.length && r0.actionsHidden === true && r0.maxlength === '60' && /Tên mới cho dự án/.test(r0.label), `r0=${JSON.stringify(r0)}`);

      await c.locator('[data-rename-input]').fill('');
      await c.locator('[data-rename-input]').press('Enter');
      await page.waitForTimeout(120);
      const r1 = await page.evaluate(() => {
        const f = document.querySelector('.rename-form:not([hidden])');
        return { stillOpen: !!f, focused: document.activeElement === f?.querySelector('[data-rename-input]'), status: document.getElementById('studio-status').textContent, names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent) };
      });
      assert(r1.stillOpen && r1.focused && r1.status === 'Tên dự án không được để trống.' && r1.names.includes('Poster mới'), `r1=${JSON.stringify(r1)}`);

      await c.locator('[data-rename-input]').fill('   Bản tin   đã đổi tên   ');
      await c.locator('[data-rename-input]').press('Enter');
      await page.waitForTimeout(220);
      const r2 = await page.evaluate((key) => {
        const a = document.activeElement;
        return {
          names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent),
          notice: document.getElementById('dash-notice').textContent,
          focusAction: a?.dataset?.action,
          focusCard: a?.closest('.project-card')?.querySelector('.name-text')?.textContent,
          openForms: document.querySelectorAll('.rename-form:not([hidden])').length,
          saved: JSON.parse(localStorage.getItem(key)).projects.map((p) => p.name)
        };
      }, STUDIO_KEY);
      assert(r2.names.includes('Bản tin đã đổi tên') && !r2.names.includes('Poster mới') && r2.saved.includes('Bản tin đã đổi tên') && r2.openForms === 0, `r2=${JSON.stringify({ names: r2.names, saved: r2.saved, openForms: r2.openForms })}`);
      assert(r2.notice === 'Đã đổi tên dự án thành “Bản tin đã đổi tên”.' && r2.focusAction === 'rename' && r2.focusCard === 'Bản tin đã đổi tên', `notice/focus=${JSON.stringify({ notice: r2.notice, a: r2.focusAction, c: r2.focusCard })}`);

      c = studioExact(page, 'Bản tin đã đổi tên');
      await c.locator('[data-action="rename"]').click();
      await c.locator('[data-rename-input]').fill('B'.repeat(70));
      await c.locator('[data-rename-input]').press('Enter');
      await page.waitForTimeout(220);
      const longName = 'B'.repeat(60);
      const r3 = await page.evaluate(() => ({
        names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent),
        notice: document.getElementById('dash-notice').textContent,
        maxLen: Math.max(...[...document.querySelectorAll('.name-text')].map((e) => e.textContent.length))
      }));
      assert(r3.names.includes(longName) && r3.maxLen === 60 && r3.notice === `Đã đổi tên dự án thành “${longName}”.`, `r3 maxLen=${r3.maxLen} noticeLen=${r3.notice.length}`);

      await studioExact(page, longName).locator('[data-action="rename"]').click();
      await page.waitForTimeout(100);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
      const r4 = await page.evaluate((nm) => {
        const a = document.activeElement;
        return { openForms: document.querySelectorAll('.rename-form:not([hidden])').length, focusAction: a?.dataset?.action, focusCard: a?.closest('.project-card')?.querySelector('.name-text')?.textContent, status: document.getElementById('studio-status').textContent, names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent) };
      }, longName);
      assert(r4.openForms === 0 && r4.focusAction === 'rename' && r4.focusCard === longName && r4.status === 'Đã hủy đổi tên.' && r4.names.includes(longName), `r4=${JSON.stringify({ openForms: r4.openForms, focusAction: r4.focusAction, status: r4.status })}`);

      await studioExact(page, longName).locator('[data-action="rename"]').click();
      await studioExact(page, longName).locator('[data-action="rename-cancel"]').click();
      await page.waitForTimeout(120);
      const r5 = await page.evaluate((nm) => {
        const a = document.activeElement;
        return { openForms: document.querySelectorAll('.rename-form:not([hidden])').length, focusAction: a?.dataset?.action, focusCard: a?.closest('.project-card')?.querySelector('.name-text')?.textContent, status: document.getElementById('studio-status').textContent, names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent) };
      }, longName);
      assert(r5.openForms === 0 && r5.focusAction === 'rename' && r5.focusCard === longName && r5.status === 'Đã hủy đổi tên.' && r5.names.includes(longName), `r5=${JSON.stringify({ openForms: r5.openForms, focusAction: r5.focusAction, status: r5.status })}`);
      return 'tạo “Poster mới” → đổi tên “Bản tin đã đổi tên” (bỏ khoảng trắng thừa); rỗng bị từ chối; 70→60 ký tự; Escape/nút Hủy trả focus nút Đổi tên';
    });
  });

  await check('J3', 'Nhân bản, xóa 2 bước, bộ lọc, XSS tên dự án, lưu sau reload', async () => {
    return studioWatch(browser, async (page) => {
      await studioCard(page, 'Trà Mây — Poster ra mắt').locator('[data-action="duplicate"]').first().click();
      await page.waitForTimeout(200);
      const dup1 = await page.evaluate((key) => {
        const a = document.activeElement;
        const raw = JSON.parse(localStorage.getItem(key));
        const copy = raw.projects.find((p) => p.name === 'Trà Mây — Poster ra mắt (bản sao)');
        return {
          cards: document.querySelectorAll('.project-card').length,
          tags: document.querySelectorAll('.project-card .tag-sample').length,
          notice: document.getElementById('dash-notice').textContent,
          noticeHidden: document.getElementById('dash-notice').hidden,
          focusAction: a?.dataset?.action,
          focusCard: a?.closest('.project-card')?.querySelector('.name-text')?.textContent,
          savedSample: copy ? copy.sample : null,
          savedType: copy ? copy.type : null
        };
      }, STUDIO_KEY);
      assert(dup1.cards === 4 && dup1.tags === 4 && dup1.notice === 'Đã nhân bản thành “Trà Mây — Poster ra mắt (bản sao)”.' && dup1.noticeHidden === false, `dup1=${JSON.stringify({ ...dup1, notice: dup1.notice })}`);
      assert(dup1.focusAction === 'open' && dup1.focusCard === 'Trà Mây — Poster ra mắt (bản sao)', `focus=${dup1.focusAction}/${dup1.focusCard}`);
      assert(dup1.savedSample === true && dup1.savedType === 'poster', `copy lưu sample=${dup1.savedSample} type=${dup1.savedType}`);

      await page.locator('.project-card', { hasText: '(bản sao)' }).first().locator('[data-action="duplicate"]').click();
      await page.waitForTimeout(200);
      const dup2 = await page.evaluate(() => ({
        cards: document.querySelectorAll('.project-card').length,
        tags: document.querySelectorAll('.project-card .tag-sample').length,
        notice: document.getElementById('dash-notice').textContent,
        names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent)
      }));
      assert(dup2.cards === 5 && dup2.tags === 5 && dup2.notice === 'Đã nhân bản thành “Trà Mây — Poster ra mắt (bản sao) 2”.' && dup2.names.includes('Trà Mây — Poster ra mắt (bản sao) 2'), `dup2=${JSON.stringify({ cards: dup2.cards, tags: dup2.tags, notice: dup2.notice })}`);

      // đổi tên bản tin mẫu
      let c = studioExact(page, 'Trà Mây — Bản tin mùa trà');
      await c.locator('[data-action="rename"]').click();
      await c.locator('[data-rename-input]').fill('   Bản tin   đã đổi tên   ');
      await c.locator('[data-rename-input]').press('Enter');
      await page.waitForTimeout(220);
      const renamed = await page.evaluate(() => ({
        names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent),
        notice: document.getElementById('dash-notice').textContent
      }));
      assert(renamed.names.includes('Bản tin đã đổi tên') && !renamed.names.includes('Trà Mây — Bản tin mùa trà') && renamed.notice === 'Đã đổi tên dự án thành “Bản tin đã đổi tên”.', `renamed=${JSON.stringify(renamed)}`);

      const longName = 'B'.repeat(60);
      await studioExact(page, 'Trà Mây — Poster ra mắt (bản sao) 2').locator('[data-action="rename"]').click();
      await studioExact(page, 'Trà Mây — Poster ra mắt (bản sao) 2').locator('[data-rename-input]').fill('B'.repeat(70));
      await studioExact(page, 'Trà Mây — Poster ra mắt (bản sao) 2').locator('[data-rename-input]').press('Enter');
      await page.waitForTimeout(220);
      assert((await page.locator('.name-text', { hasText: new RegExp(`^${longName}$`) }).count()) === 1, 'tên 60 ký tự B không được lưu đúng');

      // xóa 2 bước: mở xác nhận → Escape → nút Hủy → xác nhận
      c = studioExact(page, longName);
      await c.locator('[data-action="delete"]').click();
      await page.waitForTimeout(100);
      const d0 = await page.evaluate(() => {
        const a = document.activeElement;
        const row = document.querySelector('.project-card .confirm-row:not([hidden])');
        return { visible: !!row, focusAction: a?.dataset?.action, actionsHidden: row?.closest('.project-card').querySelector('.project-actions').hidden, text: row?.textContent, label: row?.getAttribute('aria-label') };
      });
      assert(d0.visible && d0.focusAction === 'delete-cancel' && d0.actionsHidden === true && /Xóa “B{60}”\? Thao tác không thể hoàn tác\./.test(d0.text) && /Xác nhận xóa dự án/.test(d0.label), `d0=${JSON.stringify({ visible: d0.visible, focusAction: d0.focusAction, actionsHidden: d0.actionsHidden, label: d0.label })}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
      const d1 = await page.evaluate((nm) => {
        const a = document.activeElement;
        return { confirm: document.querySelectorAll('.confirm-row:not([hidden])').length, focusAction: a?.dataset?.action, focusCard: a?.closest('.project-card')?.querySelector('.name-text')?.textContent, status: document.getElementById('studio-status').textContent, cards: document.querySelectorAll('.project-card').length, still: [...document.querySelectorAll('.name-text')].map((e) => e.textContent).includes(nm) };
      }, longName);
      assert(d1.confirm === 0 && d1.focusAction === 'delete' && d1.focusCard === longName && d1.status === 'Đã hủy xóa dự án.' && d1.cards === 5 && d1.still, `d1=${JSON.stringify({ confirm: d1.confirm, focusAction: d1.focusAction, status: d1.status, cards: d1.cards })}`);
      await studioExact(page, longName).locator('[data-action="delete"]').click();
      await studioExact(page, longName).locator('[data-action="delete-cancel"]').click();
      await page.waitForTimeout(120);
      const d2 = await page.evaluate(() => {
        const a = document.activeElement;
        return { confirm: document.querySelectorAll('.confirm-row:not([hidden])').length, focusAction: a?.dataset?.action, status: document.getElementById('studio-status').textContent, cards: document.querySelectorAll('.project-card').length };
      });
      assert(d2.confirm === 0 && d2.focusAction === 'delete' && d2.status === 'Đã hủy xóa dự án.' && d2.cards === 5, `d2=${JSON.stringify(d2)}`);
      await studioExact(page, longName).locator('[data-action="delete"]').click();
      await studioExact(page, longName).locator('[data-action="delete-confirm"]').click();
      await page.waitForTimeout(250);
      const d3 = await page.evaluate((key) => {
        const a = document.activeElement;
        const saved = JSON.parse(localStorage.getItem(key)).projects.map((p) => p.name);
        return { cards: document.querySelectorAll('.project-card').length, notice: document.getElementById('dash-notice').textContent, focusAction: a?.dataset?.action, saved };
      }, STUDIO_KEY);
      assert(d3.cards === 4 && d3.notice === `Đã xóa dự án “${longName}”.` && d3.focusAction === 'open' && !d3.saved.includes(longName), `d3=${JSON.stringify({ cards: d3.cards, noticeLen: d3.notice.length, focusAction: d3.focusAction, savedLen: d3.saved.length })}`);

      // XSS qua tên dự án
      const xssName = '<img src=x onerror="window.__xss=1"><script>window.__xss2=1</script>';
      const xssExpected = xssName.slice(0, 60);
      const copy1 = 'Trà Mây — Poster ra mắt (bản sao)';
      await studioExact(page, copy1).locator('[data-action="rename"]').click();
      await studioExact(page, copy1).locator('[data-rename-input]').fill(xssName);
      await page.waitForTimeout(100);
      const xssInput = await studioExact(page, copy1).locator('[data-rename-input]').inputValue();
      assert(xssInput === xssExpected && xssInput.length === 60, `input XSS dài ${xssInput.length} (mong đợi 60)`);
      await studioExact(page, copy1).locator('[data-rename-input]').press('Enter');
      await page.waitForTimeout(250);
      const xss = await page.evaluate(([key, expected]) => ({
        found: [...document.querySelectorAll('.name-text')].some((e) => e.textContent === expected),
        injected: document.querySelectorAll('#project-grid img, #project-grid script, .name-text img').length,
        xss: window.__xss,
        xss2: window.__xss2,
        notice: document.getElementById('dash-notice').textContent,
        saved: JSON.parse(localStorage.getItem(key)).projects.some((p) => p.name === expected)
      }), [STUDIO_KEY, xssExpected]);
      assert(xss.found && xss.injected === 0 && xss.xss === undefined && xss.xss2 === undefined && xss.notice === `Đã đổi tên dự án thành “${xssExpected}”.` && xss.saved === true, `xss=${JSON.stringify(xss)}`);

      // bộ lọc
      const counts = await page.evaluate(() => ({ counts: [...document.querySelectorAll('[data-count-for]')].map((e) => `${e.dataset.countFor}=${e.textContent}`), cards: document.querySelectorAll('.project-card').length }));
      assert(counts.cards === 4 && ['all=4', 'poster=2', 'infographic=1', 'slides=1'].every((t, i) => counts.counts[i] === t), `counts=${JSON.stringify(counts)}`);
      await page.locator('[data-filter="poster"]').click();
      await page.waitForTimeout(150);
      const f1 = await page.evaluate(() => ({
        cards: [...document.querySelectorAll('.project-card .name-text')].map((e) => e.textContent),
        pressed: [...document.querySelectorAll('[data-filter]')].map((b) => `${b.dataset.filter}:${b.getAttribute('aria-pressed')}`),
        status: document.getElementById('studio-status').textContent,
        noticeHidden: document.getElementById('dash-notice').hidden,
        emptyHidden: document.getElementById('dash-empty').hidden
      }));
      assert(f1.cards.length === 2 && f1.cards.includes('Trà Mây — Poster ra mắt') && f1.cards.includes(xssExpected) && f1.pressed.includes('poster:true') && f1.pressed.includes('all:false') && f1.status === 'Đang lọc: Poster (2 dự án).' && f1.noticeHidden === true && f1.emptyHidden === true, `f1=${JSON.stringify({ cards: f1.cards.length, pressed: f1.pressed, status: f1.status })}`);
      await page.locator('[data-filter="slides"]').click();
      await page.waitForTimeout(150);
      const f2 = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.project-card .name-text')].map((e) => e.textContent), pressed: [...document.querySelectorAll('[data-filter]')].map((b) => `${b.dataset.filter}:${b.getAttribute('aria-pressed')}`), status: document.getElementById('studio-status').textContent }));
      assert(f2.cards.length === 1 && f2.cards[0] === 'Trà Mây — Bài trình bày 5 slide' && f2.status === 'Đang lọc: Bài trình bày (1 dự án).' && f2.pressed.includes('slides:true') && f2.pressed.includes('poster:false'), `f2=${JSON.stringify(f2)}`);
      await page.locator('[data-filter="infographic"]').click();
      await page.waitForTimeout(150);
      await studioExact(page, 'Bản tin đã đổi tên').locator('[data-action="delete"]').click();
      await studioExact(page, 'Bản tin đã đổi tên').locator('[data-action="delete-confirm"]').click();
      await page.waitForTimeout(220);
      const f3 = await page.evaluate(() => ({
        cards: document.querySelectorAll('.project-card').length,
        emptyHidden: document.getElementById('dash-empty').hidden,
        emptyText: document.getElementById('dash-empty-text').textContent,
        gridHidden: document.getElementById('project-grid').hidden,
        count: document.getElementById('dash-count').textContent,
        info: document.querySelector('[data-count-for="infographic"]').textContent,
        all: document.querySelector('[data-count-for="all"]').textContent,
        sampleHidden: document.getElementById('sample-note').hidden,
        filtersVisible: document.getElementById('project-filters').getBoundingClientRect().height > 0
      }));
      assert(f3.cards === 0 && f3.emptyHidden === false && f3.emptyText === 'Không có dự án Infographic nào. Chuyển bộ lọc sang “Tất cả” hoặc tạo dự án mới.' && f3.gridHidden === true && f3.info === '0' && f3.all === '3' && f3.count === '3 dự án đã lưu trong trình duyệt này (tối đa 40).' && f3.sampleHidden === false && f3.filtersVisible === true, `f3=${JSON.stringify(f3)}`);
      await page.locator('[data-filter="all"]').click();
      await page.waitForTimeout(150);
      const f4 = await page.evaluate(() => ({ cards: document.querySelectorAll('.project-card').length, emptyHidden: document.getElementById('dash-empty').hidden, gridHidden: document.getElementById('project-grid').hidden, pressed: [...document.querySelectorAll('[data-filter]')].map((b) => `${b.dataset.filter}:${b.getAttribute('aria-pressed')}`), status: document.getElementById('studio-status').textContent }));
      assert(f4.cards === 3 && f4.emptyHidden === true && f4.gridHidden === false && f4.pressed.includes('all:true') && f4.status === 'Đang lọc: tất cả (3 dự án).', `f4=${JSON.stringify(f4)}`);

      await page.waitForTimeout(500);
      await page.reload({ waitUntil: 'load' });
      await waitStudio(page);
      const persisted = await page.evaluate(() => ({ cards: document.querySelectorAll('.project-card').length, names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent) }));
      assert(persisted.cards === 3 && persisted.names.includes(xssExpected) && persisted.names.includes('Trà Mây — Poster ra mắt') && persisted.names.includes('Trà Mây — Bài trình bày 5 slide'), `persisted=${JSON.stringify({ cards: persisted.cards, names: persisted.names.map((n) => n.slice(0, 24)) })}`);
      return 'nhân bản “(bản sao)” rồi “(bản sao) 2”; xóa có xác nhận + Escape/Hủy giữ dự án; tên XSS chỉ hiện dạng chữ, không chạy; lọc poster/slides/infographic + trạng thái rỗng; reload giữ nguyên';
    });
  });

  await check('J4', 'Trình biên tập Poster: 4 theme đổi ảnh thật + giữ sau reload, sửa tiêu đề đổi ảnh, tên dự án, ẩn PPTX', async () => {
    return studioWatch(browser, async (page) => {
      await openStudio(page, 'Trà Mây — Poster ra mắt');
      const paper = await canvasHash(page);
      const pressedPaper = await page.locator('#theme-picker [data-theme="paper"]').getAttribute('aria-pressed');
      assert(pressedPaper === 'true', `theme mặc định paper aria-pressed=${pressedPaper}`);
      const hashes = { paper };
      let prev = paper;
      for (const theme of ['clay', 'ink', 'pine']) {
        await page.locator(`#theme-picker [data-theme="${theme}"]`).click();
        await page.waitForTimeout(240);
        const h = await canvasHash(page);
        const pressed = await page.evaluate(() => [...document.querySelectorAll('#theme-picker [data-theme]')].map((b) => `${b.dataset.theme}:${b.getAttribute('aria-pressed')}`));
        assert(h !== prev, `theme ${theme} không đổi ảnh (${prev} → ${h})`);
        assert(pressed.includes(`${theme}:true`) && pressed.includes('paper:false') && pressed.filter((p) => p.endsWith(':true')).length === 1, `aria-pressed=${pressed}`);
        hashes[theme] = h;
        prev = h;
      }
      assert(new Set(Object.values(hashes)).size === 4, `4 theme phải khác nhau: ${JSON.stringify(hashes)}`);
      await page.locator('[data-path="poster.title"]').fill('Sương núi thức dậy');
      await page.waitForTimeout(160);
      const afterTitle = await canvasHash(page);
      assert(afterTitle !== prev, 'sửa tiêu đề không vẽ lại ảnh xem trước');
      await page.waitForTimeout(650);
      await page.reload({ waitUntil: 'load' });
      await waitStudio(page);
      await openStudio(page, 'Trà Mây — Poster ra mắt');
      const after = await page.evaluate(() => {
        const c = document.getElementById('preview-canvas');
        const off = document.createElement('canvas');
        off.width = 4; off.height = 4;
        const octx = off.getContext('2d', { willReadFrequently: true });
        octx.drawImage(c, 0, 0);
        const d = octx.getImageData(2, 2, 1, 1).data;
        return {
          pressed: [...document.querySelectorAll('#theme-picker [data-theme]')].map((b) => `${b.dataset.theme}:${b.getAttribute('aria-pressed')}`),
          corner: [d[0], d[1], d[2]].join(','),
          meta: document.getElementById('editor-meta').textContent,
          title: document.querySelector('[data-path="poster.title"]')?.value,
          pptxHidden: document.getElementById('export-pptx').hidden,
          pptxDisplay: getComputedStyle(document.getElementById('export-pptx')).display,
          pngHidden: document.getElementById('export-png').hidden,
          pdfHidden: document.getElementById('export-pdf').hidden
        };
      });
      assert(after.pressed.includes('pine:true') && after.pressed.filter((p) => p.endsWith(':true')).length === 1 && after.corner === '23,61,51', `theme sau reload=${JSON.stringify({ pressed: after.pressed, corner: after.corner })}`);
      assert(after.meta.startsWith('Poster · 1080×1350 px (4:5) · 1 trang') && /Dự án mẫu · Thương hiệu hư cấu/.test(after.meta), `meta=${after.meta}`);
      assert(after.title === 'Sương núi thức dậy', `tiêu đề sau reload=“${after.title}”`);
      assert(after.pptxHidden === true || after.pptxDisplay === 'none', `export-pptx phải ẩn với poster (hidden=${after.pptxHidden}, display=${after.pptxDisplay})`);
      assert(after.pngHidden === false && after.pdfHidden === false, `export PNG/PDF phải hiện (png=${after.pngHidden}, pdf=${after.pdfHidden})`);

      await page.locator('#project-name').fill('');
      await page.locator('#project-name').press('Tab');
      await page.waitForTimeout(650);
      const n1 = await page.evaluate(() => ({ name: document.getElementById('project-name').value, state: document.getElementById('save-state').dataset.state }));
      assert(n1.name === 'Poster chưa đặt tên' && n1.state === 'saved', `tên rỗng=${JSON.stringify(n1)}`);
      await page.locator('#project-name').fill('X'.repeat(80));
      await page.waitForTimeout(120);
      const n2 = await page.evaluate(() => ({ len: document.getElementById('project-name').value.length, value: document.getElementById('project-name').value }));
      assert(n2.len === 60 && /^X+$/.test(n2.value), `cắt tên=${n2.len}`);
      await page.locator('#project-name').press('Enter');
      await page.waitForTimeout(600);
      const n3 = await page.evaluate(() => ({ state: document.getElementById('save-state').dataset.state, save: document.getElementById('save-state').textContent }));
      assert(n3.state === 'saved' && /^Đã lưu · /.test(n3.save), `save-state=${JSON.stringify(n3)}`);
      return 'paper→clay→ink→pine: 4 ảnh khác nhau; sửa tiêu đề đổi ảnh; reload giữ pine (nền 23,61,51) + tiêu đề; tên rỗng→“Poster chưa đặt tên”, 80→60 ký tự; PPTX ẩn với poster';
    });
  });
  await check('J5', 'Trình biên tập Bài trình bày: điều hướng slide, thêm 4 bố cục, tối đa 8, xóa có xác nhận, di chuyển, tối thiểu 1, lưu sau reload', async () => {
    return studioWatch(browser, async (page) => {
      await openStudio(page, 'Bài trình bày 5 slide');
      const nav0 = await page.evaluate(() => ({
        prev: document.getElementById('prev-slide').disabled,
        next: document.getElementById('next-slide').disabled,
        pos: document.getElementById('slide-pos').textContent,
        active: document.querySelector('.slide-item.is-active .slide-pick')?.id,
        cur: document.getElementById('slide-pick-0').getAttribute('aria-current'),
        curOthers: [...document.querySelectorAll('.slide-pick')].slice(1).map((b) => b.getAttribute('aria-current')),
        thumbs: [...document.querySelectorAll('.slide-thumb')].map((c) => `${c.width}x${c.height}`),
        managerText: document.querySelector('.slide-manager')?.textContent || ''
      }));
      assert(nav0.prev === true && nav0.next === false && nav0.pos === 'Slide 1 / 5' && nav0.active === 'slide-pick-0' && nav0.cur === 'true' && nav0.curOthers.every((v) => v == null), `nav0=${JSON.stringify(nav0)}`);
      assert(!/\bnull\b|\bundefined\b/.test(nav0.managerText), `slide-manager lộ chữ null/undefined: ${nav0.managerText.slice(0, 200)}`);
      assert(nav0.thumbs.length === 5 && nav0.thumbs.every((t) => /^21[12]x11[89]$/.test(t)), `thumbs=${JSON.stringify(nav0.thumbs)}`);

      for (let i = 0; i < 4; i += 1) { await page.locator('#next-slide').click(); await page.waitForTimeout(70); }
      const navEnd = await page.evaluate(() => ({ active: document.activeElement?.id, prev: document.getElementById('prev-slide').disabled, next: document.getElementById('next-slide').disabled, pos: document.getElementById('slide-pos').textContent }));
      assert(navEnd.pos === 'Slide 5 / 5' && navEnd.next === true && navEnd.prev === false && navEnd.active === 'prev-slide', `cuối=${JSON.stringify(navEnd)}`);
      for (let i = 0; i < 4; i += 1) { await page.locator('#prev-slide').click(); await page.waitForTimeout(70); }
      const navStart = await page.evaluate(() => ({ active: document.activeElement?.id, prev: document.getElementById('prev-slide').disabled, next: document.getElementById('next-slide').disabled, pos: document.getElementById('slide-pos').textContent }));
      assert(navStart.pos === 'Slide 1 / 5' && navStart.prev === true && navStart.next === false && navStart.active === 'next-slide', `đầu=${JSON.stringify(navStart)}`);

      const layoutSpecs = [
        ['cover', ['kicker', 'title', 'accent', 'body', 'footer', 'notes'], { kicker: 'HỒ SƠ KIỂM THỬ', title: 'Bìa kiểm thử', accent: 'một dòng nhấn', body: 'Câu dẫn cho bìa.', footer: 'Chân trang bìa', notes: 'Ghi chú bìa kiểm thử.' }],
        ['stats', ['kicker', 'title', 'stats.0.value', 'stats.0.label', 'stats.0.note', 'stats.1.value', 'stats.1.label', 'stats.1.note', 'stats.2.value', 'stats.2.label', 'stats.2.note', 'body', 'notes'], { kicker: 'BẢN TIN KIỂM THỬ', title: 'Số liệu kiểm thử', body: 'Nguồn: dữ liệu kiểm thử', notes: 'Ghi chú số liệu.' }],
        ['quote', ['kicker', 'title', 'body', 'notes'], { kicker: 'TRÍCH DẪN KIỂM THỬ', title: 'Câu nói đáng nhớ.', body: 'Người nói kiểm thử', notes: 'Ghi chú trích dẫn.' }],
        ['closing', ['kicker', 'title', 'accent', 'body', 'footer', 'notes'], { kicker: 'LỜI CẢM ƠN', title: 'Cùng nhau pha', accent: 'một tuần trà mới.', body: 'Hẹn gặp ở buổi trà tới.', footer: 'Trà Mây · Kiểm thử', notes: 'Ghi chú kết thúc: cảm ơn người nghe.' }]
      ];
      let prevHash = await canvasHash(page);
      for (const [layout, expectPaths, fills] of layoutSpecs.slice(0, 3)) {
        const n = await page.locator('.slide-item').count();
        await page.locator('#new-slide-layout').selectOption(layout);
        await page.locator('#add-slide-btn').click();
        await page.waitForTimeout(240);
        const st = await page.evaluate((idx) => {
          const a = document.activeElement;
          return {
            count: document.querySelectorAll('.slide-item').length,
            active: document.querySelector('.slide-item.is-active .slide-pick')?.id,
            focus: a?.id,
            listCount: document.querySelectorAll('#inspector-fields .studio-list .item-card').length,
            paths: [...document.querySelectorAll('#inspector-fields [data-path]')].map((e) => e.dataset.path.replace(`slides.slides.${idx}.`, '')),
            pos: document.getElementById('slide-pos').textContent
          };
        }, n);
        const curHash = await canvasHash(page);
        assert(st.count === n + 1 && st.active === `slide-pick-${n}` && st.focus === `slide-pick-${n}` && st.pos === `Slide ${n + 1} / ${n + 1}`, `layout ${layout}: thêm slide=${JSON.stringify(st)}`);
        assert(expectPaths.length === st.paths.length && expectPaths.every((p) => st.paths.includes(p)), `layout ${layout}: paths=${JSON.stringify(st.paths)}`);
        if (layout === 'stats') assert(st.listCount === 3, `layout stats: ${st.listCount} mục số liệu (mong đợi 3)`);
        assert(curHash !== prevHash, `layout ${layout}: ảnh xem trước không đổi`);
        prevHash = curHash;
        for (const [key, value] of Object.entries(fills)) {
          await page.locator(`[data-path="slides.slides.${n}.${key}"]`).fill(value);
        }
        await page.waitForTimeout(140);
        const afterHash = await canvasHash(page);
        assert(afterHash !== prevHash, `layout ${layout}: điền nội dung không vẽ lại ảnh`);
        prevHash = afterHash;
      }

      const max8 = await page.evaluate(() => ({
        count: document.querySelectorAll('.slide-item').length,
        addDisabled: document.getElementById('add-slide-btn').disabled,
        hint: document.getElementById('editor-panel').textContent,
        addButtons: document.querySelectorAll('[data-action="add-slide"]').length,
        pos: document.getElementById('slide-pos').textContent
      }));
      assert(max8.count === 8 && max8.addDisabled === true && /Đã đạt tối đa 8 slide\./.test(max8.hint) && max8.addButtons === 1 && max8.pos === 'Slide 8 / 8', `max8=${JSON.stringify({ count: max8.count, addDisabled: max8.addDisabled, pos: max8.pos })}`);

      await page.locator('#slide-delete-btn').click();
      await page.waitForTimeout(120);
      const d0 = await page.evaluate(() => {
        const row = document.querySelector('.confirm-slide');
        return { exists: !!row, hidden: row ? row.hidden : true, focus: document.activeElement?.id, text: row?.textContent, role: row?.getAttribute('role'), label: row?.getAttribute('aria-label') };
      });
      assert(d0.exists && d0.hidden === false && d0.focus === 'slide-delete-cancel' && /Xóa slide 8/.test(d0.text) && d0.role === 'group' && /Xác nhận xóa slide/.test(d0.label), `xác nhận xóa slide=${JSON.stringify(d0)}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
      const d1 = await page.evaluate(() => ({ confirmExists: !!document.querySelector('.confirm-slide'), focus: document.activeElement?.id, status: document.getElementById('studio-status').textContent, count: document.querySelectorAll('.slide-item').length }));
      assert(!d1.confirmExists && d1.focus === 'slide-delete-btn' && d1.status === 'Đã hủy xóa slide.' && d1.count === 8, `Escape xóa slide=${JSON.stringify(d1)}`);
      await page.locator('#slide-delete-btn').click();
      await page.waitForTimeout(80);
      await page.locator('#slide-delete-cancel').click();
      await page.waitForTimeout(120);
      const d2 = await page.evaluate(() => ({ confirmExists: !!document.querySelector('.confirm-slide'), focus: document.activeElement?.id, status: document.getElementById('studio-status').textContent }));
      assert(!d2.confirmExists && d2.focus === 'slide-delete-btn' && d2.status === 'Đã hủy xóa slide.', `Hủy xóa slide=${JSON.stringify(d2)}`);
      await page.locator('#slide-delete-btn').click();
      await page.waitForTimeout(80);
      await page.locator('#slide-delete-confirm').click();
      await page.waitForTimeout(240);
      const d3 = await page.evaluate(() => ({
        count: document.querySelectorAll('.slide-item').length,
        focus: document.activeElement?.id,
        active: document.querySelector('.slide-item.is-active .slide-pick')?.id,
        status: document.getElementById('studio-status').textContent,
        pos: document.getElementById('slide-pos').textContent,
        addDisabled: document.getElementById('add-slide-btn').disabled,
        cur: [...document.querySelectorAll('.slide-pick')].filter((b) => b.getAttribute('aria-current') === 'true').map((b) => b.id)
      }));
      assert(d3.count === 7 && d3.focus === 'slide-pick-6' && d3.active === 'slide-pick-6' && d3.pos === 'Slide 7 / 7' && d3.addDisabled === false && d3.status === 'Đã xóa slide 8. Còn 7 slide.' && d3.cur.length === 1 && d3.cur[0] === 'slide-pick-6', `xóa slide=${JSON.stringify(d3)}`);

      // thêm slide kết thúc
      await page.locator('#new-slide-layout').selectOption('closing');
      await page.locator('#add-slide-btn').click();
      await page.waitForTimeout(240);
      const stC = await page.evaluate(() => ({
        count: document.querySelectorAll('.slide-item').length,
        focus: document.activeElement?.id,
        paths: [...document.querySelectorAll('#inspector-fields [data-path]')].map((e) => e.dataset.path),
        addDisabled: document.getElementById('add-slide-btn').disabled,
        addHint: document.getElementById('editor-panel').textContent
      }));
      assert(stC.count === 8 && stC.focus === 'slide-pick-7' && stC.addDisabled === true && /Đã đạt tối đa 8 slide\./.test(stC.addHint) && stC.paths.length === 6 && ['kicker', 'title', 'accent', 'body', 'footer', 'notes'].every((k) => stC.paths.includes(`slides.slides.7.${k}`)), `closing paths=${JSON.stringify(stC.paths)}`);
      const beforeClose = await canvasHash(page);
      for (const [k, v] of Object.entries(layoutSpecs[3][2])) {
        await page.locator(`[data-path="slides.slides.7.${k}"]`).fill(v);
      }
      await page.waitForTimeout(150);
      const afterClose = await canvasHash(page);
      assert(afterClose !== beforeClose, 'điền slide kết thúc không vẽ lại ảnh');

      await page.locator('#slide-up-7').click();
      await page.waitForTimeout(260);
      const mv = await page.evaluate(() => ({
        focus: document.activeElement?.id,
        activeIdx: [...document.querySelectorAll('.slide-item')].findIndex((li) => li.classList.contains('is-active')),
        title: document.querySelector('#inspector-fields [data-path$=".title"]')?.value,
        notes: document.querySelector('#inspector-fields [data-path$=".notes"]')?.value,
        status: document.getElementById('studio-status').textContent,
        upDisabled: document.getElementById('slide-up-6')?.disabled,
        downDisabled: document.getElementById('slide-down-6')?.disabled,
        pos: document.getElementById('slide-pos').textContent
      }));
      assert(mv.activeIdx === 6 && mv.focus === 'slide-up-6' && mv.title === 'Cùng nhau pha' && mv.notes.includes('cảm ơn người nghe') && mv.status === 'Đã chuyển slide sang vị trí 7.' && mv.upDisabled === false && mv.downDisabled === false && mv.pos === 'Slide 7 / 8', `chuyển lên=${JSON.stringify(mv)}`);
      await page.locator('#slide-down-6').click();
      await page.waitForTimeout(260);
      const mv2 = await page.evaluate(() => ({
        focus: document.activeElement?.id,
        activeIdx: [...document.querySelectorAll('.slide-item')].findIndex((li) => li.classList.contains('is-active')),
        title: document.querySelector('#inspector-fields [data-path$=".title"]')?.value,
        downDisabled: document.getElementById('slide-down-7')?.disabled,
        status: document.getElementById('studio-status').textContent
      }));
      assert(mv2.activeIdx === 7 && mv2.focus === 'slide-pick-7' && mv2.title === 'Cùng nhau pha' && mv2.downDisabled === true && mv2.status === 'Đã chuyển slide sang vị trí 8.', `chuyển xuống=${JSON.stringify(mv2)}`);
      await page.locator('#slide-up-7').click();
      await page.waitForTimeout(260);

      // lưu + reload
      await page.waitForTimeout(650);
      await page.reload({ waitUntil: 'load' });
      await waitStudio(page);
      await openStudio(page, 'Bài trình bày 5 slide');
      const afterReload = await page.evaluate(() => ({ count: document.querySelectorAll('.slide-item').length, pos: document.getElementById('slide-pos').textContent }));
      assert(afterReload.count === 8 && afterReload.pos === 'Slide 1 / 8', `sau reload=${JSON.stringify(afterReload)}`);
      await page.locator('#slide-pick-6').click();
      await page.waitForTimeout(200);
      const persistedSlide = await page.evaluate(() => ({
        title: document.querySelector('#inspector-fields [data-path$=".title"]')?.value,
        notes: document.querySelector('#inspector-fields [data-path$=".notes"]')?.value,
        meta: document.getElementById('editor-meta').textContent
      }));
      assert(persistedSlide.title === 'Cùng nhau pha' && persistedSlide.notes.includes('cảm ơn người nghe'), `slide 7 sau reload=${JSON.stringify(persistedSlide)}`);
      assert(/Dự án mẫu · Thương hiệu hư cấu/.test(persistedSlide.meta), `meta slide=${persistedSlide.meta}`);

      // bộ mới: 3 slide khởi tạo, xóa tới 1 thì chặn
      await studioBack(page);
      await page.locator('#new-buttons [data-new="slides"]').click();
      await page.waitForSelector('#view-editor:not([hidden])');
      await page.waitForTimeout(260);
      const fresh = await page.evaluate(() => ({
        count: document.querySelectorAll('.slide-item').length,
        pick: document.querySelector('.slide-pick')?.id,
        delDisabled: document.getElementById('slide-delete-btn')?.disabled,
        name: document.getElementById('project-name').value,
        titles: [...document.querySelectorAll('.slide-excerpt')].map((e) => e.textContent.trim()),
        kinds: [...document.querySelectorAll('.slide-kind')].map((e) => e.textContent.trim()),
        pos: document.getElementById('slide-pos').textContent
      }));
      assert(fresh.count === 3 && fresh.pick === 'slide-pick-0' && fresh.delDisabled === false && fresh.name === 'Bài trình bày mới' && fresh.pos === 'Slide 1 / 3' && fresh.kinds.join('|') === 'Bìa|Nội dung chính|Kết thúc' && fresh.titles.every((t) => t.length > 0), `bộ mới=${JSON.stringify(fresh)}`);
      for (let target = 3; target > 1; target -= 1) {
        await page.locator('#slide-delete-btn').click();
        await page.waitForTimeout(80);
        await page.locator('#slide-delete-confirm').click();
        await page.waitForTimeout(240);
      }
      const single = await page.evaluate(() => ({
        count: document.querySelectorAll('.slide-item').length,
        pick: document.querySelector('.slide-pick')?.id,
        delDisabled: document.getElementById('slide-delete-btn')?.disabled,
        hint: document.getElementById('editor-panel').textContent,
        prev: document.getElementById('prev-slide').disabled,
        next: document.getElementById('next-slide').disabled,
        pos: document.getElementById('slide-pos').textContent,
        addDisabled: document.getElementById('add-slide-btn').disabled,
        upDisabled: document.getElementById('slide-up-0').disabled,
        downDisabled: document.getElementById('slide-down-0').disabled
      }));
      assert(single.count === 1 && single.pick === 'slide-pick-0' && single.delDisabled === true && /Cần giữ ít nhất 1 slide\./.test(single.hint) && single.prev === true && single.next === true && single.pos === 'Slide 1 / 1' && single.addDisabled === false && single.upDisabled === true && single.downDisabled === true, `còn 1 slide=${JSON.stringify({ count: single.count, delDisabled: single.delDisabled, pos: single.pos, prev: single.prev, next: single.next, addDisabled: single.addDisabled })}`);
      return '5 slide mẫu: đầu/cuối chuyển focus đúng; thêm cover/stats/quote/closing đúng đường dẫn trường + vẽ lại ảnh; đủ 8 chặn thêm; xóa hỏi xác nhận (Escape/Hủy giữ slide); đổi thứ tự lên/xuống giữ nội dung; reload giữ 8 slide; bộ mới 3 slide → xóa còn 1 thì chặn';
    });
  });
  await check('J6', 'Xuất Poster thật: PNG 1080×1350 và PDF 1 trang raster đúng khổ 540×675pt', async () => {
    return studioWatch(browser, async (page) => {
      await openStudio(page, 'Trà Mây — Poster ra mắt');
      const png = await saveDownload(page, () => page.locator('#export-png').click(), 'poster.png');
      await page.waitForTimeout(180);
      const pngStatus = await page.locator('#export-status').textContent();
      const pngState = await page.locator('#export-status').getAttribute('data-state');
      assert(png.bytes > 10000 && png.suggested === 'tra-may-poster-ra-mat-poster.png', `PNG=${JSON.stringify({ bytes: png.bytes, suggested: png.suggested })}`);
      assert(png.buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && png.buf.readUInt32BE(16) === 1080 && png.buf.readUInt32BE(20) === 1350, `PNG header=${png.buf.subarray(0, 8).toString('hex')} ${png.buf.readUInt32BE(16)}×${png.buf.readUInt32BE(20)}`);
      assert(/^Đã tải tra-may-poster-ra-mat-poster\.png · 1080×1350 px · /.test(pngStatus) && pngState === 'ok', `status PNG=“${pngStatus}” state=${pngState}`);

      const pdf = await saveDownload(page, () => page.locator('#export-pdf').click(), 'poster.pdf');
      await page.waitForTimeout(180);
      const pdfStatus = await page.locator('#export-status').textContent();
      const pdfState = await page.locator('#export-status').getAttribute('data-state');
      const text = pdf.buf.toString('latin1');
      const pages = (text.match(/\/Type\s*\/Page\b/g) || []).length;
      assert(pdf.bytes > 20000 && pdf.suggested === 'tra-may-poster-ra-mat.pdf' && text.startsWith('%PDF-'), `PDF=${JSON.stringify({ bytes: pdf.bytes, suggested: pdf.suggested, head: text.slice(0, 8) })}`);
      assert(pages === 1 && /\/Producer \(jsPDF 4\.2\.1\)/.test(text) && /\/MediaBox \[0 0 540\. 675\.\]/.test(text), `PDF pages=${pages} producer=${/\/Producer \(jsPDF 4\.2\.1\)/.test(text)} mediabox=${/\/MediaBox \[0 0 540\. 675\.\]/.test(text)}`);
      assert(/^Đã tải tra-may-poster-ra-mat\.pdf · 1 trang ảnh raster · /.test(pdfStatus) && pdfState === 'ok', `status PDF=“${pdfStatus}” state=${pdfState}`);
      return `PNG ${png.bytes} B (1080×1350, chữ ký IHDR đúng) · PDF ${pdf.bytes} B (1 trang, jsPDF 4.2.1, MediaBox 540×675pt)`;
    });
  });

  await check('J7', 'Xuất Bài trình bày thật: PNG slide 1 1920×1080, PDF 5 trang 960×540pt, PPTX 5 slide native + ghi chú, không có ảnh nhúng', async () => {
    return studioWatch(browser, async (page) => {
      await openStudio(page, 'Trà Mây — Bài trình bày 5 slide');
      const png = await saveDownload(page, () => page.locator('#export-png').click(), 'slides.png');
      await page.waitForTimeout(180);
      const pngStatus = await page.locator('#export-status').textContent();
      assert(png.bytes > 10000 && png.suggested === 'tra-may-bai-trinh-bay-5-slide-slide-01.png' && png.buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && png.buf.readUInt32BE(16) === 1920 && png.buf.readUInt32BE(20) === 1080, `PNG=${JSON.stringify({ bytes: png.bytes, suggested: png.suggested, w: png.buf.readUInt32BE(16), h: png.buf.readUInt32BE(20) })}`);
      assert(/^Đã tải tra-may-bai-trinh-bay-5-slide-slide-01\.png · 1920×1080 px · /.test(pngStatus), `status PNG=“${pngStatus}”`);

      const pdf = await saveDownload(page, () => page.locator('#export-pdf').click(), 'slides.pdf');
      await page.waitForTimeout(180);
      const pdfStatus = await page.locator('#export-status').textContent();
      const pdfText = pdf.buf.toString('latin1');
      const pages = (pdfText.match(/\/Type\s*\/Page\b/g) || []).length;
      const dct = (pdfText.match(/\/DCTDecode\b/g) || []).length;
      const boxes = (pdfText.match(/\/MediaBox \[0 0 960\. 540\.\]/g) || []).length;
      assert(pdf.bytes > 50000 && pdf.suggested === 'tra-may-bai-trinh-bay-5-slide.pdf' && pdfText.startsWith('%PDF-'), `PDF=${JSON.stringify({ bytes: pdf.bytes, suggested: pdf.suggested })}`);
      assert(pages === 5 && dct === 5 && boxes === 5, `PDF pages=${pages} DCTDecode=${dct} MediaBox960x540=${boxes}`);
      assert(/^Đã tải tra-may-bai-trinh-bay-5-slide\.pdf · 5 trang ảnh raster · /.test(pdfStatus), `status PDF=“${pdfStatus}”`);

      const pptx = await saveDownload(page, () => page.locator('#export-pptx').click(), 'slides.pptx');
      await page.waitForTimeout(180);
      const pptxStatus = await page.locator('#export-status').textContent();
      const pptxState = await page.locator('#export-status').getAttribute('data-state');
      assert(pptx.bytes > 20000 && pptx.suggested === 'tra-may-bai-trinh-bay-5-slide.pptx' && pptx.buf.subarray(0, 4).toString('hex') === '504b0304', `PPTX=${JSON.stringify({ bytes: pptx.bytes, suggested: pptx.suggested, magic: pptx.buf.subarray(0, 4).toString('hex') })}`);
      assert(/^Đã tải tra-may-bai-trinh-bay-5-slide\.pptx · 5 slide native kèm ghi chú · /.test(pptxStatus) && pptxState === 'ok', `status PPTX=“${pptxStatus}” state=${pptxState}`);

      const ex = fs.mkdtempSync(path.join(os.tmpdir(), 'ags-pptx-'));
      try {
        const tar = spawnSync('tar.exe', ['-xf', pptx.file, '-C', ex], { encoding: 'utf8' });
        assert(tar.status === 0, `không giải nén được PPTX: ${tar.stderr || tar.stdout}`);
        const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.relative(ex, path.join(dir, e.name)).replace(/\\/g, '/')]);
        const files = walk(ex);
        const required = ['[Content_Types].xml', 'ppt/presentation.xml', ...[1, 2, 3, 4, 5].flatMap((n) => [`ppt/slides/slide${n}.xml`, `ppt/notesSlides/notesSlide${n}.xml`])];
        const missing = required.filter((f) => !files.includes(f));
        assert(missing.length === 0, `thiếu tệp trong PPTX: ${missing.join(', ')}`);
        assert(!files.some((f) => f.startsWith('ppt/media/')), `PPTX có ảnh nhúng: ${files.filter((f) => f.startsWith('ppt/media/')).join(', ')}`);
        const pres = fs.readFileSync(path.join(ex, 'ppt', 'presentation.xml'), 'utf8');
        assert((pres.match(/<p:sldId\b/g) || []).length === 5, `presentation.xml có ${(pres.match(/<p:sldId\b/g) || []).length} sldId (mong đợi 5)`);
        const ct = fs.readFileSync(path.join(ex, '[Content_Types].xml'), 'utf8');
        for (let n = 1; n <= 5; n += 1) assert(ct.includes(`/ppt/slides/slide${n}.xml`), `[Content_Types].xml thiếu override slide${n}`);
        const slideXml = [1, 2, 3, 4, 5].map((n) => fs.readFileSync(path.join(ex, 'ppt', 'slides', `slide${n}.xml`), 'utf8'));
        assert(slideXml.every((x) => !x.includes('<p:pic')), 'có <p:pic trong slide XML');
        const s1 = slideXml[0];
        for (const t of ['TRÀ MÂY · LỨA TRÀ 2026', 'Sương núi,', 'trong từng chén', 'trà.']) assert(s1.includes(t), `slide1.xml thiếu chữ “${t}”`);
        const notes1 = fs.readFileSync(path.join(ex, 'ppt', 'notesSlides', 'notesSlide1.xml'), 'utf8');
        assert(notes1.includes('Chào cả nhà'), 'notesSlide1.xml thiếu ghi chú thuyết trình');
        const r = await page.evaluate(() => ({ status: document.getElementById('editor-status').textContent, state: document.getElementById('editor-status').dataset.status }));
        assert(r.status === 'Sẵn sàng xuất' && r.state === 'ready', `trạng thái dự án sau xuất=${JSON.stringify(r)}`);
        return `PNG ${png.bytes} B · PDF ${pdf.bytes} B (5 trang, 5 DCTDecode, MediaBox 960×540) · PPTX ${pptx.bytes} B: 5 sldId, 5 slide + 5 notes XML, 0 ảnh nhúng/media, có chữ tiếng Việt + ghi chú; trạng thái “Sẵn sàng xuất”`;
      } finally {
        fs.rmSync(ex, { recursive: true, force: true });
      }
    });
  });

  await check('J8', 'Xuất Infographic thật: PNG 1080×1620 và PDF 1 trang raster 540×810pt; không có nút PPTX', async () => {
    return studioWatch(browser, async (page) => {
      await openStudio(page, 'Trà Mây — Bản tin mùa trà');
      const hidden = await page.evaluate(() => ({ hidden: document.getElementById('export-pptx').hidden, display: getComputedStyle(document.getElementById('export-pptx')).display }));
      assert(hidden.hidden === true || hidden.display === 'none', `export-pptx phải ẩn với infographic: ${JSON.stringify(hidden)}`);
      const png = await saveDownload(page, () => page.locator('#export-png').click(), 'info.png');
      await page.waitForTimeout(180);
      const pngStatus = await page.locator('#export-status').textContent();
      assert(png.bytes > 10000 && png.suggested === 'tra-may-ban-tin-mua-tra-infographic.png' && png.buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && png.buf.readUInt32BE(16) === 1080 && png.buf.readUInt32BE(20) === 1620, `PNG=${JSON.stringify({ bytes: png.bytes, suggested: png.suggested, w: png.buf.readUInt32BE(16), h: png.buf.readUInt32BE(20) })}`);
      assert(/^Đã tải tra-may-ban-tin-mua-tra-infographic\.png · 1080×1620 px · /.test(pngStatus), `status PNG=“${pngStatus}”`);
      const pdf = await saveDownload(page, () => page.locator('#export-pdf').click(), 'info.pdf');
      await page.waitForTimeout(180);
      const pdfStatus = await page.locator('#export-status').textContent();
      const text = pdf.buf.toString('latin1');
      const pages = (text.match(/\/Type\s*\/Page\b/g) || []).length;
      assert(pdf.bytes > 20000 && pdf.suggested === 'tra-may-ban-tin-mua-tra.pdf' && text.startsWith('%PDF-'), `PDF=${JSON.stringify({ bytes: pdf.bytes, suggested: pdf.suggested })}`);
      assert(pages === 1 && /\/MediaBox \[0 0 540\. 810\.\]/.test(text) && /\/Producer \(jsPDF 4\.2\.1\)/.test(text), `PDF pages=${pages} mediabox540x810=${/\/MediaBox \[0 0 540\. 810\.\]/.test(text)}`);
      assert(/^Đã tải tra-may-ban-tin-mua-tra\.pdf · 1 trang ảnh raster · /.test(pdfStatus) && (await page.locator('#export-status').getAttribute('data-state')) === 'ok', `status PDF=“${pdfStatus}”`);
      return `PNG ${png.bytes} B (1080×1620) · PDF ${pdf.bytes} B (1 trang, MediaBox 540×810pt, jsPDF 4.2.1)`;
    });
  });
  await check('J9', 'Lưu trữ hỏng & dữ liệu rác: không crash, cảnh báo rõ, tạo dự án thay thế an toàn, chuẩn hoá mục rác', async () => {
    return studioWatch(browser, async (page) => {
      const cases = [
        ['JSON hỏng', '{not json'],
        ['sai cấu trúc', JSON.stringify({ version: 1, seeded: true, projects: 'oops' })],
        ['mảng gốc', '[]']
      ];
      for (const [label, raw] of cases) {
        await page.evaluate(([key, value]) => localStorage.setItem(key, value), [STUDIO_KEY, raw]);
        await page.reload({ waitUntil: 'load' });
        await waitStudio(page);
        const s = await page.evaluate((key) => {
          const banner = document.getElementById('storage-banner');
          return {
            bannerHidden: banner.hidden,
            banner: banner.textContent,
            cards: document.querySelectorAll('.project-card').length,
            emptyHidden: document.getElementById('dash-empty').hidden,
            emptyText: document.getElementById('dash-empty-text').textContent,
            count: document.getElementById('dash-count').textContent,
            raw: localStorage.getItem(key)
          };
        }, STUDIO_KEY);
        assert(s.bannerHidden === false && /bị hỏng/.test(s.banner) && /Đã hiểu/.test(s.banner), `${label}: banner=${s.banner}`);
        assert(s.cards === 0 && s.emptyHidden === false && /Chưa có dự án nào/.test(s.emptyText) && /^0 dự án/.test(s.count), `${label}: cards=${s.cards} emptyHidden=${s.emptyHidden} count=${s.count}`);
        assert(s.raw === raw, `${label}: dữ liệu gốc bị ghi đè (${String(s.raw).slice(0, 30)})`);
        await page.getByRole('button', { name: 'Đã hiểu' }).click();
        assert(await page.evaluate(() => document.getElementById('storage-banner').hidden), `${label}: bấm “Đã hiểu” không ẩn banner`);
      }

      await page.evaluate(([key, value]) => localStorage.setItem(key, value), [STUDIO_KEY, '{not json']);
      await page.reload({ waitUntil: 'load' });
      await waitStudio(page);
      assert(await page.evaluate(() => !document.getElementById('storage-banner').hidden), 'banner không hiện lại sau reload');
      await page.locator('#new-buttons [data-new="poster"]').click();
      await page.waitForSelector('#view-editor:not([hidden])');
      await page.waitForTimeout(250);
      await studioBack(page);
      const afterCreate = await page.evaluate((key) => {
        const saved = JSON.parse(localStorage.getItem(key));
        return {
          cards: document.querySelectorAll('.project-card').length,
          names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent),
          bannerHidden: document.getElementById('storage-banner').hidden,
          seeded: saved.seeded, n: saved.projects.length, type: saved.projects[0].type
        };
      }, STUDIO_KEY);
      assert(afterCreate.cards === 1 && afterCreate.names[0] === 'Poster mới' && afterCreate.seeded === true && afterCreate.n === 1 && afterCreate.type === 'poster' && afterCreate.bannerHidden === true, `tạo đè dữ liệu hỏng=${JSON.stringify(afterCreate)}`);
      await page.waitForTimeout(500);
      await page.reload({ waitUntil: 'load' });
      await waitStudio(page);
      const afterReload = await page.evaluate(() => ({ cards: document.querySelectorAll('.project-card').length, bannerHidden: document.getElementById('storage-banner').hidden }));
      assert(afterReload.cards === 1 && afterReload.bannerHidden === true, `sau reload=${JSON.stringify(afterReload)}`);

      const garbage = {
        version: 1,
        seeded: true,
        projects: [
          null,
          'abc',
          42,
          { id: 'garbage!!', type: 'nope', name: '   ', theme: '??', slides: { slides: 'bad' } },
          { id: 'ok-proj-1', name: 'Hợp lệ', type: 'infographic', theme: 'clay', infographic: { title: 'T', stats: [{ value: '1' }, null, 5] } }
        ]
      };
      await page.evaluate(([key, value]) => localStorage.setItem(key, value), [STUDIO_KEY, JSON.stringify(garbage)]);
      await page.reload({ waitUntil: 'load' });
      await waitStudio(page);
      const g = await page.evaluate(() => ({
        cards: document.querySelectorAll('.project-card').length,
        bannerHidden: document.getElementById('storage-banner').hidden,
        okCard: !!document.querySelector('.project-card[data-id="ok-proj-1"]'),
        emptyHidden: document.getElementById('dash-empty').hidden
      }));
      assert(g.cards === 5 && g.bannerHidden === true && g.okCard === true && g.emptyHidden === true, `rác=${JSON.stringify(g)}`);
      await page.locator('.project-card[data-id="ok-proj-1"] [data-action="open"]').click();
      await page.waitForSelector('#view-editor:not([hidden])');
      await page.waitForTimeout(220);
      const gInfo = await page.evaluate(() => ({
        items: document.querySelectorAll('.studio-list .item-card').length,
        theme: document.querySelector('#theme-picker [data-theme="clay"]')?.getAttribute('aria-pressed'),
        title: document.querySelector('[data-path="infographic.title"]')?.value,
        name: document.getElementById('project-name').value
      }));
      assert(gInfo.items === 3 && gInfo.theme === 'true' && gInfo.title === 'T' && gInfo.name === 'Hợp lệ', `chuẩn hoá infographic=${JSON.stringify(gInfo)}`);
      return '3 kiểu dữ liệu hỏng (JSON/sai cấu trúc/mảng): banner “bị hỏng” + “Đã hiểu”, 0 thẻ + trạng thái rỗng, dữ liệu gốc giữ nguyên; tạo “Poster mới” thay thế an toàn, reload không seed lại; mục rác bị loại/chuẩn hoá (infographic 3 số liệu, theme clay, tiêu đề T)';
    });
  });

  await check('J10', 'Hết dung lượng lưu trữ (QuotaExceeded): cảnh báo đầy, giữ chỉnh sửa trong bộ nhớ, phục hồi và lưu lại được', async () => {
    const init = () => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (window.__quotaFail) throw new DOMException('quota', 'QuotaExceededError');
        return orig.call(this, k, v);
      };
    };
    return studioWatch(browser, async (page) => {
      const seed = await page.evaluate(() => ({ cards: document.querySelectorAll('.project-card').length, bannerHidden: document.getElementById('storage-banner').hidden }));
      assert(seed.cards === 3 && seed.bannerHidden === true, `seed=${JSON.stringify(seed)}`);
      await page.evaluate(() => { window.__quotaFail = true; });
      await openStudio(page, 'Trà Mây — Poster ra mắt');
      const h0 = await canvasHash(page);
      await page.locator('[data-path="poster.title"]').fill('Sương mai');
      await page.waitForTimeout(700);
      const q = await page.evaluate((key) => ({
        save: document.getElementById('save-state').textContent,
        state: document.getElementById('save-state').dataset.state,
        bannerHidden: document.getElementById('storage-banner').hidden,
        banner: document.getElementById('storage-banner').textContent,
        savedTitle: JSON.parse(localStorage.getItem(key)).projects.find((p) => p.type === 'poster').poster.title
      }), STUDIO_KEY);
      assert(q.state === 'error' && q.save === 'Chưa lưu được' && q.bannerHidden === false && /đã đầy/.test(q.banner) && q.savedTitle !== 'Sương mai', `quota=${JSON.stringify(q)}`);
      await page.getByRole('button', { name: 'Đã hiểu' }).click();
      assert(await page.evaluate(() => document.getElementById('storage-banner').hidden), 'bấm “Đã hiểu” không ẩn banner');
      await page.locator('[data-path="poster.title"]').fill('Sương mai lần 2');
      await page.waitForTimeout(700);
      const q2 = await page.evaluate(() => ({ bannerHidden: document.getElementById('storage-banner').hidden, state: document.getElementById('save-state').dataset.state, title: document.querySelector('[data-path="poster.title"]').value }));
      assert(q2.bannerHidden === true && q2.state === 'error' && q2.title === 'Sương mai lần 2', `lỗi lặp lại=${JSON.stringify(q2)}`);
      await page.evaluate(() => { window.__quotaFail = false; });
      await page.locator('[data-path="poster.title"]').fill('Sương mai đã lưu');
      await page.waitForTimeout(700);
      const q3 = await page.evaluate((key) => ({
        save: document.getElementById('save-state').textContent,
        state: document.getElementById('save-state').dataset.state,
        bannerHidden: document.getElementById('storage-banner').hidden,
        savedTitle: JSON.parse(localStorage.getItem(key)).projects.find((p) => p.type === 'poster').poster.title
      }), STUDIO_KEY);
      assert(q3.state === 'saved' && /^Đã lưu · /.test(q3.save) && q3.bannerHidden === true && q3.savedTitle === 'Sương mai đã lưu', `phục hồi=${JSON.stringify(q3)}`);
      await page.waitForTimeout(200);
      await page.reload({ waitUntil: 'load' });
      await waitStudio(page);
      await openStudio(page, 'Trà Mây — Poster ra mắt');
      const after = await page.evaluate(() => ({ title: document.querySelector('[data-path="poster.title"]').value, bannerHidden: document.getElementById('storage-banner').hidden }));
      assert(after.title === 'Sương mai đã lưu' && after.bannerHidden === true && (await canvasHash(page)) !== h0, `sau reload=${JSON.stringify(after)}`);
      return 'khi đầy: “Chưa lưu được” + banner “đã đầy”, dữ liệu cũ chưa bị ghi; “Đã hiểu” ẩn banner, lỗi lặp không bật lại; có chỗ → “Đã lưu · …”, reload giữ “Sương mai đã lưu” và ảnh đổi';
    }, { init: [init] });
  });

  await check('J11', 'Trình duyệt chặn localStorage: vẫn dùng 3 dự án mẫu trong bộ nhớ, cảnh báo rõ, vẫn xuất PNG được, reload mất thay đổi', async () => {
    const init = () => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() { throw new DOMException('blocked', 'SecurityError'); }
      });
    };
    return studioWatch(browser, async (page) => {
      const s0 = await page.evaluate(() => ({
        bannerHidden: document.getElementById('storage-banner').hidden,
        banner: document.getElementById('storage-banner').textContent,
        cards: document.querySelectorAll('.project-card').length,
        status: document.getElementById('studio-status').textContent,
        sampleTags: document.querySelectorAll('.project-card .tag-sample').length
      }));
      assert(s0.bannerHidden === false && /chặn lưu trữ cục bộ/.test(s0.banner) && /Đã hiểu/.test(s0.banner), `banner=${s0.banner}`);
      assert(s0.cards === 3 && s0.sampleTags === 3 && /3 dự án/.test(s0.status), `cards=${s0.cards} tags=${s0.sampleTags} status=${s0.status}`);
      await page.locator('#new-buttons [data-new="poster"]').click();
      await page.waitForSelector('#view-editor:not([hidden])');
      await page.waitForTimeout(220);
      const s1 = await page.evaluate(() => ({ save: document.getElementById('save-state').textContent, state: document.getElementById('save-state').dataset.state, bannerHidden: document.getElementById('storage-banner').hidden }));
      assert(s1.save === 'Chưa lưu được' && s1.state === 'error' && s1.bannerHidden === false, `dự án mới=${JSON.stringify(s1)}`);
      await page.locator('[data-path="poster.title"]').fill('Không lưu được');
      await page.waitForTimeout(700);
      const st = await page.evaluate(() => ({ save: document.getElementById('save-state').textContent, state: document.getElementById('save-state').dataset.state, banner: document.getElementById('storage-banner').textContent, bannerHidden: document.getElementById('storage-banner').hidden }));
      assert(st.save === 'Chưa lưu được' && st.state === 'error' && st.bannerHidden === false && /chặn lưu trữ cục bộ/.test(st.banner), `sau chỉnh sửa=${JSON.stringify({ save: st.save, state: st.state, bannerHidden: st.bannerHidden })}`);
      const png = await saveDownload(page, () => page.locator('#export-png').click(), 'blocked.png');
      await page.waitForTimeout(180);
      assert(png.bytes > 10000 && /\.png$/.test(png.suggested) && png.buf.subarray(0, 4).toString('hex') === '89504e47' && (await page.locator('#export-status').getAttribute('data-state')) === 'ok', `PNG khi bị chặn=${JSON.stringify({ bytes: png.bytes, suggested: png.suggested })}`);
      await studioBack(page);
      assert((await page.locator('.project-card').count()) === 4, 'không có 4 thẻ trong bộ nhớ');
      await page.reload({ waitUntil: 'load' });
      await waitStudio(page);
      const s2 = await page.evaluate(() => ({ cards: document.querySelectorAll('.project-card').length, bannerHidden: document.getElementById('storage-banner').hidden }));
      assert(s2.cards === 3 && s2.bannerHidden === false, `sau reload=${JSON.stringify(s2)}`);
      return 'banner “chặn lưu trữ cục bộ”; 3 dự án mẫu dùng được trong bộ nhớ; dự án mới “Chưa lưu được” nhưng vẫn xuất PNG thật; reload quay về 3 mẫu + banner';
    }, { init: [init] });
  });
  await check('J12', 'Xưởng thiết kế responsive 320–1440: không tràn ngang, vùng chạm ≥44px ở 375px, điều khiển vẫn dùng được', async () => {
    return studioWatch(browser, async (page) => {
      const widths = [320, 375, 768, 1024, 1440];
      const measure = () => {
        const out = [];
        const selector = 'button, a.btn, a.nav-link, .nav-link, .filter-btn, .cap-tab, summary, select, input:not([type=checkbox]), label.choice, .slide-pick, .theme-btn, .project-link, .brand, .nav-cta';
        document.querySelectorAll(selector).forEach((el) => {
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) return;
          if (el.closest('[hidden]')) return;
          if (el.classList.contains('skip-link')) return;
          if (rect.width < 44 || rect.height < 44) {
            out.push(`${el.tagName.toLowerCase()}#${el.id || ''}.${String(el.className || '').split(' ').join('.')} ${Math.round(rect.width)}x${Math.round(rect.height)} text="${(el.textContent || '').trim().slice(0, 24)}"`);
          }
        });
        return { small: out, total: document.querySelectorAll(selector).length, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      };
      const report = {};
      for (const width of widths) {
        await page.setViewportSize({ width, height: width < 600 ? 812 : 950 });
        await page.waitForTimeout(160);
        const dash = await page.evaluate(measure);
        assert(dash.overflow === 0, `dashboard ${width}px tràn ngang ${dash.overflow}px`);
        if (width === 375) assert(dash.small.length === 0, `dashboard 375px vùng chạm nhỏ: ${dash.small.slice(0, 4).join(' | ')}`);
        report[width] = { dash: dash.overflow };
        for (const [type, text] of [['poster', 'Trà Mây — Poster ra mắt'], ['infographic', 'Trà Mây — Bản tin mùa trà'], ['slides', 'Trà Mây — Bài trình bày 5 slide']]) {
          await openStudio(page, text);
          const ed = await page.evaluate(measure);
          assert(ed.overflow === 0, `${type} ${width}px tràn ngang ${ed.overflow}px`);
          if (width === 375) assert(ed.small.length === 0, `${type} 375px vùng chạm nhỏ: ${ed.small.slice(0, 4).join(' | ')}`);
          report[width][type] = ed.overflow;
          await studioBack(page);
        }
      }
      await page.setViewportSize({ width: 375, height: 812 });
      await page.waitForTimeout(160);
      await page.locator('.project-card', { hasText: 'Bản tin mùa trà' }).locator('[data-action="rename"]').click();
      await page.waitForTimeout(140);
      const rename = await page.evaluate(measure);
      assert(rename.overflow === 0 && rename.small.length === 0, `rename 375px: overflow=${rename.overflow} small=${rename.small.slice(0, 4).join(' | ')}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
      await page.locator('.project-card', { hasText: 'Bản tin mùa trà' }).locator('[data-action="delete"]').click();
      await page.waitForTimeout(140);
      const del = await page.evaluate(measure);
      assert(del.overflow === 0 && del.small.length === 0, `delete-confirm 375px: overflow=${del.overflow} small=${del.small.slice(0, 4).join(' | ')}`);
      await page.keyboard.press('Escape');
      await page.setViewportSize({ width: 1440, height: 950 });
      return `dashboard + poster/infographic/slides ở 320/375/768/1024/1440px: tràn ngang 0; 375px cả 6 trạng thái (kể cả đổi tên/xác nhận xóa): 0 vùng chạm <44px`;
    });
  });

  await check('J13', 'Giảm chuyển động & không JavaScript: vẫn dùng được editor; thông báo noscript rõ ràng, không tràn ngang', async () => {
    const rm = await studioWatch(browser, async (page) => {
      const m0 = await page.evaluate(() => ({
        matches: matchMedia('(prefers-reduced-motion: reduce)').matches,
        html: getComputedStyle(document.documentElement).scrollBehavior,
        btn: getComputedStyle(document.querySelector('#new-buttons .new-btn')).transitionDuration,
        card: getComputedStyle(document.querySelector('.project-card')).transitionDuration,
        anim: getComputedStyle(document.querySelector('#new-buttons .new-btn')).animationDuration,
        filter: getComputedStyle(document.querySelector('.studio-filter')).transitionDuration
      }));
      assert(m0.matches === true && m0.html === 'auto' && parseFloat(m0.btn) <= 0.001 && parseFloat(m0.card) <= 0.001 && parseFloat(m0.anim) <= 0.001 && parseFloat(m0.filter) <= 0.001, `reduced-motion=${JSON.stringify(m0)}`);
      await page.locator('#new-buttons [data-new="infographic"]').click();
      await page.waitForSelector('#view-editor:not([hidden])');
      await page.waitForTimeout(240);
      const h0 = await canvasHash(page);
      await page.locator('[data-path="infographic.title"]').fill('Chuyển động giảm');
      await page.waitForTimeout(180);
      const mm = await page.evaluate(() => ({ items: document.querySelectorAll('.studio-list .item-card').length, title: document.querySelector('[data-path="infographic.title"]').value }));
      assert((await canvasHash(page)) !== h0 && mm.items >= 3 && mm.title === 'Chuyển động giảm', `editor giảm chuyển động=${JSON.stringify(mm)}`);
      return 'giảm chuyển động: transition/animation ≈ 0, editor vẫn vẽ lại ảnh khi sửa';
    }, { reducedMotion: 'reduce' });

    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    let nj;
    try {
      nj = await withPage(ctx, async (page) => {
        await page.goto(STUDIO, { waitUntil: 'load' });
        const n0 = await page.evaluate(() => {
          const note = document.querySelector('.studio-noscript');
          const rect = note ? note.getBoundingClientRect() : null;
          const app = document.getElementById('studio-app');
          return {
            h1: document.querySelector('h1')?.textContent,
            noteExists: !!note,
            noteText: note?.textContent,
            noteVisible: !!rect && rect.width > 0 && rect.height > 0,
            links: [...document.querySelectorAll('.studio-noscript a')].map((a) => a.getAttribute('href')),
            appHidden: app.hidden,
            appHeight: app.getBoundingClientRect().height,
            fallbackHidden: document.getElementById('app-fallback').hidden,
            navLinks: [...document.querySelectorAll('.site-nav .nav-link')].filter((a) => a.getBoundingClientRect().height > 0).length,
            overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth
          };
        });
        assert(n0.noteExists && n0.noteVisible && /Xưởng thiết kế cần JavaScript/.test(n0.noteText) && n0.links.includes('mau.html') && n0.links.includes('brief.html'), `noscript=${JSON.stringify({ exists: n0.noteExists, visible: n0.noteVisible, links: n0.links })}`);
        assert(n0.appHidden === true && n0.appHeight === 0 && n0.fallbackHidden === true, `app/fallback khi không JS: appHidden=${n0.appHidden} appHeight=${n0.appHeight} fallbackHidden=${n0.fallbackHidden}`);
        assert(/Thiết kế ngay/.test(n0.h1) && n0.navLinks === 5 && n0.overflowX === 0, `desktop không JS: h1=${n0.h1} nav=${n0.navLinks} overflow=${n0.overflowX}`);
        await page.setViewportSize({ width: 375, height: 800 });
        await page.waitForTimeout(180);
        const n1 = await page.evaluate(() => {
          const note = document.querySelector('.studio-noscript');
          const r = note.getBoundingClientRect();
          return { overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, noteVisible: r.height > 0 && r.left >= 0 && r.right <= window.innerWidth, noteWidth: Math.round(r.width) };
        });
        assert(n1.overflowX === 0 && n1.noteVisible === true && n1.noteWidth > 250, `noscript 375px=${JSON.stringify(n1)}`);
        return 'không JS: thông báo “Xưởng thiết kế cần JavaScript” hiện rõ, link mau.html + brief.html, app ẩn, nav 5 link, 375px không tràn';
      });
    } finally {
      await ctx.close();
    }
    return `${rm}; ${nj}`;
  });

  await check('J14', 'Thư viện xuất lỗi tải (chặn jsPDF/PPTX): báo lỗi rõ tiếng Việt, nút phục hồi, thử lại thành công', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true });
    const consoleErrors = [];
    const pageErrors = [];
    const failed = [];
    try {
      const page = await ctx.newPage();
      page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); if (m.type() === 'warning') consoleErrors.push(`[warn] ${m.text()}`); });
      page.on('pageerror', (e) => pageErrors.push(String(e)));
      page.on('requestfailed', (r) => failed.push(`${r.url()} :: ${r.failure()?.errorText}`));
      await page.route('**/assets/vendor/jspdf.umd.min.js', (route) => route.abort());
      await page.goto(STUDIO, { waitUntil: 'load' });
      await waitStudio(page);
      await openStudio(page, 'Trà Mây — Poster ra mắt');
      await page.locator('#export-pdf').click();
      await page.waitForFunction(() => document.getElementById('export-status').dataset.state === 'error', null, { timeout: 15000 });
      const f1 = await page.evaluate(() => ({
        text: document.getElementById('export-status').textContent,
        state: document.getElementById('export-status').dataset.state,
        btnDisabled: document.getElementById('export-pdf').disabled,
        busy: document.getElementById('export-pdf').getAttribute('aria-busy'),
        backDisabled: document.getElementById('back-btn').disabled,
        barBusy: document.getElementById('export-bar').getAttribute('aria-busy'),
        label: document.querySelector('#export-pdf [data-export-label]').textContent,
        pngLabel: document.querySelector('#export-png [data-export-label]').textContent,
        pptxLabel: document.querySelector('#export-pptx [data-export-label]').textContent
      }));
      assert(f1.text === 'Không xuất được PDF: Không tải được thư viện xuất PDF (assets/vendor/jspdf.umd.min.js). Hãy thử lại.' && f1.state === 'error', `lỗi PDF=${JSON.stringify(f1)}`);
      assert(f1.btnDisabled === false && f1.busy === 'false' && f1.backDisabled === false && f1.barBusy === 'false' && f1.label === 'Xuất PDF' && f1.pngLabel === 'Xuất PNG' && f1.pptxLabel === 'Xuất PPTX', `nút chưa phục hồi=${JSON.stringify(f1)}`);
      await page.unroute('**/assets/vendor/jspdf.umd.min.js');
      const pdf = await saveDownload(page, () => page.locator('#export-pdf').click(), 'retry.pdf');
      await page.waitForTimeout(180);
      const pStatus = await page.locator('#export-status').textContent();
      const pState = await page.locator('#export-status').getAttribute('data-state');
      assert(pdf.bytes > 20000 && pdf.suggested === 'tra-may-poster-ra-mat.pdf' && pdf.buf.subarray(0, 5).toString() === '%PDF-' && /^Đã tải tra-may-poster-ra-mat\.pdf · 1 trang ảnh raster · /.test(pStatus) && pState === 'ok', `thử lại PDF=${JSON.stringify({ bytes: pdf.bytes, suggested: pdf.suggested, pStatus, pState })}`);

      await studioBack(page);
      await page.route('**/assets/vendor/pptxgen.bundle.js', (route) => route.abort());
      await openStudio(page, 'Bài trình bày 5 slide');
      await page.locator('#export-pptx').click();
      await page.waitForFunction(() => document.getElementById('export-status').dataset.state === 'error', null, { timeout: 15000 });
      const f2 = await page.evaluate(() => ({
        text: document.getElementById('export-status').textContent,
        btnDisabled: document.getElementById('export-pptx').disabled,
        busy: document.getElementById('export-pptx').getAttribute('aria-busy'),
        backDisabled: document.getElementById('back-btn').disabled,
        label: document.querySelector('#export-pptx [data-export-label]').textContent
      }));
      assert(f2.text === 'Không xuất được PPTX: Không tải được thư viện xuất PPTX (assets/vendor/pptxgen.bundle.js). Hãy thử lại.' && f2.btnDisabled === false && f2.busy === 'false' && f2.backDisabled === false && f2.label === 'Xuất PPTX', `lỗi PPTX=${JSON.stringify(f2)}`);
      await page.unroute('**/assets/vendor/pptxgen.bundle.js');
      const pptx = await saveDownload(page, () => page.locator('#export-pptx').click(), 'retry.pptx');
      await page.waitForTimeout(180);
      const xStatus = await page.locator('#export-status').textContent();
      const xState = await page.locator('#export-status').getAttribute('data-state');
      assert(pptx.bytes > 20000 && pptx.suggested === 'tra-may-bai-trinh-bay-5-slide.pptx' && pptx.buf.subarray(0, 4).toString('hex') === '504b0304' && /^Đã tải tra-may-bai-trinh-bay-5-slide\.pptx · 5 slide native kèm ghi chú · /.test(xStatus) && xState === 'ok', `thử lại PPTX=${JSON.stringify({ bytes: pptx.bytes, suggested: pptx.suggested, xStatus, xState })}`);
      assert(pageErrors.length === 0, `pageerror: ${pageErrors.join(' | ')}`);
      assert(consoleErrors.length > 0 && consoleErrors.length <= 4 && consoleErrors.every((t) => /Failed to load resource|ERR_FAILED|net::/i.test(t)), `console ngoài dự kiến: ${consoleErrors.join(' | ')}`);
      assert(failed.length === 2 && failed.every((t) => /assets\/vendor\/(jspdf\.umd\.min|pptxgen\.bundle)\.js/.test(t)), `request lỗi ngoài dự kiến: ${failed.join(' | ')}`);
      return `chặn jsPDF → lỗi rõ + nút phục hồi → thử lại PDF ${pdf.bytes} B OK; chặn PptxGenJS → lỗi rõ → thử lại PPTX ${pptx.bytes} B OK; 0 pageerror, đúng 2 request lỗi dự kiến`;
    } finally {
      await ctx.close();
    }
  });

  await check('J15', 'Giới hạn 40 dự án: tạo 37 dự án qua UI đủ 40 tên duy nhất; chặn tạo/nhân bản kèm thông báo; xóa 1 thì tạo lại được', async () => {
    return studioWatch(browser, async (page) => {
      for (let i = 0; i < 37; i += 1) {
        await page.locator('#new-buttons [data-new="poster"]').click();
        await page.waitForSelector('#view-editor:not([hidden])');
        await page.locator('#back-btn').click();
        await page.waitForSelector('#view-dashboard:not([hidden])');
      }
      await page.waitForTimeout(200);
      const c40 = await page.evaluate((key) => ({
        cards: document.querySelectorAll('.project-card').length,
        count: document.getElementById('dash-count').textContent,
        saved: JSON.parse(localStorage.getItem(key)).projects.length,
        names: [...document.querySelectorAll('.name-text')].map((e) => e.textContent),
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth
      }), STUDIO_KEY);
      assert(c40.cards === 40 && c40.saved === 40 && /^40 dự án/.test(c40.count) && c40.overflowX === 0, `đủ 40=${JSON.stringify({ cards: c40.cards, saved: c40.saved, count: c40.count, overflowX: c40.overflowX })}`);
      assert(new Set(c40.names).size === 40 && c40.names.includes('Poster mới') && c40.names.includes('Poster mới 37') && !c40.names.includes('Poster mới 38'), `tên=${JSON.stringify({ unique: new Set(c40.names).size, tail: c40.names.slice(0, 3), has37: c40.names.includes('Poster mới 37') })}`);
      await page.locator('#new-buttons [data-new="poster"]').click();
      await page.waitForTimeout(180);
      const over = await page.evaluate(() => ({
        editorHidden: document.getElementById('view-editor').hidden,
        notice: document.getElementById('dash-notice').textContent,
        noticeHidden: document.getElementById('dash-notice').hidden,
        status: document.getElementById('studio-status').textContent,
        cards: document.querySelectorAll('.project-card').length
      }));
      assert(over.editorHidden === true && over.notice === 'Đã đủ 40 dự án — hãy xóa bớt trước khi tạo thêm.' && over.noticeHidden === false && over.status === over.notice && over.cards === 40, `chặn tạo=${JSON.stringify(over)}`);
      await page.locator('.project-card [data-action="duplicate"]').first().click();
      await page.waitForTimeout(180);
      const dup = await page.evaluate(() => ({ notice: document.getElementById('dash-notice').textContent, cards: document.querySelectorAll('.project-card').length }));
      assert(dup.notice === 'Đã đủ 40 dự án — hãy xóa bớt trước khi nhân bản.' && dup.cards === 40, `chặn nhân bản=${JSON.stringify(dup)}`);
      await page.locator('.project-card [data-action="delete"]').first().click();
      await page.locator('.project-card [data-action="delete-confirm"]').first().click();
      await page.waitForTimeout(240);
      await page.locator('#new-buttons [data-new="poster"]').click();
      await page.waitForSelector('#view-editor:not([hidden])');
      await page.waitForTimeout(160);
      await studioBack(page);
      await page.waitForTimeout(160);
      const after = await page.evaluate((key) => ({
        cards: document.querySelectorAll('.project-card').length,
        saved: JSON.parse(localStorage.getItem(key)).projects.length,
        noticeHidden: document.getElementById('dash-notice').hidden
      }), STUDIO_KEY);
      assert(after.cards === 40 && after.saved === 40 && after.noticeHidden === true, `sau xóa + tạo lại=${JSON.stringify(after)}`);
      return 'tạo 37 dự án qua UI → 40 thẻ/40 bản lưu, tên “Poster mới”…“Poster mới 37” duy nhất; tạo/nhân bản khi đủ bị chặn kèm thông báo; xóa 1 rồi tạo lại được (40)';
    });
  });
} catch (error) {
  console.error('\n[test] LỖI KHÔNG MONG ĐỢI:', error);
  results.push({ id: 'SUITE', group: 'Khác', name: 'Lỗi không mong đợi của bộ test', ok: false, detail: String(error && error.stack || error) });
} finally {
  await browser.close().catch(() => {});
  if (server) await server.stop();
}

/* ---------- Tổng kết & ghi bằng chứng ---------- */
const durationMs = Date.now() - startedAt;
const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok).length;
const report = {
  suite: 'run-tests.mjs',
  executedAt: new Date().toISOString(),
  targetDir: DIR,
  baseUrl: BASE,
  node: process.version,
  browser: `Google Chrome ${browserVersion}`,
  durationMs,
  total: results.length,
  passed,
  failed,
  results
};
fs.writeFileSync(path.join(EVIDENCE_DIR, 'test-results.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(`\n════════ KẾT QUẢ: ${passed}/${results.length} đạt · ${failed} lỗi · ${(durationMs / 1000).toFixed(1)} giây (thư mục ${DIR}) ════════`);
console.log(`Bằng chứng: docs/evidence/test-results.json`);
process.exit(failed > 0 ? 1 : 0);
