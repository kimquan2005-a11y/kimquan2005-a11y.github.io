# Báo cáo tối ưu & chất lượng — Website AI Graphic Studio

- **Ngày đo:** 2026-12-20 (giờ lưu bằng chứng là UTC; máy chạy UTC+7) — đo lại toàn bộ sau khi thêm **Kho sản phẩm** (`kho.html`) và luồng **đưa tệp từ Xưởng thiết kế lên kho**.
- **Môi trường:** Windows 11, Node.js v26.15.1, npm 11.21.3, Chrome 159.0.8154.108 (`C:\Program Files\Google\Chrome\Application\chrome.exe`), Lighthouse 13.9.1.
- **Cách đo local:** `node scripts/lighthouse.mjs` — server tĩnh localhost `http://127.0.0.1:4320` phục vụ `dist/` (không nén gzip/brotli, không CDN, không cache, header `Cache-Control: no-store`), Chrome headless. Lighthouse dùng cấu hình mặc định (mobile: Moto G Power, CPU 4×, mạng chậm mô phỏng; desktop: preset desktop).
- **Cách đo production:** Lighthouse 13.9.1 + Chrome headless gọi trực tiếp `https://kimquan2005-a11y.github.io/…` (GitHub Pages: gzip, CDN, HTTPS, `Cache-Control: max-age=600`), cùng preset mobile/desktop mặc định.
- **Bằng chứng Lighthouse local:** `docs/evidence/lighthouse-summary.json` (`executedAt 2026-12-20T13:08:40.194Z`, 244.380 ms, 12/12 lượt) và 12 báo cáo trong `docs/evidence/lighthouse/*.json`.
- **Bằng chứng Lighthouse production:** `docs/evidence/lighthouse-production-summary.json` (`executedAt 2026-12-20T13:36:18.927Z`, 259.966 ms, 12/12 lượt) và 12 báo cáo trong `docs/evidence/lighthouse-production/*.json`; kiểm tra chức năng production: `docs/evidence/production-check.json` (`2026-12-20T13:42:50.910Z`, **59/59 đạt**, 0 lỗi).
- **Bằng chứng khác:** `docs/evidence/a11y-results.json`, `docs/evidence/test-results.json`, `docs/evidence/e2e-results.json`, `docs/evidence/npm-audit-summary.json`, `docs/evidence/image-optimization.json`.

## 1. Kết quả Lighthouse (12/12 lượt đo thành công — 6 trang × mobile/desktop)

### 1.1. Lighthouse local

| Preset | Trang | Performance | Accessibility | Best Practices | SEO | LCP (ms) | TBT (ms) | CLS | TTFB (ms) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | `index.html` | 86 | 100 | 100 | 100 | 1795 | 515 | 0 | 5 |
| Mobile | `mau.html` | 88 | 100 | 100 | 100 | 1852 | 405 | 0 | 4 |
| Mobile | `quy-trinh.html` | 84 | 100 | 100 | 100 | 1965 | 532 | 0 | 3 |
| Mobile | `brief.html` | **74** | 100 | 100 | 100 | 1210 | **1476** | 0 | 5 |
| Mobile | `kho.html` | 89 | 100 | 100 | 100 | 1532 | 430 | 0 | 4 |
| Mobile | `studio.html` | 92 | 100 | 100 | 100 | 1513 | 320 | 0 | 3 |
| Desktop | `index.html` | 100 | 100 | 100 | 100 | 508 | 3 | 0,014 | 3 |
| Desktop | `mau.html` | 100 | 100 | 100 | 100 | 491 | 8 | 0,014 | 6 |
| Desktop | `quy-trinh.html` | 100 | 100 | 100 | 100 | 530 | 13 | 0,014 | 3 |
| Desktop | `brief.html` | 99 | 100 | 100 | 100 | 672 | 39 | 0,019 | 4 |
| Desktop | `kho.html` | 100 | 100 | 100 | 100 | 454 | 0 | 0,013 | 3 |
| Desktop | `studio.html` | **90** | 100 | 100 | 100 | 400 | 264 | 0,024 | 3 |

**Trung bình local:**

