/* Tiện ích dùng chung cho các script kiểm thử thật (Playwright + Node). */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Khởi động static server nội bộ (scripts/serve.mjs) và chờ tới khi phục vụ được. */
export async function startServer({ dir = 'dist', port = 4317, timeoutMs = 12000 } = {}) {
  const child = spawn(
    process.execPath,
    [path.join(PROJECT_ROOT, 'scripts', 'serve.mjs'), '--dir', dir, '--port', String(port), '--quiet'],
    { cwd: PROJECT_ROOT, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += String(chunk); });
  const base = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Server thoát sớm (mã ${child.exitCode}): ${stderr}`);
    try {
      const res = await fetch(`${base}/index.html`);
      if (res.ok) {
        return {
          child,
          base,
          dir,
          stop: () =>
            new Promise((resolve) => {
              if (child.exitCode !== null) return resolve();
              const timer = setTimeout(() => {
                try { child.kill('SIGKILL'); } catch { /* ignore */ }
                resolve();
              }, 1500);
              child.once('exit', () => { clearTimeout(timer); resolve(); });
              child.kill();
            })
        };
      }
    } catch {
      /* server chưa sẵn sàng */
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  child.kill();
  throw new Error(`Server không khởi động kịp trên cổng ${port}. ${stderr}`);
}

/** Cuộn qua toàn bộ trang để ảnh lazy-load và reveal được kích hoạt.
    Dùng scroll hành vi tức thời (bỏ qua scroll-behavior: smooth) và chờ IO + ảnh lazy ổn định. */
export async function scrollThrough(page) {
  await page.evaluate(async () => {
    const root = document.documentElement;
    const prevBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    const step = Math.max(320, Math.round(window.innerHeight * 0.65));
    let y = 0;
    let guard = 0;
    while (y < root.scrollHeight && guard < 200) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 70));
      y += step;
      guard += 1;
    }
    window.scrollTo(0, root.scrollHeight);
    const deadline = Date.now() + 3500;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 80));
      const revealsPending = document.querySelectorAll('.reveal:not(.is-visible)').length;
      const imgsPending = Array.from(document.images).filter((img) => !img.complete || img.naturalWidth === 0).length;
      if (!revealsPending && !imgsPending) break;
    }
    if (prevBehavior) root.style.scrollBehavior = prevBehavior;
    else root.style.removeProperty('scroll-behavior');
  });
}

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
