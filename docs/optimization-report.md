# Báo cáo tối ưu & chất lượng — Website AI Graphic Studio

- **Ngày đo:** 2026-12-21 (giờ lưu bằng chứng là UTC; máy chạy UTC+7) — đo lại toàn bộ sau khi **tối ưu font còn 12 WOFF2**, **sửa CLS `studio.html`** và bổ sung **bộ công cụ PPTX** (validator cấu trúc + hậu xử lý animation OOXML).
- **Môi trường:** Windows 11, Node.js v26.15.1, npm 11.21.3, Chrome 159.0.8154.108 (`C:\Program Files\Google\Chrome\Application\chrome.exe`), Lighthouse 13.9.1.
- **Cách đo local:** `node scripts/lighthouse.mjs` — server tĩnh localhost `http://127.0.0.1:4320` phục vụ `dist/` (không nén gzip/brotli, không CDN, không cache, header `Cache-Control: no-store`), Chrome headless. Lighthouse dùng cấu hình mặc định (mobile: Moto G Power, CPU 4×, mạng chậm mô phỏng; desktop: preset desktop).
- **Cách đo production:** Lighthouse 13.9.1 + Chrome headless gọi trực tiếp `https://kimquan2005-a11y.github.io/…` (GitHub Pages: gzip, CDN, HTTPS, `Cache-Control: max-age=600`), cùng preset mobile/desktop mặc định. Bản deploy hiện tại là commit `11dc106` trên nhánh `gh-pages` (82 tệp theo dõi).
- **Bằng chứng Lighthouse local:** `docs/evidence/lighthouse-summary.json` (`executedAt 2026-12-21T10:04:26.149Z`, 127.751 ms, 12/12 lượt) và 12 báo cáo trong `docs/evidence/lighthouse/*.json`.
- **Bằng chứng Lighthouse production:** `docs/evidence/lighthouse-production-summary.json` (`executedAt 2026-12-21T10:10:02.769Z`, 145.985 ms, 12/12 lượt) và 12 báo cáo trong `docs/evidence/lighthouse-production/*.json`; chạy lại riêng 3 lượt mobile cho `studio.html`: `docs/evidence/lighthouse-production-studio-recheck.json` (`capturedAt 2026-12-21T10:10:54.615Z`, 90/90/90). Kiểm tra chức năng production: `docs/evidence/production-check.json` (`executedAt 2026-12-21T10:07:01.562Z`, **59/59 đạt**, 0 lỗi).
- **Bằng chứng khác:** `docs/evidence/a11y-results.json`, `docs/evidence/test-results.json`, `docs/evidence/e2e-results.json`, `docs/evidence/pptx-tools-test.log`, `docs/evidence/pptx-validation-kho.json`, `docs/evidence/npm-audit-summary.json` (`2026-12-21T10:15:13.069Z`), `docs/evidence/image-optimization.json`.

## 1. Kết quả Lighthouse (12/12 lượt đo thành công — 6 trang × mobile/desktop)

### 1.1. Lighthouse local

| Preset | Trang | Performance | Accessibility | Best Practices | SEO | LCP (ms) | TBT (ms) | CLS | TTFB (ms) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | `index.html` | 99 | 100 | 100 | 100 | 1230 | 133 | 0,008 | 3 |
| Mobile | `mau.html` | 100 | 100 | 100 | 100 | 1355 | 51 | 0,017 | 1 |
| Mobile | `quy-trinh.html` | 98 | 100 | 100 | 100 | 1262 | 151 | 0,023 | 1 |
| Mobile | `brief.html` | **88** | 100 | 100 | 100 | 1205 | **464** | 0,017 | 1 |
| Mobile | `kho.html` | 100 | 100 | 100 | 100 | 1506 | 11 | 0,023 | 1 |
| Mobile | `studio.html` | 98 | 100 | 100 | 100 | 1657 | 100 | 0,006 | 1 |
| Desktop | `index.html` | 100 | 100 | 100 | 100 | 334 | 0 | 0,007 | 1 |
| Desktop | `mau.html` | 100 | 100 | 100 | 100 | 339 | 0 | 0,011 | 1 |
| Desktop | `quy-trinh.html` | 100 | 100 | 100 | 100 | 302 | 0 | 0,013 | 2 |
| Desktop | `brief.html` | 100 | 100 | 100 | 100 | 533 | 43 | 0,007 | 2 |
| Desktop | `kho.html` | 100 | 100 | 100 | 100 | 326 | 0 | 0,013 | 2 |
| Desktop | `studio.html` | 99 | 100 | 100 | 100 | 326 | 8 | 0,062 | 2 |

