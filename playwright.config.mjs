import { defineConfig } from '@playwright/test';

/* Cấu hình Playwright cho bộ E2E rút gọn (npm run test:e2e).
   Yêu cầu: đã build dist/ (npm run build — script pretest:e2e tự build).
   Server tĩnh nội bộ phục vụ dist/ tại cổng 4311, trình duyệt Google Chrome hệ thống. */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  reporter: [
    ['list'],
    ['json', { outputFile: 'docs/evidence/e2e-results.json' }]
  ],
  outputDir: 'docs/evidence/e2e-artifacts',
  use: {
    baseURL: 'http://127.0.0.1:4311',
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 900 },
    locale: 'vi-VN',
    trace: 'off',
    screenshot: 'only-on-failure'
  },
  webServer: {
    command: 'node scripts/serve.mjs --dir dist --port 4311 --quiet',
    url: 'http://127.0.0.1:4311/index.html',
    reuseExistingServer: false,
    timeout: 20_000
  }
});
