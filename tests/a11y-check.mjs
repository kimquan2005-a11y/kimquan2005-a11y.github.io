#!/usr/bin/env node
/* AI Graphic Studio — Kiểm toán trợ năng thật bằng axe-core + Playwright/Google Chrome.
   Chạy: npm run test:a11y   (yêu cầu đã build dist/)
   Quét 6 trang + 404 ở desktop 1440px & mobile 375px, kèm các trạng thái tương tác:
   tab năng lực 1–7, bộ lọc gallery, dialog poster, dialog video, brief (trống, lỗi, ví dụ),
   và Xưởng thiết kế (bàn làm việc, trình biên tập poster/infographic/bài trình bày, đổi tên, xác nhận xóa).
   Bằng chứng: docs/evidence/a11y-results.json */
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, scrollThrough, escapeRegExp, PROJECT_ROOT } from './helpers.mjs';

const DIR = 'dist';
const PORT = 4318;
const BASE = `http://127.0.0.1:${PORT}`;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const MAIN_PAGES = ['index.html', 'mau.html', 'quy-trinh.html', 'brief.html', 'kho.html', 'studio.html'];
const EVIDENCE_DIR = path.join(PROJECT_ROOT, 'docs', 'evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

if (!fs.existsSync(path.join(PROJECT_ROOT, DIR, 'index.html'))) {
  console.error('Chưa có dist/index.html — hãy chạy "npm run build" trước.');
  process.exit(1);
}

const browser = await chromium.launch({ channel: 'chrome' });
const server = await startServer({ dir: DIR, port: PORT });
const scans = [];
const startedAt = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function scan(context, name, url, setup) {
  const page = await context.newPage();
  const consoleIssues = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !/status of 404/.test(msg.text())) consoleIssues.push(msg.text().slice(0, 200));
  });
  page.on('pageerror', (err) => consoleIssues.push(`pageerror: ${err.message}`));
  try {
    await page.goto(url, { waitUntil: 'networkidle' });
    await scrollThrough(page);
    if (setup) await setup(page);
    await sleep(120);
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const violations = results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      helpUrl: v.helpUrl,
      tags: v.tags,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        html: n.html.slice(0, 240),
        failureSummary: (n.failureSummary || '').slice(0, 400)
      }))
    }));
    const scanResult = {
      name,
      url: url.replace(BASE, ''),
      viewport: page.viewportSize(),
      violations,
      violationCount: violations.length,
      passesCount: results.passes.length,
      incompleteCount: results.incomplete.length,
      incomplete: results.incomplete.map((i) => ({ id: i.id, impact: i.impact, nodes: i.nodes.length })),
      consoleIssues
    };
    scans.push(scanResult);
    if (violations.length) {
      console.log(`✗ ${name} — ${violations.length} vi phạm (${violations.map((v) => `${v.id}[${v.impact}]×${v.nodes.length}`).join(', ')})`);
    } else {
      console.log(`✓ ${name} — 0 vi phạm · ${results.passes.length} pass · ${results.incomplete.length} cần xem tay`);
    }
  } catch (error) {
    scans.push({ name, url, violations: [], violationCount: 0, error: String(error && error.stack || error) });
    console.log(`✗ ${name} — LỖI CHẠY: ${error.message}`);
  } finally {
    await page.close();
  }
}