| Preset | Performance | Accessibility | Best Practices | SEO |
|---|---:|---:|---:|---:|
| Mobile | **86** | 100 | 100 | 100 |
| Desktop | **98** | 100 | 100 | 100 |

### 1.2. Lighthouse production (`https://kimquan2005-a11y.github.io`)

| Preset | Trang | Performance | Accessibility | Best Practices | SEO | LCP (ms) | TBT (ms) | CLS | TTFB (ms) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | `index` | 85 | 100 | 100 | 100 | 1964 | 473 | 0 | 62 |
| Mobile | `mau` | 90 | 100 | 100 | 100 | 1950 | 335 | 0 | 414 |
| Mobile | `quy-trinh` | 85 | 100 | 100 | 100 | 2376 | 383 | 0 | 488 |
| Mobile | `brief` | 90 | 100 | 100 | 100 | 1778 | 362 | 0 | 405 |
| Mobile | `kho` | **93** | 100 | 100 | 100 | 1721 | 273 | 0 | 61 |
| Mobile | `studio` | 85 | 100 | 100 | 100 | 1813 | 510 | 0 | 342 |
| Desktop | `index` | 99 | 100 | 100 | 100 | 599 | 23 | 0,008 | 337 |
| Desktop | `mau` | 97 | 100 | 100 | 100 | 792 | 1 | 0,013 | 525 |
| Desktop | `quy-trinh` | 99 | 100 | 100 | 100 | 585 | 16 | 0,014 | 407 |
| Desktop | `brief` | 99 | 100 | 100 | 100 | 512 | 81 | 0,02 | 346 |
| Desktop | `kho` | 99 | 100 | 100 | 100 | 505 | 0 | 0,009 | 514 |
| Desktop | `studio` | **87** | 100 | 100 | 100 | 483 | 291 | 0,009 | 331 |

**Trung bình production:**

| Preset | Performance | Accessibility | Best Practices | SEO |
|---|---:|---:|---:|---:|
| Mobile | **88** | 100 | 100 | 100 |
| Desktop | **97** | 100 | 100 | 100 |

**Đối chiếu mục tiêu trong BRIEF (R9):** mục tiêu mobile Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95; desktop tương tự.

- **Accessibility / Best Practices / SEO:** **100 cả 24/24 lượt** (12 local + 12 production).
- **Desktop Performance:** local trung bình **98** (4/6 trang 100, `brief` 99, `studio` 90); production trung bình **97** (`index`/`quy-trinh`/`brief`/`kho` 99, `mau` 97, `studio` 87).
- **Mobile Performance:** local trung bình **86** (4/6 trang 84–92; riêng `brief.html` **74** do TBT 1476 ms); production trung bình **88** (`kho` 93, `mau`/`brief` 90, `index`/`quy-trinh`/`studio` 85). **Mobile trung bình vẫn dưới ngưỡng 90 ở cả local lẫn production** — ghi nhận trung thực, không che giấu.

> **Độ dao động giữa các lần đo (trung thực):** Lighthouse mobile trên máy này dao động mạnh theo tải CPU (nền là Chrome headless + các tiến trình khác). Cùng mã nguồn `studio.html` mobile từng đo 73–78 ở các lần trước (khi đó là điểm thấp nhất) và đo **92** local / **85** production ở lần chạy này; ngược lại `brief.html` mobile từng 94–98 nay đo **74** local (TBT 1476 ms). Vì vậy báo cáo ghi đúng số của lần chạy cuối cùng trong bằng chứng, không chọn lọc lần đẹp nhất và không tuyên bố “đã sửa xong” hiệu năng mobile.

### 1.3. Lịch sử sửa CLS của `studio.html` (đã làm ở đợt trước, vẫn giữ)