**Trung bình local:**

| Preset | Performance | Accessibility | Best Practices | SEO |
|---|---:|---:|---:|---:|
| Mobile | **97** | 100 | 100 | 100 |
| Desktop | **100** | 100 | 100 | 100 |

### 1.2. Lighthouse production (`https://kimquan2005-a11y.github.io`)

| Preset | Trang | Performance | Accessibility | Best Practices | SEO | LCP (ms) | TBT (ms) | CLS | TTFB (ms) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | `index` | **86** | 100 | 100 | 100 | 1225 | **549** | 0 | 468 |
| Mobile | `mau` | 92 | 100 | 100 | 100 | 989 | 364 | 0 | 320 |
| Mobile | `quy-trinh` | **87** | 100 | 100 | 100 | 917 | **520** | 0 | 443 |
| Mobile | `brief` | 91 | 100 | 100 | 100 | 1612 | 340 | 0 | 337 |
| Mobile | `kho` | 97 | 100 | 100 | 100 | 1237 | 178 | 0 | 391 |
| Mobile | `studio` | 90 | 100 | 100 | 100 | 969 | 405 | 0 | 338 |
| Desktop | `index` | 100 | 100 | 100 | 100 | 451 | 0 | 0,009 | 55 |
| Desktop | `mau` | 100 | 100 | 100 | 100 | 535 | 0 | 0,011 | 332 |
| Desktop | `quy-trinh` | 100 | 100 | 100 | 100 | 343 | 15 | 0,013 | 62 |
| Desktop | `brief` | 100 | 100 | 100 | 100 | 387 | 0 | 0,017 | 82 |
| Desktop | `kho` | 100 | 100 | 100 | 100 | 485 | 12 | 0,011 | 71 |
| Desktop | `studio` | 99 | 100 | 100 | 100 | 610 | 29 | 0,015 | 394 |

**Trung bình production:**

| Preset | Performance | Accessibility | Best Practices | SEO |
|---|---:|---:|---:|---:|
| Mobile | **91** | 100 | 100 | 100 |
| Desktop | **100** | 100 | 100 | 100 |

**Chạy lại 3 lượt mobile production cho `studio.html`** (`docs/evidence/lighthouse-production-studio-recheck.json`): Performance **90 / 90 / 90**; LCP 910 / 1188 / 907 ms; TBT **412 / 390 / 418 ms**; CLS **0 / 0 / 0**; Speed Index 1575 / 2457 / 1607 ms; TTI 1904 / 1807 / 1921 ms; 24 request, transfer 273.463 / 273.723 / 273.456 B; font thực tải **10 tệp / 191.667 / 191.652 / 191.519 B** (`fetchTime` `2026-12-21T10:10:23.162Z` / `10:10:34.293Z` / `10:10:46.771Z`).

**Đối chiếu mục tiêu trong BRIEF (R9):** mục tiêu mobile Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95; desktop tương tự.

- **Accessibility / Best Practices / SEO:** **100 cả 24/24 lượt** (12 local + 12 production).
- **Desktop Performance:** local trung bình **100** (5/6 trang 100, `studio` 99); production trung bình **100** (5/6 trang 100, `studio` 99).
- **Mobile Performance:** local trung bình **97** (5/6 trang 98–100; riêng `brief.html` **88** do TBT 464 ms); production trung bình **91** (`kho` 97, `mau` 92, `brief` 91, `studio` 90, `quy-trinh` **87**, `index` **86**). Trung bình mobile đã đạt ngưỡng 90 ở cả local và production, nhưng **cá nhân còn 3 trang dưới 90** (`brief.html` local 88; `index` production 86; `quy-trinh` production 87) — ghi nhận trung thực, không che giấu.

> **Độ dao động & số cũ (trung thực):** Lighthouse mobile trên máy này dao động theo tải CPU (Chrome headless + tiến trình khác). `studio.html` mobile từng đo **73–78** ở các lần trước (đó là số cũ, không phải kết quả hiện tại); lần này **98 local**, **90 production** và chạy lại 3 lượt production đều **90**. Số **85** production của `studio.html` từng lưu trong báo cáo 2026-12-20 cũng là số cũ trước đợt tối ưu font + sửa CLS. Ngược lại `brief.html` local từng cao hơn, lần này 88 do TBT 464 ms; `index`/`quy-trinh` production lần này 86/87 (TBT 549/520 ms). Báo cáo chỉ dùng bộ số 2026-12-21 trong `docs/evidence/` và không tuyên bố mọi trang đã đạt 90.

### 1.3. Lịch sử sửa CLS của `studio.html`

