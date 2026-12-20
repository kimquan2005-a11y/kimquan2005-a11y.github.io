# Kiến trúc — Website AI Graphic Studio

## 1. Quyết định kiến trúc

**Static multi-page site + ứng dụng client-side, không backend, không framework runtime.** Lý do:

- Các trang giới thiệu, hồ sơ mẫu, quy trình và lập brief chủ yếu là nội dung tĩnh; không cần CMS hay database.
- **Xưởng thiết kế** (`studio.html`) là ứng dụng web thật chạy hoàn toàn trong trình duyệt: dữ liệu dự án nằm trong `localStorage` (`ags.studio.v1`), dựng hình bằng canvas 2D, xuất PNG/PDF/PPTX bằng thư viện JavaScript đã vendor sẵn — không upload, không cần server.
- Xuất ra `dist/` tĩnh, deploy được lên Vercel / Cloudflare Pages / GitHub Pages hoặc chạy cục bộ bằng Node.
- Hiệu năng tốt, ít phụ thuộc, dễ bảo trì; đổi lại phải tự quản lý partial bằng build script và tự kiểm thử luồng canvas/export.

**Đã cân nhắc và loại:** Astro/Vite/Next (không cần cho 6 trang tĩnh và ứng dụng nhỏ, thêm dependency build); backend/DB/auth (không cần đồng bộ đám mây, không thu thập dữ liệu); backend Python/MCP của `AI-GRAPHIC-STUDIO` gốc (chạy cục bộ trên Windows, không thể chạy trên hosting tĩnh — Xưởng thiết kế web là bản thay thế client-side có giới hạn được công bố rõ).

## 2. Cấu trúc thư mục

```text
projects/ai-graphic-studio/
├─ package.json / package-lock.json
├─ playwright.config.mjs          # Playwright Test: testDir ./tests/e2e, Chrome hệ thống, webServer cổng 4311
├─ README.md, BRIEF.md, HANDOFF.md
├─ docs/
│  ├─ architecture.md             # tệp này
│  ├─ design-plan.md              # hướng thiết kế, token, component, states
│  ├─ test-report.md              # kết quả test thật + bằng chứng
│  ├─ optimization-report.md      # Lighthouse/a11y/SEO/security thật
│  ├─ design-review.md            # rà soát thiết kế, tương phản, responsive
│  ├─ security-review.md          # mô hình mối đe dọa, XSS, quyền riêng tư, dependency
│  └─ evidence/                   # test/e2e/a11y/lighthouse/npm-audit JSON + ảnh chụp
├─ scripts/
│  ├─ build.mjs                   # src → dist, kiểm tra asset/link nội bộ, canonical/sitemap khi có SITE_URL
│  ├─ serve.mjs                   # static server zero-dependency (dev/preview)
│  ├─ lighthouse.mjs              # đo 5 trang × mobile/desktop, ghi evidence
│  ├─ capture-evidence.mjs        # chụp 24 ảnh bằng chứng bằng Playwright
│  ├─ optimize-images.mjs         # tạo WebP từ đầu ra thật của AI-GRAPHIC-STUDIO
│  └─ make-og.mjs, og-template.html # render og-cover.jpg 1200×630
├─ src/
│  ├─ index.html                  # Trang chủ
│  ├─ mau.html                    # Hồ sơ mẫu + bộ lọc + dialog + video lazy
│  ├─ quy-trinh.html              # Quy trình, kiểm chứng, giới hạn
│  ├─ brief.html                  # Brief Builder
│  ├─ studio.html                 # Xưởng thiết kế (ứng dụng client-side)
│  ├─ 404.html
│  ├─ robots.txt
│  └─ assets/
│     ├─ css/styles.css           # Design system trang tĩnh + responsive + reduced-motion + print
│     ├─ css/studio.css           # Giao diện Xưởng thiết kế
│     ├─ js/main.js               # nav mobile, scroll reveal, tabs, marquee pause, năm hiện tại
│     ├─ js/gallery.js            # lọc + dialog chi tiết + video lazy (mau.html)
│     ├─ js/brief.js              # form, preview, localStorage, copy/download
│     ├─ js/studio/               # app.js, store.js, schema.js, scenes.js, render.js, views.js, exporters.js
│     ├─ vendor/                  # pptxgen.bundle.js (4.0.1), jspdf.umd.min.js (4.2.1) — nạp lazy
│     ├─ fonts/                   # 21 WOFF2 OFL (376.456 byte) + 2 giấy phép
│     ├─ img/                     # 23 WebP + og-cover.jpg + favicon/icon
│     ├─ video/motion-tra-may-1080p.mp4
│     └─ site.webmanifest
├─ tests/
│  ├─ run-tests.mjs               # 91 kiểm tra (G, A–I, J1–J15 studio)
│  ├─ a11y-check.mjs              # 38 lượt quét axe-core
│  ├─ helpers.mjs                 # startServer, scrollThrough, assert...
│  └─ e2e/studio.spec.mjs         # 14 Playwright Test
├─ dist/                          # kết quả build tĩnh (74 tệp, 9.864.816 byte; không commit)
└─ node_modules/                  # dependency dev (không đưa lên hosting)
```

