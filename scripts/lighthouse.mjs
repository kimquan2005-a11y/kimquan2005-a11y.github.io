#!/usr/bin/env node
/* AI Graphic Studio — đo Lighthouse thật (mobile + desktop) trên server tĩnh local.
   Chạy: node scripts/lighthouse.mjs   (hoặc npm run lighthouse nếu có trong package.json)
   Kết quả: docs/evidence/lighthouse/<trang>-<preset>.json + docs/evidence/lighthouse-summary.json
   Lưu ý: đo trên localhost (không nén, không CDN) — số liệu chỉ phản ánh cấu hình local, không đại diện hosting thật. */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs', 'evidence', 'lighthouse');
const SUMMARY = path.join(ROOT, 'docs', 'evidence', 'lighthouse-summary.json');
const PORT = 4320;
const BASE = `http://127.0.0.1:${PORT}`;
const PAGES = ['index.html', 'mau.html', 'quy-trinh.html', 'brief.html', 'kho.html', 'studio.html'];
const PRESETS = ['mobile', 'desktop'];
const LH_CLI = path.join(ROOT, 'node_modules', 'lighthouse', 'cli', 'index.js');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
].filter(Boolean);
const CHROME_PATH = CHROME_CANDIDATES.find((p) => fs.existsSync(p));

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.log('[lighthouse] Chưa có dist/ — đang build...');
  const build = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: ROOT, stdio: 'inherit' });
  if (build.status !== 0) process.exit(1);
}
if (!fs.existsSync(LH_CLI)) {
  console.error('[lighthouse] Không tìm thấy node_modules/lighthouse — hãy chạy npm install.');
  process.exit(1);
}
fs.mkdirSync(OUT_DIR, { recursive: true });