- Trước đây `studio.html` desktop từng đạt Perf 85 với CLS 0,267 do **footer bị đẩy xuống** khi khối `.studio-shell` ngắn hơn chiều cao viewport; đã sửa bằng `.studio-shell { min-height: 100vh; padding-block: … }` và override khi in `.studio-shell { min-height: 0; padding: 0; }`, đưa CLS về mức nhỏ.
- **Đợt này — lỗi CLS khi sửa font:** sau khi cắt font, `studio.html` desktop bị CLS cao (thử nghiệm `display:none` cho `.studio-shell` cho kết quả 0,111 / 0,111 / 0,173 → **đã loại bỏ**). Phương án giữ lại trong `src/assets/css/studio.css`: ẩn khung làm việc bằng `visibility` cho tới khi app mount — `html.js:not([data-studio-mounted]) .studio-shell { visibility: hidden; }` — và đặt `document.documentElement.dataset.studioMounted = '1'` trong `boot()` (cả nhánh thành công lẫn `boot().catch`). Cách này giữ chỗ layout, không để footer nhảy và vẫn để `<noscript>` đọc được.
- **Kết quả đo 2026-12-21:** `studio.html` desktop local **99** / CLS **0,062** (một lần font-swap trong `UL.studio-facts`, vẫn trong ngưỡng “good” < 0,1); production desktop **99** / CLS **0,015**; mobile local **98** / CLS **0,006**; production mobile **90** / CLS **0** (3 lần chạy lại đều 0). Các trang khác: mobile local CLS 0,008–0,023, desktop local 0,007–0,062; production mobile 0, desktop 0,009–0,017. Đã thử `.studio-lead { max-width: 37.5em }` nhưng **loại bỏ** vì không cải thiện đủ và không cần thêm CSS.

### 1.4. Phân tích TBT mobile (nguyên nhân chung, không phải lỗi logic)

- **TBT mobile đo được lần này:** local **11–464 ms** (`brief` 464, `quy-trinh` 151, `index` 133, `studio` 100, `mau` 51, `kho` 11); production **178–549 ms** (`index` 549, `quy-trinh` 520, `studio` 405, `mau` 364, `brief` 340, `kho` 178). Desktop: local 0–43 ms, production 0–29 ms.
- **Khi máy đã ấm (đo ở đợt trước, 4× CPU throttle, cùng trang studio):** tổng thời gian JS + dựng hình + vẽ chỉ **~40,5 ms** — DOM 8,4 ms, dựng scene/thumbnail 14,9 ms, paint 16,8 ms. Logic ứng dụng không phải nút cổ chai.
- **Khi tải lạnh (boot trace studio trước đây):** import module ~1.663 ms, chờ font ~1.057 ms, dựng scene ~899 ms, layout ~302 ms, paint ~119 ms; long task đầu tiên chiếm ~936–1.763 ms. Tổng main-thread: Style & Layout ~1.218 ms, Other ~1.053 ms, Script ~675 ms.
- **Nguyên nhân:** chi phí **style/layout lần đầu** của giao diện nhiều control (form thuộc tính, danh sách slide, lưới thẻ, trang Kho có 7 thẻ + ảnh) + **nạp module ES + font + canvas lần đầu** trên CPU bị throttle 4×; với production cộng thêm TTFB mạng thật (mobile 320–468 ms, desktop 55–394 ms) và dao động CPU/mạng giữa các lần đo. Lần này font đã giảm còn 12 WOFF2 và `studio` ổn định hơn (100 ms local, 405 ms production, 3 lần chạy lại 390–418 ms).
- **Vì sao chưa tối ưu sâu thêm:** các thay đổi sâu (tách nhỏ/trì hoãn module, vẽ thumbnail sau, bỏ font chờ ban đầu, tách critical CSS) có rủi ro cao cho lợi ích không ổn định trên localhost và có thể ảnh hưởng chức năng đã kiểm thử. Đợt này ưu tiên tối ưu font + sửa CLS + bộ công cụ PPTX; hướng cụ thể ở mục 6, trước mắt soi trace `brief.html` local 88 và `index`/`quy-trinh` production 86–87.

### 1.5. Các trang còn lại & ghi chú