- Trước đây `studio.html` desktop từng đạt Perf 85 với CLS 0,267 do **footer bị đẩy xuống** khi khối `.studio-shell` ngắn hơn chiều cao viewport ở trạng thái bàn làm việc (shift 0,2519), cộng thêm dịch chuyển nhỏ do font swap muộn.
- **Sửa trong `src/assets/css/studio.css`:** thêm `.studio-shell { min-height: 100vh; padding-block: clamp(1.6rem, 3.2vw, 2.75rem) clamp(3.5rem, 6vw, 6rem); }` và override khi in `.studio-shell { min-height: 0; padding: 0; }`. Đã kiểm tra thị giác tại 1440×950 và 1440×1600: bàn làm việc lấp đầy chiều cao, footer nằm sát sau lưới thẻ, không còn khoảng trống bất thường hay nhảy khi tải.
- Kết quả các lần đo sau đó: `studio.html` desktop 90–100 (lần này: local **90**, CLS 0,024; production **87**, CLS 0,009) — CLS đã về mức nhỏ (0,008–0,024), phần còn lại chủ yếu do font `be-vietnam-pro-latin-ext-...woff2` swap muộn và dao động TBT, không còn layout shift lớn của footer.

### 1.4. Phân tích TBT mobile (nguyên nhân chung, không phải lỗi logic)

- **Khi máy đã ấm (4× CPU throttle, đo lại cùng trang studio):** tổng thời gian JS + dựng hình + vẽ chỉ **~40,5 ms** — DOM 8,4 ms, dựng scene/thumbnail 14,9 ms, paint 16,8 ms. Logic ứng dụng không phải nút cổ chai.
- **Khi tải lạnh (boot trace studio trước đây):** import module ~1.663 ms, chờ font ~1.057 ms, dựng scene ~899 ms, layout ~302 ms, paint ~119 ms; long task đầu tiên chiếm ~936–1.763 ms. Tổng main-thread: Style & Layout ~1.218 ms, Other ~1.053 ms, Script ~675 ms.
- **Nguyên nhân:** chi phí **style/layout lần đầu** của giao diện nhiều control (form thuộc tính, danh sách slide, lưới thẻ, trang Kho có 7 thẻ + ảnh) + **nạp module ES + font + canvas lần đầu** trên CPU bị throttle 4×; với production cộng thêm TTFB mạng thật (61–488 ms mobile, 331–525 ms desktop) và dao động CPU giữa các lần đo. Trên localhost không nén, TBT càng dễ bị khuếch đại (ví dụ `brief.html` 1476 ms local so với 362 ms production).
- **Vì sao không tối ưu sâu thêm trong đợt này:** các thay đổi sâu (tách nhỏ/trì hoãn module, vẽ thumbnail sau, bỏ font chờ ban đầu, tách critical CSS) có rủi ro cao cho lợi ích không ổn định trên localhost và có thể ảnh hưởng chức năng đã kiểm thử; ưu tiên đợt này là hoàn thiện Kho sản phẩm + luồng đưa tệp lên kho. Hướng cụ thể ở mục 6; `brief.html` (74 local) là ứng viên đầu tiên cần soi trace nếu muốn cải thiện điểm mobile.

### 1.5. Các trang còn lại & ghi chú

- **Trang mới `kho.html`:** local mobile 89 (TBT 430 ms, TTFB 4 ms), desktop 100 (TBT 0 ms, CLS 0,013); production mobile **93** (LCP 1721 ms, TBT 273 ms, TTFB 61 ms), desktop 99 (TBT 0 ms, CLS 0,009) — trang tĩnh đọc `kho/manifest.json` (3.756 byte) + 7 ảnh xem trước (dùng chung 3 tệp JPEG, lazy) + tệp chỉ tải khi bấm.
- **So sánh local ↔ production:** production có TTFB cao hơn do mạng thật nhưng được gzip + CDN; các trang tĩnh mobile dao động 84–90 (local) và 85–93 (production). `studio` desktop production 87 (TBT 291 ms) thấp hơn local 90 (TBT 264 ms) chủ yếu do TBT/dao động CPU, không phải lỗi chức năng (E2E, kiểm tra production 59/59 đều đạt).
- **Không có long task nào đáng kể trên desktop các trang tĩnh:** TBT 0–81 ms; LCP desktop 400–792 ms production.

## 2. Việc đã tối ưu trong sản phẩm