try {
  for (const [label, viewport] of [['desktop-1440', { width: 1440, height: 900 }], ['mobile-375', { width: 375, height: 812 }]]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    for (const file of MAIN_PAGES) {
      await scan(context, `${label}:${file}`, `${BASE}/${file}`);
    }
    await scan(context, `${label}:404`, `${BASE}/khong-co-trang-nay`);
    await context.close();
  }

  const ctxDesk = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  for (let i = 1; i <= 7; i += 1) {
    await scan(ctxDesk, `desktop-1440:index-tab-${i}`, `${BASE}/index.html`, async (page) => {
      if (i > 1) await page.click(`#cap-tab-${i}`);
    });
  }
  await ctxDesk.close();

  const ctxMau = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await scan(ctxMau, 'desktop-1440:mau-filter-identity', `${BASE}/mau.html`, async (page) => {
    await page.click('.filter-btn[data-filter="identity"]');
  });
  await scan(ctxMau, 'desktop-1440:mau-dialog-poster', `${BASE}/mau.html`, async (page) => {
    await page.click('[data-work="poster"]');
    await page.waitForFunction(() => document.getElementById('work-dialog').open);
  });
  await scan(ctxMau, 'desktop-1440:mau-dialog-video', `${BASE}/mau.html`, async (page) => {
    await page.click('[data-work="motion-video"]');
    await page.waitForFunction(() => document.getElementById('work-dialog').open);
  });
  await ctxMau.close();

  const ctxMauMobile = await browser.newContext({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
  await scan(ctxMauMobile, 'mobile-375:mau-dialog-poster', `${BASE}/mau.html`, async (page) => {
    await page.locator('[data-work="poster"]').scrollIntoViewIfNeeded();
    await page.click('[data-work="poster"]');
    await page.waitForFunction(() => document.getElementById('work-dialog').open);
  });
  await ctxMauMobile.close();

  const ctxBrief = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await scan(ctxBrief, 'desktop-1440:brief-errors', `${BASE}/brief.html`, async (page) => {
    await page.click('#check-brief');
    await sleep(120);
    await page.evaluate(() => window.scrollTo(0, 0));
  });
  await scan(ctxBrief, 'desktop-1440:brief-example', `${BASE}/brief.html`, async (page) => {
    await page.click('#fill-example');
    await sleep(120);
    await page.evaluate(() => window.scrollTo(0, 0));
  });
  await ctxBrief.close();

  const ctxBriefMobile = await browser.newContext({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
  await scan(ctxBriefMobile, 'mobile-375:brief-example', `${BASE}/brief.html`, async (page) => {
    await page.click('#fill-example');
    await sleep(120);
    await page.evaluate(() => window.scrollTo(0, 0));
  });
  await ctxBriefMobile.close();

  // Xưởng thiết kế: các trạng thái thật (bàn làm việc, 3 trình biên tập, đổi tên, xác nhận xóa)
  const waitStudio = (page) => page.waitForFunction(() => document.documentElement.dataset.studioReady === '1', null, { timeout: 20000 });
  const openProject = (label) => async (page) => {
    await waitStudio(page);
    await page.locator('.project-card', { hasText: label }).locator('[data-action="open"]').first().click();
    await page.waitForSelector('#view-editor:not([hidden])');
    await sleep(220);
  };
  const studioDesk = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await scan(studioDesk, 'desktop-1440:studio-dashboard', `${BASE}/studio.html`, async (page) => { await waitStudio(page); });
  await scan(studioDesk, 'desktop-1440:studio-filter-slides', `${BASE}/studio.html`, async (page) => {
    await waitStudio(page);
    await page.click('[data-filter="slides"]');
    await sleep(140);
  });
  await scan(studioDesk, 'desktop-1440:studio-rename', `${BASE}/studio.html`, async (page) => {
    await waitStudio(page);
    await page.locator('.project-card', { hasText: 'Bản tin mùa trà' }).locator('[data-action="rename"]').click();
    await sleep(160);
  });
  await scan(studioDesk, 'desktop-1440:studio-delete-confirm', `${BASE}/studio.html`, async (page) => {
    await waitStudio(page);
    await page.locator('.project-card', { hasText: 'Bản tin mùa trà' }).locator('[data-action="delete"]').click();
    await sleep(160);
  });
  await scan(studioDesk, 'desktop-1440:studio-poster-editor', `${BASE}/studio.html`, openProject('Poster ra mắt'));
  await scan(studioDesk, 'desktop-1440:studio-infographic-editor', `${BASE}/studio.html`, openProject('Bản tin mùa trà'));
  await scan(studioDesk, 'desktop-1440:studio-slides-editor', `${BASE}/studio.html`, async (page) => {
    await waitStudio(page);
    await page.locator('.project-card', { hasText: 'Bài trình bày 5 slide' }).locator('[data-action="open"]').first().click();
    await page.waitForSelector('#view-editor:not([hidden])');
    await sleep(200);
    await page.click('#next-slide');
    await sleep(160);
  });
  await scan(studioDesk, 'desktop-1440:studio-slide-delete-confirm', `${BASE}/studio.html`, async (page) => {
    await waitStudio(page);
    await page.locator('.project-card', { hasText: 'Bài trình bày 5 slide' }).locator('[data-action="open"]').first().click();
    await page.waitForSelector('#view-editor:not([hidden])');
    await sleep(200);
    await page.click('#slide-delete-btn');
    await sleep(160);
  });
  await studioDesk.close();

  const studioMob = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await scan(studioMob, 'mobile-390:studio-dashboard', `${BASE}/studio.html`, async (page) => { await waitStudio(page); });
  await scan(studioMob, 'mobile-390:studio-poster-editor', `${BASE}/studio.html`, openProject('Poster ra mắt'));
  await scan(studioMob, 'mobile-390:studio-slides-editor', `${BASE}/studio.html`, openProject('Bài trình bày 5 slide'));
  await scan(studioMob, 'mobile-390:studio-delete-confirm', `${BASE}/studio.html`, async (page) => {
    await waitStudio(page);
    await page.locator('.project-card', { hasText: 'Bản tin mùa trà' }).locator('[data-action="delete"]').click();
    await sleep(160);
  });
  await studioMob.close();
} finally {
  await browser.close().catch(() => {});
  await server.stop();
}

let axeVersion = 'unknown';
try {
  axeVersion = (await import('axe-core/package.json', { with: { type: 'json' } })).default.version;
} catch {
  axeVersion = '4.x (@axe-core/playwright)';
}

const byImpact = { critical: 0, serious: 0, moderate: 0, minor: 0 };
const ruleCounts = {};
for (const s of scans) {
  for (const v of s.violations || []) {
    byImpact[v.impact] = (byImpact[v.impact] || 0) + 1;
    ruleCounts[v.id] = (ruleCounts[v.id] || 0) + v.nodes.length;
  }
}
const totalViolations = scans.reduce((n, s) => n + (s.violations ? s.violations.length : 0), 0);
const runErrors = scans.filter((s) => s.error).length;
const totalNodesPassed = scans.reduce((n, s) => n + (s.passesCount || 0), 0);
const report = {
  suite: 'tests/a11y-check.mjs',
  tool: '@axe-core/playwright',
  axeVersion,
  executedAt: new Date().toISOString(),
  tags: TAGS,
  targetDir: DIR,
  baseUrl: BASE,
  browser: `Google Chrome ${browser.version()}`,
  durationMs: Date.now() - startedAt,
  totalScans: scans.length,
  scansWithViolations: scans.filter((s) => s.violations && s.violations.length).length,
  totalViolations,
  totalRuleNodeViolations: Object.values(ruleCounts).reduce((a, b) => a + b, 0),
  byImpact,
  ruleCounts,
  runErrors,
  totalPasses: totalNodesPassed,
  scans
};
const outPath = path.join(EVIDENCE_DIR, 'a11y-results.json');
fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log(`\n════════ AXE: ${scans.length} lượt quét · ${report.scansWithViolations} lượt có vi phạm · ${totalViolations} vi phạm (${Object.entries(byImpact).map(([k, v]) => `${k}:${v}`).join(' ')}) · ${runErrors} lỗi chạy · ${(report.durationMs / 1000).toFixed(1)}s ════════`);
console.log(`Bằng chứng: docs/evidence/a11y-results.json`);
const failed = totalViolations > 0 || runErrors > 0;
process.exit(failed ? 1 : 0);