- **Trang `kho.html`:** local mobile **100** (LCP 1506 ms, TBT 11 ms, CLS 0,023, TTFB 1 ms), desktop **100** (LCP 326 ms, TBT 0 ms, CLS 0,013); production mobile **97** (LCP 1237 ms, TBT 178 ms, TTFB 391 ms), desktop **100** (LCP 485 ms, TBT 12 ms, CLS 0,011, TTFB 71 ms) — trang tĩnh đọc `kho/manifest.json` (3.756 byte) + 7 ảnh xem trước (dùng chung 3 tệp JPEG, lazy) + tệp chỉ tải khi bấm.
- **Tối ưu font:** `src/assets/fonts/` còn **12 WOFF2 / 233.980 byte** (từ 21 tệp / 376.456 byte; −9 tệp, −142.476 byte). Trên production, `studio.html` mobile thực tải 10 tệp font / 191.519–191.667 B qua mạng (recheck 3 lượt). Không thêm preload nào: giữ 4 preload chính; đã cân nhắc và **không preload** Playfair italic.
- **So sánh local ↔ production:** production có TTFB cao hơn do mạng thật nhưng được gzip + CDN. Mobile production 86–97, mobile local 88–100; desktop production 99–100, desktop local 99–100. `studio.html` mobile local 98 / production 90 (recheck 90/90/90); không còn số 73 cũ.
- **Không có long task nào đáng kể trên desktop các trang tĩnh:** TBT 0–43 ms; LCP desktop local 302–533 ms, production 343–610 ms.

## 2. Việc đã tối ưu trong sản phẩm