## 3. Luồng dữ liệu & tính năng

### 3.1. Điều hướng
`index.html` (mặc định) ↔ `mau.html` ↔ `quy-trinh.html` ↔ `brief.html` ↔ `studio.html`; `404.html` cho đường dẫn sai. Header/footer nhất quán; `aria-current="page"` đặt đúng trang; mobile dùng nút menu mở panel toàn màn hình (khóa cuộn, Esc đóng, bẫy focus, trả focus về nút mở). Khi JavaScript tắt, CSS fallback `html:not(.js)` giữ menu mobile dạng danh sách tĩnh.

### 3.2. Tab “7 đầu ra” (trang chủ)
- Markup: `[role="tablist"]` + 7 `[role="tab"]` + 7 `[role="tabpanel"]` (ẩn bằng `hidden`).
- Hành vi: click / phím mũi tên / Home / End; cập nhật `aria-selected`, `tabindex`, `aria-controls`, `aria-labelledby`; chỉ tab đang chọn nằm trong thứ tự Tab.
- Không có JS vẫn đọc được vì tab đầu mở sẵn và nội dung panel có trong DOM.

### 3.3. Gallery & modal (`mau.html`)
- 12 thẻ `<button class="work-card">`, 4 bộ lọc `[data-filter]`; lọc bằng `hidden`, cập nhật vùng `aria-live`.
- Mỗi mục có `<template id="work-tpl-...">`; bấm thẻ → sao chép template vào `<dialog>` và `showModal()` (native bẫy focus).
- Đóng bằng nút X, Esc, click backdrop; dừng video, xóa nội dung, trả focus về thẻ vừa mở.
- Video chỉ được tạo trong modal khi mở (không tải 5,6 MB khi vào trang).

### 3.4. Brief Builder (`brief.html`)
- State lấy trực tiếp từ form; mọi render preview dùng `textContent` (không `innerHTML` với dữ liệu người dùng).
- Trường bắt buộc: tên dự án, ≥1 loại đầu ra, mục tiêu, khách hàng mục tiêu, thông điệp chính.
- Lưu nháp tự động debounce 400 ms vào `localStorage` khóa `ags.brief.v1` (flush khi `pagehide`); nút “Xóa toàn bộ” xác nhận 2 bước.
- Sao chép dùng Clipboard API (có fallback `textarea` + `execCommand`); tải `.txt` bằng `Blob`, tên `brief-<slug>-<YYYYMMDD>.txt`; nút “Điền ví dụ mẫu” dùng dữ liệu hư cấu Trà Mây có ghi chú.

### 3.5. Xưởng thiết kế (`studio.html`) — ứng dụng client-side

**Mô-đun (`src/assets/js/studio/`, ES module nạp bằng `<script type="module">`):**