function startServer() {
  const child = spawn(process.execPath, ['scripts/serve.mjs', '--dir', 'dist', '--port', String(PORT), '--quiet'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stderr = '';
  child.stderr.on('data', (c) => { stderr += String(c); });
  return { child, getStderr: () => stderr };
}

async function waitForServer(server, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (server.child.exitCode !== null) throw new Error(`Server thoát sớm: ${server.getStderr()}`);
    try {
      const res = await fetch(`${BASE}/index.html`);
      if (res.ok) return;
    } catch { /* chờ */ }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error('Server không sẵn sàng');
}

function stopServer(server) {
  return new Promise((resolve) => {
    if (server.child.exitCode !== null) return resolve();
    server.child.once('exit', () => resolve());
    server.child.kill();
    setTimeout(resolve, 1200);
  });
}

function round(n, digits = 0) {
  if (n == null || !Number.isFinite(n)) return null;
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function runLighthouse(url, preset, outputPath) {
  const args = [
    LH_CLI,
    url,
    '--output=json',
    `--output-path=${outputPath}`,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--quiet',
    '--chrome-flags=--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage'
  ];
  if (preset === 'desktop') args.push('--preset=desktop');
  const env = { ...process.env };
  if (CHROME_PATH) env.CHROME_PATH = CHROME_PATH;
  const res = spawnSync(process.execPath, args, { cwd: ROOT, env, encoding: 'utf8', timeout: 240000 });
  return { status: res.status, stdout: res.stdout || '', stderr: res.stderr || '', error: res.error };
}

const server = startServer();
const runs = [];
const startedAt = Date.now();
try {
  await waitForServer(server);
  console.log(`[lighthouse] Server: ${BASE} · Chrome: ${CHROME_PATH || '(tự tìm)'}`);
  console.log(`[lighthouse] ${PAGES.length} trang × ${PRESETS.length} preset = ${PAGES.length * PRESETS.length} lượt đo\n`);

  for (const preset of PRESETS) {
    for (const page of PAGES) {
      const name = page.replace(/\.html$/, '');
      const outputPath = path.join(OUT_DIR, `${name}-${preset}.json`);
      if (fs.existsSync(outputPath)) fs.rmSync(outputPath);
      const t0 = Date.now();
      const res = runLighthouse(`${BASE}/${page}`, preset, outputPath);
      let lhr = null;
      if (fs.existsSync(outputPath)) {
        try { lhr = JSON.parse(fs.readFileSync(outputPath, 'utf8')); } catch { lhr = null; }
      }
      if (!lhr) {
        console.error(`✗ ${name} [${preset}] — không có kết quả (exit ${res.status}) ${res.error ? res.error.message : ''} ${res.stderr.slice(-300)}`);
        runs.push({ page, preset, url: `${BASE}/${page}`, error: true, exitStatus: res.status, stderr: res.stderr.slice(-600) });
        continue;
      }
      const cat = (id) => (lhr.categories && lhr.categories[id] ? Math.round(lhr.categories[id].score * 100) : null);
      const a = (id) => (lhr.audits && lhr.audits[id] ? lhr.audits[id].numericValue : null);
      const run = {
        page,
        preset,
        url: `${BASE}/${page}`,
        fetchedUrl: lhr.finalDisplayedUrl || lhr.finalUrl || '',
        lighthouseVersion: lhr.lighthouseVersion,
        userAgent: lhr.userAgent,
        runtimeError: lhr.runtimeError ? lhr.runtimeError : null,
        scores: {
          performance: cat('performance'),
          accessibility: cat('accessibility'),
          bestPractices: cat('best-practices'),
          seo: cat('seo')
        },
        metrics: {
          fcpMs: round(a('first-contentful-paint')),
          lcpMs: round(a('largest-contentful-paint')),
          tbtMs: round(a('total-blocking-time')),
          cls: round(a('cumulative-layout-shift'), 3),
          speedIndexMs: round(a('speed-index')),
          ttfbMs: round(a('server-response-time'))
        },
        outputPath: path.relative(ROOT, outputPath).replace(/\\/g, '/'),
        durationMs: Date.now() - t0
      };
      runs.push(run);
      console.log(
        `${preset.padEnd(7)} · ${name.padEnd(10)} · Perf ${String(run.scores.performance).padStart(3)} · A11y ${String(run.scores.accessibility).padStart(3)} · BP ${String(run.scores.bestPractices).padStart(3)} · SEO ${String(run.scores.seo).padStart(3)} · LCP ${run.metrics.lcpMs}ms · TBT ${run.metrics.tbtMs}ms · CLS ${run.metrics.cls} (${(run.durationMs / 1000).toFixed(1)}s)`
      );
    }
  }
} finally {
  await stopServer(server);
}

const okRuns = runs.filter((r) => !r.error);
const avg = (preset, key) => {
  const list = okRuns.filter((r) => r.preset === preset).map((r) => r.scores[key]).filter((n) => typeof n === 'number');
  return list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null;
};
const summary = {
  suite: 'scripts/lighthouse.mjs',
  executedAt: new Date().toISOString(),
  lighthouseVersion: okRuns[0] ? okRuns[0].lighthouseVersion : null,
  chromePath: CHROME_PATH || null,
  targetDir: 'dist',
  baseUrl: BASE,
  note: 'Đo trên server tĩnh localhost (không nén, không CDN, không cache); Chrome headless. Số liệu local chỉ để đối chiếu tương đối.',
  durationMs: Date.now() - startedAt,
  totalRuns: runs.length,
  okRuns: okRuns.length,
  failedRuns: runs.length - okRuns.length,
  averages: {
    mobile: {
      performance: avg('mobile', 'performance'),
      accessibility: avg('mobile', 'accessibility'),
      bestPractices: avg('mobile', 'bestPractices'),
      seo: avg('mobile', 'seo')
    },
    desktop: {
      performance: avg('desktop', 'performance'),
      accessibility: avg('desktop', 'accessibility'),
      bestPractices: avg('desktop', 'bestPractices'),
      seo: avg('desktop', 'seo')
    }
  },
  runs
};
fs.writeFileSync(SUMMARY, JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log(`\n[lighthouse] Hoàn tất ${okRuns.length}/${runs.length} lượt trong ${(summary.durationMs / 1000).toFixed(1)}s · tổng hợp: docs/evidence/lighthouse-summary.json`);
console.log(`[lighthouse] Trung bình mobile: Perf ${summary.averages.mobile.performance} · A11y ${summary.averages.mobile.accessibility} · BP ${summary.averages.mobile.bestPractices} · SEO ${summary.averages.mobile.seo}`);
console.log(`[lighthouse] Trung bình desktop: Perf ${summary.averages.desktop.performance} · A11y ${summary.averages.desktop.accessibility} · BP ${summary.averages.desktop.bestPractices} · SEO ${summary.averages.desktop.seo}`);
process.exit(summary.failedRuns > 0 ? 1 : 0);