| Hạng mục | Đã làm | Bằng chứng / ghi chú |
|---|---|---|
| Ảnh | 23 biến thể WebP responsive (nhiều kích thước, có `srcset`/`sizes`), tổng 2.386.548 byte (~2,28 MiB), sinh từ đầu ra thật của dự án mẫu bằng `sharp` | `docs/evidence/image-optimization.json`, `scripts/optimize-images.mjs` |
| Ảnh xem trước Kho | 3 ảnh JPEG 560 px (tổng 267.297 byte) cho 7 mục (dùng chung theo dự án), `loading="lazy"` + `decoding="async"` + `width`/`height`; tệp gốc chỉ tải khi bấm “Tải” | `src/kho/thumbs/`, `src/kho/manifest.json`, K3, K5 |
| Thuộc tính ảnh | Mọi `<img>` có `width`, `height`, `alt`; ảnh dưới màn hình đầu dùng `loading="lazy"` + `decoding="async"`; ảnh hero/above-the-fold ưu tiên tải | Kiểm tra A5, C2 |
| Ảnh OG | `og-cover.jpg` 1200×630 render bằng Playwright + Chrome từ `scripts/og-template.html` (dùng SVG/HTML tiếng Việt có dấu thay vì text trong SVG bị vỡ dấu qua sharp) | `scripts/make-og.mjs`, `src/assets/img/og-cover.jpg`; production HTTP 200 |
| Video | Không đặt thẻ `<video>` trong HTML; chỉ tạo khi mở dialog mẫu “Video 1080p”; đóng dialog thì gỡ video; poster + `preload="metadata"`; server local hỗ trợ Range 206 | E12, production `video-range` 206 đúng 1024 byte |
| **Font (mới tối ưu)** | **12 tệp WOFF2 / 233.980 byte** (−9 tệp, −142.476 byte so với 21 tệp / 376.456 byte): chỉ giữ Be Vietnam Pro 400/600 normal + Playfair Display variable normal/italic; bỏ Be Vietnam Pro 500/700/italic không dùng; `font-display: swap`; giữ 4 preload chính (Be Vietnam Pro 400 vietnamese/latin + Playfair Display variable vietnamese/latin); subset còn lại tải theo `unicode-range` | `src/assets/fonts/`, `src/assets/css/styles.css`, Lighthouse production recheck (10 font / 191,5–191,7 KB thực tải ở `studio.html` mobile) |
| CSS | `styles.css` 73.974 byte (design system trang tĩnh), `kho.css` 6.673 byte (riêng trang Kho), `studio.css` 34.793 byte (riêng Xưởng thiết kế, có rule `html.js:not([data-studio-mounted]) .studio-shell { visibility: hidden; }`); custom properties, không framework, không ảnh nền lớn, không gradient tím/glassmorphism/glow | `dist/assets/css/` |
| JavaScript | JS thuần không thư viện runtime: `main.js` 7.455 B, `gallery.js` 5.519 B, `brief.js` 25.379 B (defer), `kho.js` 12.366 B (chỉ tải ở `kho.html`); `studio/` gồm 8 ES module tổng **167.059 B** (trong đó `app.js` 51.119 B, có `dataset.studioMounted = '1'` trong `boot()` và `boot().catch`), chỉ tải ở `studio.html`; không analytics, không third-party request | Kiểm tra mạng A4/E2E |
| Thư viện xuất tệp | PptxGenJS 4.0.1 (460.889 B / 450,1 KB) + jsPDF 4.2.1 (420.165 B / 410,3 KB) **không nằm trong đường tải ban đầu** — chỉ nạp động khi người dùng bấm xuất tệp | `src/assets/vendor/`, `src/assets/js/studio/exporters.js` |
| Kho sản phẩm | Dữ liệu tĩnh `src/kho/` → `dist/kho/`: `manifest.json` 3.756 byte (7 mục `version: 1`), 7 tệp thật (poster PNG 202.376 + PDF 151.321 B; infographic PNG 255.882 + PDF 195.011 B; slides PNG 200.711 + PDF 592.566 + PPTX 117.462 B; **tổng 1.715.329 byte**), 3 ảnh xem trước. Trang chỉ tải manifest + ảnh xem trước; không tải trước tệp gốc | `src/kho/manifest.json`, K1–K5, `production-check.json` (`kho:files-http` tổng 1.715.329 byte) |
| Animation | Tôn trọng `prefers-reduced-motion`: dừng marquee, ẩn nút pause, tắt reveal, dải định dạng wrap gọn (không tạo vùng cuộn ngang) | H1, H2; ảnh `state-index-reduced-motion-1440.png` |
| **Layout stability (mới sửa)** | Giữ `.studio-shell { min-height: 100vh }` chống nhảy footer; thêm ẩn theo `visibility` tới khi mount (`data-studio-mounted`), tránh CLS khi font-edit/tải app. Đo được: mobile local 0,006–0,023, production 0; desktop local 0,007–0,062 (studio 0,062), production 0,009–0,017 | Lighthouse local + production + recheck 3 lượt mobile studio (CLS 0/0/0) |
| Build | Build tĩnh không bundle runtime, không source map, không `node_modules` trong `dist/`; tự kiểm tra liên kết nội bộ; sạch **80 tệp / 11.648.444 byte** khi không có `SITE_URL`; bản deploy có `SITE_URL`: **81 tệp / 11.650.815 byte** (gồm `sitemap.xml` 6 URL 947 byte); nhánh `gh-pages` **82 tệp theo dõi** (81 tệp build + `.nojekyll`) | G1–G3, `gh-pages` commit `11dc106` |
| **Công cụ PPTX (mới)** | Bộ Node.js thuần, **không thêm dependency** (`node:zlib` + parser ZIP/XML riêng): `scripts/validate-pptx.mjs` kiểm ZIP/CRC → OPC → content types → relationships → XML well-formed → PresentationML shape id → transition/timing/bldLst; `scripts/pptx-animation-postprocess.mjs` trích/chèn lại animation OOXML (`extract`/`patch`/`inspect`) cho trường hợp Canva MCP export làm mất animation | `tests/pptx-tools.test.mjs` **14/14 pass** (`docs/evidence/pptx-tools-test.log`); validator trên PPTX mẫu Kho: **17 check — 16 pass, 1 cảnh báo, 0 lỗi**, `ok: true`, 5 slide, 0 timing/transition/effect, 55 part, 117.462 B (`docs/evidence/pptx-validation-kho.json`, `2026-12-21T09:52:02.293Z`). Cảnh báo là 4 Override mồ côi `slideMaster2..5` do PptxGenJS 4.0.1; `--strict` sẽ fail đúng thiết kế. Post-processor mới kiểm trên mẫu/round-trip local, **chưa có vòng Canva MCP trực tiếp** và **chưa phát thử trong PowerPoint/LibreOffice** (xem `docs/pptx-tools.md`) |
| Server preview | Hỗ trợ Range request cho video, extensionless → `.html`, 404 thật, header bảo mật cơ bản (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`) | `scripts/serve.mjs` |
| Không-JS mobile | Fallback CSS `html:not(.js)` trong `@media (max-width: 1080px)` giữ menu mobile dạng danh sách tĩnh khi JavaScript tắt (không cần JS) | H3 |
| Kho & upload | Manifest JSON tách khỏi HTML (3.756 byte, đọc bằng `fetch` cùng origin); trang Kho chỉ thêm `kho.js` 12.366 B + `kho.css` 6.673 B; ảnh xem trước lazy; token/upload chỉ chạy khi người dùng chủ động và chỉ gọi `https://api.github.com` | K1–K13, `docs/security-review.md` |

## 3. Accessibility (axe-core 4.14.1)

- **40 lượt quét, 0 vi phạm** trên bộ tag `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`; **1.722 lượt pass**; 0 lỗi chạy; **165,0 giây** (`docs/evidence/a11y-results.json`, `executedAt 2026-12-21T09:51:49.817Z`).
- **Phạm vi 40 lượt:** 7 trang (`index`, `mau`, `quy-trinh`, `brief`, `kho`, `studio`, `404`) × desktop 1440 px + mobile 375 px = 14 lượt; 7 tab năng lực trang chủ @1440 = 7; `mau.html` lọc `identity`, dialog poster (desktop + mobile), dialog video = 4; `brief.html` lỗi, ví dụ mẫu (desktop + mobile) = 3; `studio.html` 8 trạng thái desktop (bàn làm việc, lọc, đổi tên, xác nhận xóa dự án, editor poster, editor infographic, editor slides, xác nhận xóa slide) + 4 trạng thái mobile 390 = 12.
- Đã sửa các nhóm lỗi phát hiện qua axe:
  1. `label-content-name-mismatch` trên `.brand` ở các trang: bỏ `aria-label` khác nội dung nhìn thấy, thêm `<span class="sr-only">— về trang chủ</span>`.
  2. `scrollable-region-focusable` trên `.marquee` khi `prefers-reduced-motion: reduce`: chuyển dải định dạng sang wrap nhiều dòng căn giữa, ẩn track trùng, không còn vùng cuộn ngang.
  3. `label-content-name-mismatch` ×10 trên nút đổi thứ tự slide trong Xưởng thiết kế (chữ “Lên”/“Xuống” nhìn thấy khác `aria-label`): bỏ chữ khỏi DOM, vẽ glyph `↑`/`↓` bằng CSS `::before`, giữ `aria-label` đầy đủ.
  4. **Mới — `label-content-name-mismatch` ×7 trên nút tải của trang Kho** (desktop 1440 + mobile 375): `aria-label` (“Tải tệp …”) không bắt đầu bằng nhãn nhìn thấy (“Tải PNG · 198 KB”) → đổi thành `<nhãn nhìn thấy> — <tên tệp>` (ví dụ “Tải PNG · 198 KB — tra-may-poster-ra-mat-poster.png”); quét lại 40 lượt đạt 0 vi phạm.
- Đã sửa thêm trước đó: `role="region"` cho vùng preview brief có `aria-label`, mô tả văn bản cho video không âm thanh, bẫy focus chủ động cho dialog (12 lần Tab/Shift+Tab).
- **Còn “cần xem tay” (incomplete, không phải vi phạm) — 401 node trên toàn bộ 40 lượt quét:**
  - `color-contrast` — **386 node** (gồm 13 node ở `kho.html` desktop + 8 node ở `kho.html` mobile): chủ yếu ký tự mũi tên `→`/`↓`/`↑` trong `<span aria-hidden="true">` (axe bỏ qua ký tự không phải chữ), một số node trên nền ảnh/trạng thái hover, **ảnh xem trước trong thẻ Kho** và **canvas preview của Xưởng thiết kế** (axe không phân tích pixel ảnh/canvas; màu chữ trên canvas do ứng dụng chọn theo bảng màu có kiểm tương phản).
  - `link-in-text-block` — **14 node**: liên kết trong đoạn văn chỉ phân biệt bằng màu (axe để “cần xem tay”, không kết luận vi phạm); đã kiểm bằng mắt trên ảnh chụp.
  - `video-caption` — **1 node**: video motion không có caption; video không có âm thanh, đã có mô tả văn bản trong dialog cho trình đọc màn hình. Là hạn chế được ghi nhận, không phải lỗi che giấu.

## 4. SEO

| Hạng mục | Trạng thái |
|---|---|
| Title + meta description duy nhất | Có cho **6 trang nội dung** (+ 404 có title riêng, `noindex`); kiểm tra A1 |
| `lang="vi"`, đúng 1 `h1`/trang, cấp heading không nhảy bậc | Đạt (A1, A6) cho 6 trang + 404 |
| Open Graph + Twitter card + ảnh OG 1200×630 + alt | Có; bản deploy dùng URL tuyệt đối cho `og:image` (`https://kimquan2005-a11y.github.io/assets/img/og-cover.jpg`, production HTTP 200) |
| JSON-LD | 6 khối trên 6 trang nội dung (index: WebSite + FAQPage; mau: CollectionPage; quy-trinh: WebPage + BreadcrumbList; brief: WebApplication + FAQPage; kho: CollectionPage + WebSite; studio: WebApplication + FAQPage) parse hợp lệ (A7) |
| Canonical + `sitemap.xml` | Sinh khi có `SITE_URL` (G1, G3): bản deploy có 6 `<loc>` (`/`, `/studio.html`, `/kho.html`, `/mau.html`, `/quy-trinh.html`, `/brief.html`; không gồm 404), 6 canonical + 6 `og:url` đúng URL tuyệt đối; `sitemap.xml` 947 byte kiểm HTTP 200 trên production; bản build local không đặt `SITE_URL` không sinh (không bịa domain) |
| `robots.txt` | Bản deploy: `User-agent: *`, `Allow: /`, `Sitemap: https://kimquan2005-a11y.github.io/sitemap.xml` (đã kiểm HTTP 200 trên production); bản local không có dòng Sitemap |
| 404 | HTTP 404 thật trên production, `meta robots noindex`, 3 lối thoát (A13, E2E #13) |
| Liên kết nội bộ | **26 URL** kể cả fragment đều tồn tại (A8); không anchor chết (A9); trên production 6 trang + `/kho/…` + asset chính + điều hướng đều 200, 0 request lỗi (trừ 404 cố ý) |
| Lighthouse SEO | 100 cả **24/24 lượt** đo (12 local + 12 production) |

**Việc còn lại (không bắt buộc):** submit sitemap `https://kimquan2005-a11y.github.io/sitemap.xml` lên Google Search Console/Bing nếu muốn (chưa làm — cần tài khoản/chủ động của người dùng).

## 5. Bảo mật & dependency

- `npm audit --json` lúc `2026-12-21T10:15:13.069Z` (npm 11.21.3): **0 lỗ hổng** (info/low/moderate/high/critical = 0) trên **152 dependency**, toàn bộ là `devDependencies`; website build ra tệp tĩnh không phụ thuộc runtime. Bằng chứng: `docs/evidence/npm-audit-summary.json`.
- Đã xử lý 2 cảnh báo `high` (dev-only, `pptxgenjs → image-size@1.2.1`) bằng `overrides` ghim `image-size` lên `^2.4.0`; sau đó audit về 0. Bộ công cụ PPTX mới dùng Node built-in (`node:zlib`) nên **không thêm dependency**.
- **Kho & token GitHub (chi tiết trong `docs/security-review.md`):** không có token/secret nào trong repo, source, tài liệu hay bản build (K6 quét 29 tệp). Token fine-grained PAT do người dùng tự nhập chỉ nằm trong `localStorage` (`ags.kho.token.v1`) trên trình duyệt của chính họ, chỉ gửi trong header `Authorization` tới `https://api.github.com`, không vào URL/body/log/thông báo lỗi; có nút “Ngắt kết nối”. Mọi tệp trong kho là **công khai** — UI cảnh báo ở panel, hộp thoại và ghi chú.
- Không dùng `innerHTML`/`eval` với dữ liệu người dùng ở Brief Builder, Xưởng thiết kế và Kho (`views.js`/`kho.js` dựng DOM bằng `createElement`/`textContent`); đã kiểm thử XSS (F13, F14) và quét K6.
- **Bộ công cụ PPTX:** không gọi mạng/Canva API, không cần token; không nằm trong `dist/`; từ chối ZIP hỏng/trùng tên/path traversal/DOCTYPE và không ghi đè tệp đích khi `--out` trùng `--target`.

## 6. Cơ hội tối ưu tiếp theo (chưa làm)

| Ưu tiên | Việc | Lợi ích dự kiến | Điều kiện / rủi ro |
|---:|---|---|---|
| 1 | Soi trace Lighthouse mobile cho các trang còn dưới 90: `brief.html` local **88** (TBT 464 ms), `index` production **86** (TBT 549 ms), `quy-trinh` production **87** (TBT 520 ms) | Nếu giảm TBT, cả 6 trang mobile có thể đồng loạt ≥ 90 và trung bình tăng thêm | Cần trace trên bản production, xác định long task (nghi ngờ font/script brief + layout lần đầu); sửa phải test lại F1–F18 và đo lại nhiều lượt |
| 2 | Tối ưu TBT mobile chung (local TB 97 / production TB 91) theo trace production: trì hoãn dựng thumbnail ngoài viewport, giảm control hiển thị ban đầu, hoặc dựng sẵn ảnh thu nhỏ cho dự án mẫu | Ổn định điểm mobile, giảm phụ thuộc dao động CPU | Rủi ro cao nếu làm mù; không đánh đổi chức năng; đo lại nhiều lần để tránh kết luận từ 1 lần dao động |
| 3 | Cân nhắc `font-display: optional` cho weight phụ hoặc giảm thêm subset font | Giảm tải mạng và nguy cơ reflow trên mobile yếu | Cân nhắc mất chữ hiển thị đúng font ngay lần đầu ở weight phụ; cần test lại thiết kế |
| 4 | Tách CSS theo trang hoặc critical CSS cho `brief.html` / `kho.html` | Giảm CSS không dùng (Lighthouse vẫn báo CSS dư trên các trang ít thành phần) | Tăng độ phức tạp build; `styles.css` ~74 KB chưa phải nút cổ chai chính |
| 5 | Thêm `Cache-Control: immutable` cho asset có hash hoặc đặt CDN cache | Tăng tốc lần truy cập lại | Cần cấu hình hosting/CDN, không thuộc phạm vi local |
| 6 | Nén video MP4 hoặc thêm nguồn WebM/AV1 | Video 5,6 MB chỉ tải khi mở dialog nên ít ảnh hưởng trang chính | Cần ffmpeg (đã có trong môi trường studio) và kiểm tra chất lượng |
| 7 | Bổ sung CSP chi tiết khi deploy (cho phép `connect-src https://api.github.com` nếu giữ tính năng upload) | Giảm rủi ro XSS/injection, đặc biệt khi token nằm trong `localStorage` | GitHub Pages không cho đặt header tùy chỉnh; cần chuyển hosting/CDN hoặc thẻ `<meta http-equiv="Content-Security-Policy">` (cần rà inline JSON-LD/script) |
| 8 | Kiểm thử Firefox/WebKit/Safari thật | Bao phủ trình duyệt rộng hơn | Cần cài browser/thiết bị; hiện mới có Chrome trên Windows |
| 9 | **Kiểm chứng Canva MCP end-to-end:** export thử một deck qua Canva MCP rồi chạy `pptx:postprocess` + `validate:pptx`, sau đó mở trong PowerPoint desktop/LibreOffice để phát animation và kiểm font/bố cục | Xác nhận vòng thực tế của hạn chế animation Canva; hiện mới kiểm trên mẫu/round-trip local | Cần công cụ Canva MCP khả dụng (môi trường hiện tại không có) và máy có PowerPoint/LibreOffice; phần tự động vs kiểm tay ghi trong `docs/pptx-tools.md` |
| 10 | Chạy thử **một lần ghi thật** lên Kho bằng fine-grained PAT của chủ repo | Xác nhận đầu-cuối đường ghi GitHub API thật (hiện mới mock K9–K13 + đối chiếu đọc/CORS thật) | Cần người dùng tự tạo PAT (Contents: Read and write, Only select repositories) và bấm thử; token không được đưa vào repo |

## 7. Kết luận

Chất lượng đo được (số thật, có bằng chứng): **104/104 kiểm tra chức năng/SEO/a11y/studio/kho**, **14/14 Playwright Test E2E**, **40/40 lượt axe 0 vi phạm (1.722 pass, 401 node incomplete cần xem tay)**, **14/14 test công cụ PPTX**, validator mẫu Kho **17 check (16 pass, 1 cảnh báo, 0 lỗi; `ok: true`)**, `npm audit` 0 lỗ hổng trên 152 dependency dev; **Lighthouse local 12/12 lượt** — desktop trung bình **100**, mobile trung bình **97**; **kiểm tra production 59/59 đạt** trên https://kimquan2005-a11y.github.io/ và **Lighthouse production 12/12 lượt** — desktop trung bình **100**, mobile trung bình **91**; **Accessibility / Best Practices / SEO đạt 100 cả 24/24 lượt** (local + production).

Điểm chưa đạt ngưỡng (trung thực): **3 trang mobile cá nhân còn dưới 90** — `brief.html` local **88** (TBT 464 ms), `index` production **86** (TBT 549 ms), `quy-trinh` production **87** (TBT 520 ms); trung bình mobile đã đạt (local 97, production 91). `studio.html` mobile hiện **98 local / 90 production**, chạy lại 3 lượt production đều **90**, CLS **0**; số **73** (và số **85** lưu từ 2026-12-20) là số cũ, không phải kết quả hiện tại. Nguyên nhân còn lại chủ yếu là TBT trên CPU throttle 4× (style/layout lần đầu + nạp module/font/canvas) cộng dao động giữa các lần đo. Đã ghi nhận trung thực, không chỉnh sửa số liệu hay che giấu; hướng tối ưu ở mục 6.

Ngoài ra, bộ công cụ PPTX mới xác minh **cấu trúc ZIP/OPC/XML/animation OOXML** và chạy test round-trip; **chưa có vòng Canva MCP trực tiếp** trong môi trường này và **chưa phát thử trong Microsoft PowerPoint/LibreOffice** (máy không cài) — cần kiểm tay theo `docs/pptx-tools.md`. Luồng **ghi** lên Kho qua GitHub API mới kiểm thử bằng mock (K9–K13), đường đọc + CORS đã đối chiếu GitHub API thật, **chưa chạy ghi thật bằng PAT** — cần người dùng tự tạo token và bấm thử (mục 6, ưu tiên 10).