| Tệp | Vai trò |
|---|---|
| `store.js` | Hằng số giới hạn/kiểu dự án, schema chuẩn hoá dữ liệu, `loadState`/`saveState` (`localStorage` khóa `ags.studio.v1`), `createProject`, `duplicateProject`, `newSlide`, `normalizeProject` (luôn bảo đảm đủ 3 khối `poster`/`infographic`/`slides`), tạo 3 dự án mẫu Trà Mây có nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0” |
| `schema.js` | Mô tả trường biên tập theo từng loại (text, textarea, list, chọn…), giới hạn độ dài, `getByPath`/`setByPath` |
| `scenes.js` | Dựng **scene graph** dùng chung (rect / line / circle / text) từ dữ liệu dự án; đo chữ bằng `canvas.measureText` (cache theo font/cỡ, xử lý letter-spacing) |
| `render.js` | Vẽ scene graph lên canvas 2D (preview, thumbnail, PNG, PDF); `canvasToBlob` |
| `exporters.js` | `ensureFonts` (nạp đủ mặt chữ trước khi đo/vẽ), xuất PNG, PDF (jsPDF nạp lazy, ảnh JPEG 0.92, tỷ lệ 0.5 px→pt), PPTX (PptxGenJS nạp lazy, chỉ bài trình bày, shape/text native + ghi chú) |
| `views.js` | Dựng DOM bằng DOM API (`h`, `buildProjectCard`, `buildThemePicker`, `buildSlideManager`, `buildInspectorFields`) — không `innerHTML` với dữ liệu người dùng |
| `app.js` | Điều khiển: boot, bàn làm việc (tạo/đổi tên/nhân bản/xóa 2 bước/lọc), mở trình biên tập, sửa trường, đổi theme, quản lý slide, autosave debounce 450 ms + flush `pagehide`/`visibilitychange`, xuất tệp và thông báo trạng thái |

**Dữ liệu & giới hạn:**
- Mỗi dự án luôn có 3 khối dữ liệu `poster`, `infographic`, `slides`; giao diện chỉ hiện khối theo `type` đang chọn. Dự án bài trình bày mới có sẵn 3 slide khởi tạo (Bìa / Nội dung chính / Kết thúc).
- Kiểu: Poster 1080×1350 (4:5), Infographic 1080×1620 (2:3), Bài trình bày 16:9 (1920×1080). 5 kiểu slide: `cover`, `points`, `stats`, `quote`, `closing`; mỗi slide có ghi chú diễn giả.
- 4 theme: `paper`, `pine`, `clay`, `ink`. Tối đa 40 dự án; tên tối đa 60 ký tự; có kiểm tra trùng tên khi tạo/nhân bản (thêm ` 2`, ` 3`…); tên rỗng quay về “Poster chưa đặt tên”…
- Dữ liệu chỉ trong trình duyệt đang dùng; không đồng bộ giữa thiết bị; xóa dữ liệu trình duyệt sẽ mất dự án.

**Xuất tệp:**
- **PNG:** canvas đúng kích thước gốc (poster 1080×1350, infographic 1080×1620, mỗi slide 1920×1080), tải về qua `Blob` + `URL.createObjectURL`.
- **PDF:** jsPDF 4.2.1 nạp động khi bấm xuất; mỗi trang là ảnh JPEG chất lượng 0.92 (raster, không vector/CMYK); poster 1 trang 540×675 pt, infographic 1 trang 540×810 pt, bài trình bày 1 trang/slide 960×540 pt.
- **PPTX:** chỉ hiện nút với bài trình bày; PptxGenJS 4.0.1 nạp động; mỗi slide gồm shape/text gốc biên tập được (không nhúng ảnh), kèm `addNotes`; font thay thế Georgia/Arial/Consolas. Thư viện luôn ghi một entry thư mục rỗng `ppt/media/` trong zip — đã kiểm chứng không có tệp media nào bên trong.
- **Chưa kiểm chứng:** chưa mở PPTX bằng Microsoft PowerPoint / LibreOffice / WPS (máy không cài); mới kiểm cấu trúc zip/OOXML, số slide, shape/text, ghi chú, không media nhúng. Chưa thử in PDF thực tế.

