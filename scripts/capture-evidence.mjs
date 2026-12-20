#!/usr/bin/env node
/* AI Graphic Studio — chụp ảnh bằng chứng thật (Playwright + Google Chrome) vào docs/evidence/screens/.
   Chạy: node scripts/build.mjs && node scripts/capture-evidence.mjs */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, scrollThrough, PROJECT_ROOT } from '../tests/helpers.mjs';

const OUT = path.join(PROJECT_ROOT, 'docs', 'evidence', 'screens');
const PORT = 4321;
const BASE = `http://127.0.0.1:${PORT}`;
const PAGES = ['index', 'mau', 'quy-trinh', 'brief', 'kho'];

fs.mkdirSync(OUT, { recursive: true });
const server = await startServer({ dir: 'dist', port: PORT });
const browser = await chromium.launch({ channel: 'chrome' });
const saved = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shoot(page, name, { fullPage = true } = {}) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, fullPage, animations: 'disabled' });
  saved.push(`${name} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
}

try {
  // Trang tĩnh đầy đủ ở 1440px
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    for (const name of PAGES) {
      await page.goto(`${BASE}/${name}.html`, { waitUntil: 'networkidle' });
      await scrollThrough(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(250);
      await shoot(page, `${name}-1440.png`);
    }
    await page.goto(`${BASE}/khong-ton-tai-trang-nay`, { waitUntil: 'networkidle' });
    await sleep(200);
    await shoot(page, '404-1440.png');

    // Trạng thái tương tác (ảnh viewport)
    await page.goto(`${BASE}/mau.html`, { waitUntil: 'networkidle' });
    await page.click('[data-work="poster"]');
    await sleep(350);
    await shoot(page, 'state-mau-dialog-poster-1440.png', { fullPage: false });
    await page.keyboard.press('Escape');
    await sleep(150);
    await page.click('[data-work="motion-video"]');
    await page.waitForFunction(() => {
      const v = document.querySelector('#work-dialog video');
      return v && v.readyState >= 2;
    }, null, { timeout: 20000 }).catch(() => {});
    await sleep(450);
    await shoot(page, 'state-mau-dialog-video-1440.png', { fullPage: false });

    await page.goto(`${BASE}/brief.html`, { waitUntil: 'networkidle' });
    await page.click('#check-brief');
    await sleep(200);
    await page.evaluate(() => document.getElementById('brief-errors').scrollIntoView({ block: 'center' }));
    await sleep(250);
    await shoot(page, 'state-brief-errors-1440.png', { fullPage: false });
    await page.click('#fill-example');
    await sleep(250);
    await page.evaluate(() => document.querySelector('.brief-layout').scrollIntoView({ block: 'start' }));
    await sleep(250);
    await shoot(page, 'state-brief-example-1440.png', { fullPage: false });
    await ctx.close();
  }

  // Xưởng thiết kế: bàn làm việc + 3 trình biên tập + trạng thái đổi tên/xác nhận xóa (1440px)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const page = await ctx.newPage();
    const ready = () => page.waitForFunction(() => document.documentElement.dataset.studioReady === '1', null, { timeout: 20000 });
    const open = async (label) => {
      await page.locator('.project-card', { hasText: label }).locator('[data-action="open"]').first().click();
      await page.waitForSelector('#view-editor:not([hidden])');
      await sleep(280);
    };
    const back = async () => {
      await page.locator('#back-btn').click();
      await page.waitForSelector('#view-dashboard:not([hidden])');
      await sleep(200);
    };
    await page.goto(`${BASE}/studio.html`, { waitUntil: 'networkidle' });
    await ready();
    await sleep(300);
    await shoot(page, 'studio-dashboard-1440.png');
    await open('Poster ra mắt');
    await shoot(page, 'studio-poster-1440.png');
    await back();
    await open('Bản tin mùa trà');
    await shoot(page, 'studio-infographic-1440.png');
    await back();
    await open('Bài trình bày 5 slide');
    await shoot(page, 'studio-slides-1440.png');
    await back();
    await page.locator('.project-card', { hasText: 'Bản tin mùa trà' }).locator('[data-action="rename"]').click();
    await sleep(200);
    await shoot(page, 'state-studio-rename-1440.png', { fullPage: false });
    await page.keyboard.press('Escape');
    await sleep(150);
    await page.locator('.project-card', { hasText: 'Bản tin mùa trà' }).locator('[data-action="delete"]').click();
    await sleep(200);
    await shoot(page, 'state-studio-delete-confirm-1440.png', { fullPage: false });
    await page.keyboard.press('Escape');
    await ctx.close();
  }

  // Trang tĩnh ở 390px
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    for (const name of PAGES) {
      await page.goto(`${BASE}/${name}.html`, { waitUntil: 'networkidle' });
      await scrollThrough(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(250);
      await shoot(page, `${name}-390.png`);
    }
    await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
    await page.click('.nav-toggle');
    await sleep(250);
    await shoot(page, 'state-menu-mobile-390.png', { fullPage: false });
    await ctx.close();
  }

  // Xưởng thiết kế ở 390px: bàn làm việc, trình biên tập bài trình bày, xác nhận xóa
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const ready = () => page.waitForFunction(() => document.documentElement.dataset.studioReady === '1', null, { timeout: 20000 });
    await page.goto(`${BASE}/studio.html`, { waitUntil: 'networkidle' });
    await ready();
    await sleep(300);
    await shoot(page, 'studio-dashboard-390.png');
    await page.locator('.project-card', { hasText: 'Bài trình bày 5 slide' }).locator('[data-action="open"]').first().click();
    await page.waitForSelector('#view-editor:not([hidden])');
    await sleep(300);
    await shoot(page, 'studio-slides-390.png', { fullPage: false });
    await page.locator('#back-btn').click();
    await page.waitForSelector('#view-dashboard:not([hidden])');
    await sleep(200);
    await page.locator('.project-card', { hasText: 'Bản tin mùa trà' }).locator('[data-action="delete"]').click();
    await sleep(220);
    await shoot(page, 'state-studio-delete-confirm-390.png', { fullPage: false });
    await page.keyboard.press('Escape');
    await ctx.close();
  }

  // prefers-reduced-motion: dải định dạng tĩnh, xuống dòng
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.getElementById('format-band').scrollIntoView({ block: 'center' }));
    await sleep(250);
    await shoot(page, 'state-index-reduced-motion-1440.png', { fullPage: false });
    await ctx.close();
  }
} finally {
  await browser.close().catch(() => {});
  await server.stop();
}

console.log(`[evidence] Đã chụp ${saved.length} ảnh vào docs/evidence/screens/`);
for (const line of saved) console.log(`  - ${line}`);
