/* AI Graphic Studio — bộ E2E rút gọn (Playwright Test + Google Chrome thật, server tĩnh local).
   Chạy: npm run test:e2e
   Bộ kiểm thử đầy đủ nằm ở tests/run-tests.mjs (npm test); axe ở tests/a11y-check.mjs (npm run test:a11y). */
import { test, expect } from '@playwright/test';

function collectErrors(page, { allow = [] } = {}) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (allow.some((re) => re.test(text))) return;
    errors.push(`console: ${text}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => errors.push(`requestfailed: ${req.url()}`));
  page.on('response', (res) => {
    if (res.status() >= 400 && !allow.some((re) => re.test(res.url()))) errors.push(`http ${res.status()}: ${res.url()}`);
  });
  return errors;
}

// Tiện ích dùng chung cho các nhóm kiểm thử Xưởng thiết kế (desktop, mobile, 320px).
const card = (page, text) => page.locator('.project-card', { hasText: text });
const studioReady = (page) => page.waitForFunction(() => document.documentElement.dataset.studioReady === '1', null, { timeout: 20000 });
async function openProject(page, text) {
  await card(page, text).locator('[data-action="open"]').first().click();
  await expect(page.locator('#view-editor')).toBeVisible();
  await page.waitForTimeout(220);
}
async function backToDashboard(page) {
  await page.locator('#back-btn').click();
  await expect(page.locator('#view-dashboard')).toBeVisible();
  await page.waitForTimeout(140);
}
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
async function downloadBuffer(page, trigger) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30_000 }), trigger()]);
  const stream = await dl.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return { name: dl.suggestedFilename(), buf: Buffer.concat(chunks) };
}
// Đọc danh mục entry thật trong tệp ZIP (central directory) — không quét chuỗi thô trong dữ liệu nén.
function zipEntries(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Không tìm thấy EOCD của ZIP');
  const total = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  const entries = [];
  for (let i = 0; i < total; i++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) throw new Error('Central directory hỏng');
    const compSize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const name = buf.subarray(off + 46, off + 46 + nameLen).toString('utf8');
    entries.push({ name, compSize });
    off += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

test.describe('Trang chủ — nội dung, tab, bàn phím, FAQ', () => {
  test('tải sạch, đổi tab bằng chuột và phím mũi tên, FAQ mở bằng bàn phím', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/index.html');
    await expect(page).toHaveTitle(/AI Graphic Studio/);
    await expect(page.locator('h1')).toContainText('Thiết kế đẹp');
    await expect(page.locator('main#main')).toBeVisible();

    await page.locator('#cap-tab-3').click();
    await expect(page.locator('#cap-tab-3')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#cap-panel-3')).toBeVisible();
    await expect(page.locator('#cap-panel-1')).toBeHidden();

    await page.locator('#cap-tab-3').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#cap-tab-4')).toBeFocused();
    await expect(page.locator('#cap-tab-4')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#cap-panel-4')).toBeVisible();
    await page.keyboard.press('End');
    await expect(page.locator('#cap-tab-7')).toBeFocused();
    await expect(page.locator('#cap-panel-7')).toBeVisible();

    const faq = page.locator('#minh-bach details').first();
    await faq.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(faq).toHaveAttribute('open', '');
    await page.keyboard.press('Enter');
    await expect(faq).not.toHaveAttribute('open', '');

    expect(errors).toEqual([]);
  });

  test('skip-link là điểm dừng Tab đầu tiên và đưa tới #main', async ({ page }) => {
    await page.goto('/index.html');
    await page.keyboard.press('Tab');
    await expect(page.locator('a.skip-link')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('dải định dạng: hover tạm dừng, nút toggle đổi trạng thái', async ({ page }) => {
    await page.goto('/index.html');
    const toggle = page.locator('#marquee-toggle');
    const band = page.locator('#format-band');
    await toggle.scrollIntoViewIfNeeded();
    await page.mouse.move(4, 4);
    await toggle.focus();
    await toggle.click();
    await expect(band).toHaveClass(/is-paused/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle).toContainText('Tiếp tục');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(toggle).toContainText('Tạm dừng');
    await page.mouse.move(4, 4);
    await toggle.blur();
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.marquee-track')).animationPlayState))
      .toBe('running');
  });
});

test.describe('Menu mobile 375px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('mở menu, bẫy focus, Esc trả focus, chọn trang điều hướng đúng', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/index.html');
    const toggle = page.locator('.nav-toggle');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#site-nav')).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#site-nav')).toBeVisible();
    await expect(page.locator('#site-nav .nav-link').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();

    await toggle.click();
    await page.locator('#site-nav .nav-link', { hasText: 'Hồ sơ mẫu' }).click();
    await expect(page).toHaveURL(/\/mau\.html$/);
    await expect(page.locator('h1')).toContainText('Mẫu thật');
    expect(errors).toEqual([]);
  });
});

test.describe('Hồ sơ mẫu — lọc, dialog, video', () => {
  test('lọc theo nhóm và mở/đóng dialog kèm trả focus', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/mau.html');
    await expect(page.locator('#archive-grid .work-card:visible')).toHaveCount(12);
    await page.locator('.filter-btn[data-filter="identity"]').click();
    await expect(page.locator('#archive-grid .work-card:visible')).toHaveCount(3);
    await expect(page.locator('.filter-btn[data-filter="identity"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#archive-count')).toContainText('3/12');
    await page.locator('.filter-btn[data-filter="all"]').click();
    await expect(page.locator('#archive-grid .work-card:visible')).toHaveCount(12);

    const card = page.locator('[data-work="poster"]');
    await card.click();
    const dialog = page.locator('#work-dialog');
    await expect(dialog).toHaveAttribute('open', '');
    await expect(dialog.locator('#work-dialog-title')).toContainText('Suối nguồn');
    await expect(dialog.locator('.work-credit')).toContainText('Dự án mẫu');
    await expect(dialog.locator('[data-dialog-close]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(card).toBeFocused();
    await expect(page.locator('#work-dialog-content')).toBeEmpty();
    expect(errors).toEqual([]);
  });

  test('video 1080p chỉ tải khi mở dialog, phát được và bị gỡ khi đóng', async ({ page }) => {
    await page.goto('/mau.html');
    await expect(page.locator('video')).toHaveCount(0);
    await page.locator('[data-work="motion-video"]').click();
    const video = page.locator('#work-dialog video');
    await expect(video).toBeVisible();
    await expect
      .poll(() => video.evaluate((v) => v.readyState), { timeout: 20_000 })
      .toBeGreaterThanOrEqual(1);
    const info = await video.evaluate(async (v) => {
      v.muted = true;
      await v.play();
      await new Promise((r) => setTimeout(r, 400));
      const state = { duration: v.duration, width: v.videoWidth, height: v.videoHeight, time: v.currentTime };
      v.pause();
      return state;
    });
    expect(info.width).toBe(1920);
    expect(info.height).toBe(1080);
    expect(info.duration).toBeGreaterThan(33);
    expect(info.duration).toBeLessThan(34);
    expect(info.time).toBeGreaterThan(0.1);
    await page.locator('#work-dialog [data-dialog-close]').click();
    await expect(page.locator('#work-dialog')).not.toHaveAttribute('open', '');
    await expect(page.locator('video')).toHaveCount(0);
  });
});

test.describe('Brief Builder', () => {
  test('chặn submit rỗng, điền ví dụ, tải tệp .txt và xóa 2 bước', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/brief.html');
    await expect(page.locator('#completeness-text')).toHaveText('0/5 mục bắt buộc');
    await expect(page.locator('#download-brief')).toBeDisabled();

    await page.locator('#check-brief').click();
    await expect(page.locator('#brief-errors')).toBeVisible();
    await expect(page.locator('#brief-errors a')).toHaveCount(5);
    await expect(page.locator('#project-name')).toBeFocused();
    await expect(page.locator('#project-name')).toHaveAttribute('aria-invalid', 'true');

    await page.locator('#fill-example').click();
    await expect(page.locator('#brief-errors')).toBeHidden();
    await expect(page.locator('#completeness-text')).toHaveText('5/5 mục bắt buộc');
    await expect(page.locator('#download-brief')).toBeEnabled();
    await expect(page.locator('#brief-preview')).toContainText('Trà Mây');
    await expect(page.locator('#brief-status')).toContainText('Đã điền ví dụ mẫu');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#download-brief').click()
    ]);
    expect(download.suggestedFilename()).toMatch(/^brief-tra-may-ra-mat-bo-suu-tap-2026-vi-du-mau-\d{8}\.txt$/);
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const text = Buffer.concat(chunks).toString('utf8');
    expect(text).toContain('BRIEF DỰ ÁN — AI GRAPHIC STUDIO');
    expect(text).toContain('Tên dự án: Trà Mây — ra mắt bộ sưu tập 2026 (ví dụ mẫu)');
    expect(text).toContain('ĐẦU RA CẦN BÀN GIAO');

    await page.locator('#reset-open').click();
    await expect(page.locator('#reset-confirm')).toBeVisible();
    await expect(page.locator('#reset-confirm-btn')).toBeFocused();
    await page.locator('#reset-confirm-btn').click();
    await expect(page.locator('#brief-preview')).toContainText('Brief đang trống');
    await expect(page.locator('#completeness-text')).toHaveText('0/5 mục bắt buộc');
    await expect(page.locator('#download-brief')).toBeDisabled();
    await expect(page.locator('#project-name')).toBeFocused();
    expect(errors).toEqual([]);
  });
});

test.describe('Xưởng thiết kế — dự án, trình biên tập, xuất tệp thật', () => {
  test('bàn làm việc: 3 dự án mẫu có nhãn hư cấu, tạo/đổi tên/nhân bản/xóa 2 bước/lọc, lưu sau reload', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/studio.html');
    await studioReady(page);
    await expect(page.locator('.project-card')).toHaveCount(3);
    await expect(page.locator('.project-card .tag-sample')).toHaveCount(3);
    await expect(page.locator('.project-card .tag-sample').first()).toHaveText('Dự án mẫu · Hư cấu');
    await expect(page.locator('#dash-count')).toHaveText('3 dự án đã lưu trong trình duyệt này (tối đa 40).');
    await expect(page.locator('#sample-note')).toBeVisible();
    await expect(page.locator('#sample-note')).toContainText('thương hiệu hư cấu');
    await expect(page.locator('#sample-note')).toContainText('CC0');
    await expect(page.locator('#dash-empty')).toBeHidden();

    // tạo mới → editor → quay lại
    await page.locator('#new-buttons [data-new="poster"]').click();
    await expect(page.locator('#view-editor')).toBeVisible();
    await expect(page.locator('#project-name')).toHaveValue('Poster mới');
    await backToDashboard(page);
    await expect(page.locator('.project-card')).toHaveCount(4);

    // đổi tên nội tuyến: rỗng bị từ chối, hợp lệ được cắt khoảng trắng
    const newCard = page.locator('.project-card').filter({ has: page.locator('.name-text', { hasText: /^Poster mới$/ }) });
    await newCard.locator('[data-action="rename"]').click();
    await expect(newCard.locator('[data-rename-input]')).toBeFocused();
    await newCard.locator('[data-rename-input]').fill('   ');
    await newCard.locator('[data-rename-input]').press('Enter');
    await expect(page.locator('#studio-status')).toHaveText('Tên dự án không được để trống.');
    await expect(newCard.locator('.rename-form')).toBeVisible();
    await newCard.locator('[data-rename-input]').fill('  Kế hoạch mùa hè  ');
    await newCard.locator('[data-rename-input]').press('Enter');
    await expect(page.locator('.name-text', { hasText: /^Kế hoạch mùa hè$/ })).toHaveCount(1);
    await expect(page.locator('#dash-notice')).toHaveText('Đã đổi tên dự án thành “Kế hoạch mùa hè”.');
    await expect(card(page, 'Kế hoạch mùa hè').locator('[data-action="rename"]')).toBeFocused();

    // nhân bản
    await card(page, 'Trà Mây — Poster ra mắt').locator('[data-action="duplicate"]').first().click();
    await expect(page.locator('.project-card')).toHaveCount(5);
    await expect(page.locator('#dash-notice')).toHaveText('Đã nhân bản thành “Trà Mây — Poster ra mắt (bản sao)”.');

    // xóa 2 bước: Escape hủy → xác nhận xóa
    const copyCard = card(page, 'Trà Mây — Poster ra mắt (bản sao)');
    await copyCard.locator('[data-action="delete"]').click();
    await expect(copyCard.locator('.confirm-row')).toBeVisible();
    await expect(copyCard.locator('[data-action="delete-cancel"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(copyCard.locator('.confirm-row')).toBeHidden();
    await expect(copyCard.locator('[data-action="delete"]')).toBeFocused();
    await expect(page.locator('#studio-status')).toHaveText('Đã hủy xóa dự án.');
    await expect(page.locator('.project-card')).toHaveCount(5);
    await copyCard.locator('[data-action="delete"]').click();
    await copyCard.locator('[data-action="delete-confirm"]').click();
    await expect(page.locator('.project-card')).toHaveCount(4);
    await expect(page.locator('#dash-notice')).toHaveText('Đã xóa dự án “Trà Mây — Poster ra mắt (bản sao)”.');

    // bộ lọc
    await page.locator('[data-filter="slides"]').click();
    await expect(page.locator('.project-card')).toHaveCount(1);
    await expect(page.locator('[data-filter="slides"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#studio-status')).toHaveText('Đang lọc: Bài trình bày (1 dự án).');
    await page.locator('[data-filter="infographic"]').click();
    await expect(page.locator('.project-card')).toHaveCount(1);
    await expect(page.locator('.project-card .name-text')).toHaveText('Trà Mây — Bản tin mùa trà');
    await page.locator('[data-filter="all"]').click();
    await expect(page.locator('.project-card')).toHaveCount(4);

    // reload giữ thay đổi
    await page.waitForTimeout(650);
    await page.reload();
    await studioReady(page);
    await expect(page.locator('.project-card')).toHaveCount(4);
    await expect(page.locator('.name-text', { hasText: /^Kế hoạch mùa hè$/ })).toHaveCount(1);
    await expect(page.locator('.name-text', { hasText: /^Poster mới$/ })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('poster: đổi theme + sửa tiêu đề vẽ lại ảnh thật, xuất PNG 1080×1350 và PDF 1 trang', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/studio.html');
    await studioReady(page);
    await openProject(page, 'Trà Mây — Poster ra mắt');
    await expect(page.locator('#theme-picker [data-theme="paper"]')).toHaveAttribute('aria-pressed', 'true');
    const h0 = await canvasHash(page);
    await page.locator('#theme-picker [data-theme="clay"]').click();
    await page.waitForTimeout(240);
    const h1 = await canvasHash(page);
    expect(h1).not.toBe(h0);
    await expect(page.locator('#theme-picker [data-theme="clay"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#theme-picker [data-theme="paper"]')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('[data-path="poster.title"]').fill('Sương núi thức dậy');
    await page.waitForTimeout(180);
    expect(await canvasHash(page)).not.toBe(h1);
    await expect(page.locator('#export-pptx')).toBeHidden();

    const png = await downloadBuffer(page, () => page.locator('#export-png').click());
    await expect(page.locator('#export-status')).toHaveAttribute('data-state', 'ok');
    expect(png.name).toBe('tra-may-poster-ra-mat-poster.png');
    expect(png.buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(png.buf.readUInt32BE(16)).toBe(1080);
    expect(png.buf.readUInt32BE(20)).toBe(1350);
    await expect(page.locator('#export-status')).toContainText('Đã tải tra-may-poster-ra-mat-poster.png · 1080×1350 px · ');

    const pdf = await downloadBuffer(page, () => page.locator('#export-pdf').click());
    await expect(page.locator('#export-status')).toHaveAttribute('data-state', 'ok');
    const text = pdf.buf.toString('latin1');
    expect(pdf.name).toBe('tra-may-poster-ra-mat.pdf');
    expect(text.startsWith('%PDF-')).toBe(true);
    expect((text.match(/\/Type\s*\/Page\b/g) || []).length).toBe(1);
    expect(text).toContain('/MediaBox [0 0 540. 675.]');
    expect(text).toContain('/Producer (jsPDF 4.2.1)');
    await expect(page.locator('#export-status')).toContainText('Đã tải tra-may-poster-ra-mat.pdf · 1 trang ảnh raster · ');

    // giữ theme + nội dung sau reload
    await page.waitForTimeout(700);
    await page.reload();
    await studioReady(page);
    await openProject(page, 'Trà Mây — Poster ra mắt');
    await expect(page.locator('#theme-picker [data-theme="clay"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-path="poster.title"]')).toHaveValue('Sương núi thức dậy');
    const corner = await page.evaluate(() => {
      const c = document.getElementById('preview-canvas');
      const d = c.getContext('2d').getImageData(2, 2, 1, 1).data;
      return [d[0], d[1], d[2]].join(',');
    });
    expect(corner).toBe('166,62,31');
    expect(errors).toEqual([]);
  });

  test('bài trình bày: thêm/đổi thứ tự/xóa slide, Escape hủy, xuất PPTX native kèm ghi chú', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/studio.html');
    await studioReady(page);
    await openProject(page, 'Bài trình bày 5 slide');
    await expect(page.locator('.slide-item')).toHaveCount(5);
    await expect(page.locator('#slide-pos')).toHaveText('Slide 1 / 5');
    await expect(page.locator('#slide-pick-0')).toHaveAttribute('aria-current', 'true');
    await page.locator('#next-slide').click();
    await expect(page.locator('#slide-pos')).toHaveText('Slide 2 / 5');

    // thêm slide bố cục trích dẫn
    await page.locator('#new-slide-layout').selectOption('quote');
    await page.locator('#add-slide-btn').click();
    await expect(page.locator('.slide-item')).toHaveCount(6);
    await expect(page.locator('#slide-pos')).toHaveText('Slide 6 / 6');
    await expect(page.locator('#slide-pick-5')).toBeFocused();
    await page.locator('[data-path="slides.slides.5.title"]').fill('Câu nói kiểm thử.');
    await page.waitForTimeout(180);

    // đổi thứ tự lên rồi xóa có xác nhận (Escape hủy → xác nhận xóa)
    await page.locator('#slide-up-5').click();
    await expect(page.locator('#studio-status')).toHaveText('Đã chuyển slide sang vị trí 5.');
    await expect(page.locator('#slide-up-4')).toBeFocused();
    await page.locator('#slide-delete-btn').click();
    await expect(page.locator('.confirm-slide')).toBeVisible();
    await expect(page.locator('#slide-delete-cancel')).toBeFocused();
    await expect(page.locator('.confirm-slide')).toContainText('Xóa slide 5');
    await page.keyboard.press('Escape');
    await expect(page.locator('.confirm-slide')).toHaveCount(0);
    await expect(page.locator('#slide-delete-btn')).toBeFocused();
    await expect(page.locator('#studio-status')).toHaveText('Đã hủy xóa slide.');
    await expect(page.locator('.slide-item')).toHaveCount(6);
    await page.locator('#slide-delete-btn').click();
    await page.locator('#slide-delete-confirm').click();
    await expect(page.locator('.slide-item')).toHaveCount(5);
    await expect(page.locator('#studio-status')).toHaveText('Đã xóa slide 5. Còn 5 slide.');

    // xuất PPTX: tệp zip thật, có slide + notes XML, không có media ảnh
    const pptx = await downloadBuffer(page, () => page.locator('#export-pptx').click());
    await expect(page.locator('#export-status')).toHaveAttribute('data-state', 'ok');
    expect(pptx.name).toBe('tra-may-bai-trinh-bay-5-slide.pptx');
    expect(pptx.buf.subarray(0, 4).toString('hex')).toBe('504b0304');
    const raw = pptx.buf.toString('latin1');
    const entries = zipEntries(pptx.buf).map((e) => e.name);
    for (const entry of ['[Content_Types].xml', 'ppt/presentation.xml', 'ppt/slides/slide1.xml', 'ppt/slides/slide5.xml', 'ppt/notesSlides/notesSlide1.xml', 'ppt/notesSlides/notesSlide5.xml']) {
      expect(entries, `PPTX thiếu ${entry}`).toContain(entry);
    }
    // Chỉ cho phép thư mục rỗng ppt/media/ (PptxGenJS luôn tạo sẵn); không có bất kỳ tệp ảnh/media nào.
    const mediaFiles = entries.filter((n) => n.startsWith('ppt/media/') && !n.endsWith('/'));
    expect(mediaFiles, `PPTX có tệp media: ${mediaFiles.join(', ')}`).toEqual([]);
    expect(entries.filter((n) => n.startsWith('ppt/embeddings/') && !n.endsWith('/'))).toEqual([]);
    expect(raw).toContain('ppt/slides/slide1.xml');
    await expect(page.locator('#export-status')).toContainText('Đã tải tra-may-bai-trinh-bay-5-slide.pptx · 5 slide native kèm ghi chú · ');

    // PNG slide hiện tại 1920×1080
    const png = await downloadBuffer(page, () => page.locator('#export-png').click());
    expect(png.name).toMatch(/^tra-may-bai-trinh-bay-5-slide-slide-\d{2}\.png$/);
    expect(png.buf.readUInt32BE(16)).toBe(1920);
    expect(png.buf.readUInt32BE(20)).toBe(1080);

    await page.waitForTimeout(650);
    await page.reload();
    await studioReady(page);
    await openProject(page, 'Bài trình bày 5 slide');
    await expect(page.locator('.slide-item')).toHaveCount(5);
    expect(errors).toEqual([]);
  });

  test('infographic: không có nút PPTX, xuất PNG 1080×1620 và PDF 1 trang', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/studio.html');
    await studioReady(page);
    await openProject(page, 'Trà Mây — Bản tin mùa trà');
    await expect(page.locator('#export-pptx')).toBeHidden();
    await expect(page.locator('#editor-meta')).toContainText('Dự án mẫu · Thương hiệu hư cấu');
    const png = await downloadBuffer(page, () => page.locator('#export-png').click());
    await expect(page.locator('#export-status')).toHaveAttribute('data-state', 'ok');
    expect(png.name).toBe('tra-may-ban-tin-mua-tra-infographic.png');
    expect(png.buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(png.buf.readUInt32BE(16)).toBe(1080);
    expect(png.buf.readUInt32BE(20)).toBe(1620);
    const pdf = await downloadBuffer(page, () => page.locator('#export-pdf').click());
    const text = pdf.buf.toString('latin1');
    expect(pdf.name).toBe('tra-may-ban-tin-mua-tra.pdf');
    expect(text.startsWith('%PDF-')).toBe(true);
    expect((text.match(/\/Type\s*\/Page\b/g) || []).length).toBe(1);
    expect(text).toContain('/MediaBox [0 0 540. 810.]');
    expect(errors).toEqual([]);
  });
});

test.describe('Xưởng thiết kế trên mobile 375px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('bàn làm việc và trình biên tập không tràn ngang, vùng chạm đủ lớn', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/studio.html');
    await studioReady(page);
    const measure = () => page.evaluate(() => {
      const small = [];
      const selector = 'button, a.btn, a.nav-link, select, input:not([type=checkbox]), label.choice, .slide-pick, .theme-btn, .brand, .nav-cta';
      document.querySelectorAll(selector).forEach((el) => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) return;
        if (el.closest('[hidden]') || el.classList.contains('skip-link')) return;
        if (rect.width < 44 || rect.height < 44) small.push(`${el.tagName}#${el.id}.${el.className} ${Math.round(rect.width)}x${Math.round(rect.height)}`);
      });
      return { overflow: document.documentElement.scrollWidth - window.innerWidth, small };
    });
    const dash = await measure();
    expect(dash.overflow).toBeLessThanOrEqual(0);
    expect(dash.small).toEqual([]);
    for (const text of ['Trà Mây — Poster ra mắt', 'Trà Mây — Bản tin mùa trà', 'Trà Mây — Bài trình bày 5 slide']) {
      await openProject(page, text);
      const ed = await measure();
      expect(ed.overflow, `${text} tràn ngang`).toBeLessThanOrEqual(0);
      expect(ed.small, `${text} vùng chạm nhỏ`).toEqual([]);
      await backToDashboard(page);
    }
    expect(errors).toEqual([]);
  });
});

test.describe('Trang 404 & ổn định responsive', () => {
  test('URL lạ trả HTTP 404, có 3 lối thoát hoạt động', async ({ page }) => {
    const errors = collectErrors(page, { allow: [/\/khong-co-trang-nay$/, /status of 404/] });
    const res = await page.goto('/khong-co-trang-nay');
    expect(res.status()).toBe(404);
    await expect(page).toHaveTitle(/404/);
    await expect(page.locator('.error-actions a')).toHaveCount(3);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await page.locator('.error-actions a', { hasText: 'mẫu thật' }).click();
    await expect(page).toHaveURL(/\/mau\.html$/);
    expect(errors).toEqual([]);
  });

  test('320px: 6 trang không tràn ngang', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    for (const file of ['index.html', 'mau.html', 'quy-trinh.html', 'brief.html', 'kho.html', 'studio.html']) {
      await page.goto(`/${file}`);
      if (file === 'studio.html') await studioReady(page);
      if (file === 'kho.html') await page.waitForFunction(() => document.documentElement.dataset.khoReady === '1', null, { timeout: 15000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${file} tràn ngang ${overflow}px`).toBeLessThanOrEqual(1);
    }
  });
});