**Hiệu năng boot:** `app.js` chờ `ensureFonts()` rồi mới dựng scene/thumbnail (tránh đo chữ bằng font dự phòng); sau khi vẽ xong toàn bộ thumbnail bàn làm việc mới đặt `document.documentElement.dataset.studioReady = '1'` (test và ảnh chụp chờ cờ này). Trên mobile CPU 4×, chi phí style/layout lần đầu và boot là phần lớn TBT — xem `docs/optimization-report.md`.

### 3.6. Build & kiểm tra
`scripts/build.mjs`:
1. Xóa/tạo `dist/`, copy toàn bộ `src/`.
2. Quét tất cả `.html`: kiểm tra `href`/`src` nội bộ trỏ tới tệp tồn tại trong `dist/` (bỏ qua `#`, `mailto:`, `http(s):`), báo lỗi nếu thiếu.
3. Nếu có env `SITE_URL`: chèn `<link rel="canonical">`, `og:url`, đổi `og:image` thành URL tuyệt đối cho 5 trang nội dung (không gồm 404), sinh `sitemap.xml` 5 URL và thêm `Sitemap:` vào `robots.txt`; URL sai bị từ chối (exit 1).
4. In kích thước output.

`scripts/serve.mjs`: HTTP server tĩnh zero-dependency, MIME type đúng, hỗ trợ Range request (video), `/` → `index.html`, đường dẫn không đuôi → `.html`, 404 → `404.html`, header bảo mật cơ bản (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, `Permissions-Policy`), `Cache-Control: no-store` cho dev. Không dùng cho production.

## 4. Nội dung & nguồn dữ liệu

| Dữ liệu | Nguồn | Ghi chú |
|---|---|---|
| Ảnh mẫu (WebP) | `AI-GRAPHIC-STUDIO/projects/tra-may-campaign/exports/*`, `.../tra-may-motion/work/previews/*` | Tối ưu bằng `sharp`, không sửa nguồn; `docs/evidence/image-optimization.json` |
| Video motion 1080p | `AI-GRAPHIC-STUDIO/exports/tra-may-motion/tra-may-motion-1080p.mp4` | Bản sao y nguyên 5 610 798 B |
| Font | `AI-GRAPHIC-STUDIO/typography/fonts` (Be Vietnam Pro, Playfair Display) | SIL OFL 1.1; bản web dùng WOFF2 (21 tệp, 376.456 byte) + 2 giấy phép |
| Số liệu QA | `qa-report.json` của 2 dự án mẫu | Trích đúng ngày/giờ/số liệu; ghi “lần kiểm chứng gần nhất” |
| Credit ảnh CC0 | `projects/tra-may-campaign/assets/credits.json` | Ghi trong modal + mục ghi công ở `mau.html` |
| Brief Builder | Người dùng nhập | Chỉ lưu `localStorage` (`ags.brief.v1`), không gửi mạng |
| Xưởng thiết kế | Người dùng nhập + 3 dự án mẫu Trà Mây | Lưu `localStorage` (`ags.studio.v1`); dữ liệu mẫu có nhãn hư cấu/CC0 |

## 5. Bảo mật & quyền riêng tư

- Không có backend, không thu thập dữ liệu, không cookie, không analytics, không tài nguyên bên thứ ba (font/JS/ảnh/thư viện vendor đều self-host).
- Brief và dự án Xưởng thiết kế chỉ nằm trong `localStorage` trình duyệt người dùng; không truyền qua mạng.
- Không dùng `eval`/`new Function`/`innerHTML` với dữ liệu người dùng; preview/editor dựng bằng DOM API + `textContent`; URL tải về tạo bằng `Blob` + `URL.createObjectURL` và thu hồi sau khi dùng.
- `localStorage` được đọc qua `JSON.parse` có `try/catch`, chuẩn hoá/giới hạn kiểu & độ dài trước khi dùng; dữ liệu hỏng hoặc storage bị chặn không làm sập ứng dụng.
- Thư viện vendor (`pptxgen.bundle.js`, `jspdf.umd.min.js`) là bản sao cố định trong `src/assets/vendor/`, không gọi mạng, chỉ nạp khi người dùng bấm xuất tệp.
- Header bảo mật từ server local; khi deploy tĩnh cần cấu hình thêm headers tại nền tảng (ghi trong README/security-review).
- `.gitignore` chặn `node_modules/`, `dist/`, log, `.env*`, artifact test.