| Hạng mục | Đã làm | Bằng chứng / ghi chú |
|---|---|---|
| Ảnh | 23 biến thể WebP responsive (nhiều kích thước, có `srcset`/`sizes`), tổng 2.386.548 byte (~2,28 MiB), sinh từ đầu ra thật của dự án mẫu bằng `sharp` | `docs/evidence/image-optimization.json`, `scripts/optimize-images.mjs` |
| Ảnh xem trước Kho | 3 ảnh JPEG 560 px (tổng 267.297 byte) cho 7 mục (dùng chung theo dự án), `loading="lazy"` + `decoding="async"` + `width`/`height`; tệp gốc chỉ tải khi bấm “Tải” | `src/kho/thumbs/`, `src/kho/manifest.json`, K3, K5 |
| Thuộc tính ảnh | Mọi `<img>` có `width`, `height`, `alt`; ảnh dưới màn hình đầu dùng `loading="lazy"` + `decoding="async"`; ảnh hero/above-the-fold ưu tiên tải | Kiểm tra A5, C2 |
| Ảnh OG | `og-cover.jpg` 1200×630 render bằng Playwright + Chrome từ `scripts/og-template.html` (dùng SVG/HTML tiếng Việt có dấu thay vì text trong SVG bị vỡ dấu qua sharp) | `scripts/make-og.mjs`, `src/assets/img/og-cover.jpg`; production HTTP 200 |
| Video | Không đặt thẻ `<video>` trong HTML; chỉ tạo khi mở dialog mẫu “Video 1080p”; đóng dialog thì gỡ video; poster + `preload="metadata"`; server local hỗ trợ Range 206 | E12, production `video-range` 206 đúng 1024 byte |
| Font | **21 tệp WOFF2** (376.456 byte, giảm so với ~1,2 MB TTF trước đây) + 2 giấy phép OFL; `font-display: swap`; preload 4 tệp chính (Be Vietnam Pro 400 vietnamese/latin + Playfair Display variable vietnamese/latin), subset còn lại tải theo `unicode-range` | `src/assets/fonts/`, `src/assets/css/styles.css`, kiểm tra render tiếng Việt qua ảnh chụp + test |
| CSS | `styles.css` 77.026 byte (design system trang tĩnh), `kho.css` 6.673 byte (riêng trang Kho, chỉ tải ở `kho.html`), `studio.css` 34.312 byte (riêng Xưởng thiết kế, chỉ tải ở `studio.html`); custom properties, không framework, không ảnh nền lớn, không gradient tím/glassmorphism/glow | `dist/assets/css/` |
| JavaScript | JS thuần không thư viện runtime: `main.js` 7.455 B, `gallery.js` 5.519 B, `brief.js` 25.379 B (defer), `kho.js` 12.366 B (chỉ tải ở `kho.html`); `studio/` gồm 8 ES module tổng 166.838 B, chỉ tải ở `studio.html`; không analytics, không third-party request | Kiểm tra mạng A4/E2E |
| Thư viện xuất tệp | PptxGenJS 4.0.1 (450,1 KB) + jsPDF 4.2.1 (410,3 KB) **không nằm trong đường tải ban đầu** — chỉ nạp động khi người dùng bấm xuất tệp | `src/assets/vendor/`, `src/assets/js/studio/exporters.js` |
| Kho sản phẩm | Dữ liệu tĩnh `src/kho/` → `dist/kho/`: `manifest.json` 3.756 byte (7 mục `version: 1`), 7 tệp thật (poster PNG 202.376 + PDF 151.321 B; infographic PNG 255.882 + PDF 195.011 B; slides PNG 200.711 + PDF 592.566 + PPTX 117.462 B; **tổng 1.715.329 byte**), 3 ảnh xem trước. Trang chỉ tải manifest + ảnh xem trước; không tải trước tệp gốc | `src/kho/manifest.json`, K1–K5, `production-check.json` (`kho:files-http` tổng 1.715.329 byte) |
| Animation | Tôn trọng `prefers-reduced-motion`: dừng marquee, ẩn nút pause, tắt reveal, dải định dạng wrap gọn (không tạo vùng cuộn ngang) | H1, H2; ảnh `state-index-reduced-motion-1440.png` |
| Layout stability | Kích thước ảnh/video khai báo trước; font preload; `.studio-shell { min-height: 100vh }` chống nhảy footer; CLS đo được 0 (mobile) và 0,008–0,024 (desktop, 12 trang lần đo này) | Lighthouse |
| Build | Build tĩnh không bundle runtime, không source map, không `node_modules` trong `dist/`; tự kiểm tra liên kết nội bộ; sạch **89 tệp / 11.793.270 byte** khi không có `SITE_URL`; bản deploy có `SITE_URL`: **90 tệp / 11.795.641 byte** (gồm `sitemap.xml` 6 URL 947 byte) | G1–G3 |
| Server preview | Hỗ trợ Range request cho video, extensionless → `.html`, 404 thật, header bảo mật cơ bản (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`) | `scripts/serve.mjs` |
| Không-JS mobile | Fallback CSS `html:not(.js)` trong `@media (max-width: 1080px)` giữ menu mobile dạng danh sách tĩnh khi JavaScript tắt (không cần JS) | H3 |
| Kho & upload | Manifest JSON tách khỏi HTML (3.756 byte, đọc bằng `fetch` cùng origin); trang Kho chỉ thêm `kho.js` 12.366 B + `kho.css` 6.673 B; ảnh xem trước lazy; token/upload chỉ chạy khi người dùng chủ động và chỉ gọi `https://api.github.com` | K1–K13, `docs/security-review.md` |

## 3. Accessibility (axe-core 4.14.1)

- **40 lượt quét, 0 vi phạm** trên bộ tag `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`; **1.722 lượt pass**; 0 lỗi chạy; 252,6 giây (`docs/evidence/a11y-results.json`, `executedAt 2026-12-20T12:53:12.322Z`).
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

- `npm audit --json` lúc `2026-12-20T10:47:52.364Z` (npm 11.21.3): **0 lỗ hổng** (info/low/moderate/high/critical = 0) trên **152 dependency**, toàn bộ là `devDependencies`; website build ra tệp tĩnh không phụ thuộc runtime. Bằng chứng: `docs/evidence/npm-audit-summary.json`.
- Đã xử lý 2 cảnh báo `high` (dev-only, `pptxgenjs → image-size@1.2.1`) bằng `overrides` ghim `image-size` lên `^2.4.0`; sau đó audit về 0.
- **Kho & token GitHub (chi tiết trong `docs/security-review.md`):** không có token/secret nào trong repo, source, tài liệu hay bản build (K6 quét 29 tệp). Token fine-grained PAT do người dùng tự nhập chỉ nằm trong `localStorage` (`ags.kho.token.v1`) trên trình duyệt của chính họ, chỉ gửi trong header `Authorization` tới `https://api.github.com`, không vào URL/body/log/thông báo lỗi; có nút “Ngắt kết nối”. Mọi tệp trong kho là **công khai** — UI cảnh báo ở panel, hộp thoại và ghi chú.
- Không dùng `innerHTML`/`eval` với dữ liệu người dùng ở Brief Builder, Xưởng thiết kế và Kho (`views.js`/`kho.js` dựng DOM bằng `createElement`/`textContent`); đã kiểm thử XSS (F13, F14) và quét K6.

## 6. Cơ hội tối ưu tiếp theo (chưa làm)

| Ưu tiên | Việc | Lợi ích dự kiến | Điều kiện / rủi ro |
|---:|---|---|---|
| 1 | Soi trace Lighthouse mobile cho `brief.html` (local 74, TBT 1476 ms) — ứng viên thấp nhất hiện tại | Nếu giảm được TBT, điểm mobile trung bình có thể lên gần/vượt 90 | Cần chạy trace trên bản build production, xác định long task (nghi ngờ font/script brief + layout lần đầu); sửa phải test lại F1–F18 |
| 2 | Tối ưu TBT mobile chung (local TB 86 / production TB 88) theo trace production: trì hoãn dựng thumbnail ngoài viewport, giảm control hiển thị ban đầu, hoặc dựng sẵn ảnh thu nhỏ cho dự án mẫu | Cải thiện điểm mobile nếu vẫn dưới ngưỡng | Rủi ro cao nếu làm mù; không đánh đổi chức năng; đo lại nhiều lần để tránh kết luận từ 1 lần dao động |
| 3 | Giảm số font tải trên `brief.html` hoặc `font-display: optional` cho weight phụ | Giảm tải mạng và nguy cơ reflow trên mobile yếu | Cân nhắc mất chữ hiển thị đúng font ngay lần đầu ở weight phụ; cần test lại thiết kế |
| 4 | Tách CSS theo trang hoặc critical CSS cho `brief.html` / `studio.html` / `kho.html` | Giảm CSS không dùng (Lighthouse vẫn báo CSS dư trên các trang ít thành phần) | Tăng độ phức tạp build; `studio.css` đã tách riêng; `styles.css` ~77 KB chưa phải nút cổ chai chính |
| 5 | Thêm `Cache-Control: immutable` cho asset có hash hoặc đặt CDN cache | Tăng tốc lần truy cập lại | Cần cấu hình hosting/CDN, không thuộc phạm vi local |
| 6 | Nén video MP4 hoặc thêm nguồn WebM/AV1 | Video 5,6 MB chỉ tải khi mở dialog nên ít ảnh hưởng trang chính | Cần ffmpeg (đã có trong môi trường studio) và kiểm tra chất lượng |
| 7 | Bổ sung CSP chi tiết khi deploy (cho phép `connect-src https://api.github.com` nếu giữ tính năng upload) | Giảm rủi ro XSS/injection, đặc biệt khi token nằm trong `localStorage` | GitHub Pages không cho đặt header tùy chỉnh; cần chuyển hosting/CDN hoặc thẻ `<meta http-equiv="Content-Security-Policy">` (cần rà inline JSON-LD/script) |
| 8 | Kiểm thử Firefox/WebKit/Safari thật | Bao phủ trình duyệt rộng hơn | Cần cài browser/thiết bị; hiện mới có Chrome trên Windows |
| 9 | Chạy thử **một lần ghi thật** lên Kho bằng fine-grained PAT của chủ repo | Xác nhận đầu-cuối đường ghi GitHub API thật (hiện mới mock K9–K13 + đối chiếu đọc/CORS thật) | Cần người dùng tự tạo PAT (Contents: Read and write, Only select repositories) và bấm thử; token không được đưa vào repo |

## 7. Kết luận

Chất lượng đo được (số thật, có bằng chứng): **104/104 kiểm tra chức năng/SEO/a11y/studio/kho**, **14/14 Playwright Test E2E**, **40/40 lượt axe 0 vi phạm (1.722 pass)**, `npm audit` 0 lỗ hổng trên 152 dependency dev; **Lighthouse local 12/12 lượt** — desktop trung bình **98**, mobile trung bình **86**; **kiểm tra production 59/59 đạt** trên https://kimquan2005-a11y.github.io/ và **Lighthouse production 12/12 lượt** — desktop trung bình **97**, mobile trung bình **88**; **Accessibility / Best Practices / SEO đạt 100 cả 24/24 lượt** (local + production).

Điểm chưa đạt ngưỡng: **Performance mobile trung bình dưới 90** (local 86, production 88) — thấp nhất là `brief.html` local 74 (TBT 1476 ms) và `index`/`quy-trinh`/`studio` production 85; desktop production `studio` 87 (TBT 291 ms). Nguyên nhân chính là TBT trên CPU throttle 4× (style/layout lần đầu + nạp module/font/canvas) cộng dao động giữa các lần đo; logic ứng dụng khi máy ấm chỉ ~40 ms. Đã ghi nhận trung thực, không chỉnh sửa số liệu hay che giấu; hướng tối ưu ở mục 6. Ngoài ra, luồng **ghi** lên Kho qua GitHub API mới kiểm thử bằng mock (K9–K13), đường đọc + CORS đã đối chiếu GitHub API thật, **chưa chạy ghi thật bằng PAT** — cần người dùng tự tạo token và bấm thử (mục 6, ưu tiên 9).
