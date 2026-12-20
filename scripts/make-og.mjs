// Tạo ảnh chia sẻ Open Graph 1200×630 bằng Chrome thật (font tiếng Việt chuẩn, self-host).
// Chạy: node scripts/make-og.mjs
import path from 'node:path';
import { stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outPath = path.join(root, 'src/assets/img/og-cover.jpg');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(__dirname, 'og-template.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: outPath, type: 'jpeg', quality: 90 });
} finally {
  await browser.close();
}

const size = (await stat(outPath)).size;
console.log(`og-cover.jpg 1200x630 ${(size / 1024).toFixed(1)} KB`);