## 6. Triển khai & rollback

- **Build:** `npm ci && npm run build` → thư mục `dist/` (74 tệp, 9.864.816 byte khi không đặt `SITE_URL`).
- **Trạng thái hiện tại (2026-12-20):** repo công khai `https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io` — nhánh `main` chứa source + tài liệu + bằng chứng; nhánh `gh-pages` chứa bản build tĩnh của `dist/` (build với `SITE_URL=https://kimquan2005-a11y.github.io`, kèm `.nojekyll`) và đang được **GitHub Pages** phục vụ tại **https://kimquan2005-a11y.github.io/** (HTTPS bắt buộc, gzip + CDN, `Cache-Control: max-age=600`). Không có `dist/`/`node_modules/` trên `main`. Chi tiết lệnh deploy/rollback: `HANDOFF.md` mục 8.
- **Build bản deploy:** `$env:SITE_URL = "https://kimquan2005-a11y.github.io"; npm.cmd run build` → `dist/` có `canonical`, `og:url`, `og:image` tuyệt đối, `sitemap.xml` 5 URL, `robots.txt` dòng `Sitemap:` (77 tệp trong worktree `gh-pages` gồm `sitemap.xml`, `.nojekyll`).
- **GitHub Pages:** dùng repo `<tài-khoản>.github.io` phục vụ ở gốc tên miền nên đường dẫn gốc `/...` trong `dist/404.html` hoạt động không cần base path; nếu chuyển sang project page dưới thư mục con phải xử lý base path trước.
- **Cloudflare Pages / Vercel (phương án thay thế):** build command `npm run build`, output `dist`; đặt `SITE_URL` để sinh canonical/sitemap; cho phép CSP/cache header tùy chỉnh.
- **Rollback:** nhánh `gh-pages` giữ lịch sử commit — push lại commit tốt trước đó (hoặc `revert`) để GitHub Pages build lại; lịch sử `main` giữ nguyên.
- **Kiểm chứng sau deploy:** `docs/evidence/production-check.json` (45/45 đạt) và `docs/evidence/lighthouse-production-summary.json` (10/10 lượt: desktop TB 100, mobile TB 89, A11y/BP/SEO 100).

## 7. Rủi ro còn lại

- **Đã giải quyết bằng deploy:** URL công khai/domain thật (GitHub Pages `https://kimquan2005-a11y.github.io`) — bản deploy đã build với `SITE_URL` nên có canonical/OG URL tuyệt đối/sitemap; Lighthouse đã đo cả local lẫn production.
- Chưa có CSP tùy chỉnh/cache dài hạn trên GitHub Pages (giới hạn nền tảng; cần Cloudflare Pages/Vercel nếu muốn).
- Chưa có thông tin liên hệ thật → không có form gửi đi; CTA dừng ở bước tạo brief để người dùng tự gửi.
- Xưởng thiết kế: PDF là raster JPEG; PPTX chưa mở thử trong phần mềm văn phòng; dữ liệu không đồng bộ thiết bị; giới hạn 40 dự án; TBT mobile còn cao (xem optimization-report).
- Chỉ kiểm chứng trên Chrome 159 / Windows 11; chưa test Firefox/Safari/Edge thật.
- Hình ảnh/video mẫu thuộc dự án mẫu Trà Mây; khi có dự án khách hàng thật cần thay nội dung gallery + credit tương ứng.
