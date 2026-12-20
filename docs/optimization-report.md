# Báo cáo tối ưu & chất lượng — Website AI Graphic Studio

- **Ngày đo:** 2026-12-19 (UTC).
- **Môi trường:** Windows 11, Node.js v26.15.1, Chrome 159.0.8154.108 (`C:\Program Files\Google\Chrome\Application\chrome.exe`), Lighthouse 13.9.1.
- **Cách đo:** `node scripts/lighthouse.mjs` — server tĩnh localhost `http://127.0.0.1:4320` phục vụ `dist/` (không nén gzip/brotli, không CDN, không cache, header `Cache-Control: no-store`), Chrome headless. Lighthouse dùng cấu hình mặc định (mobile: Moto G Power, CPU 4×, mạng chậm mô phỏng; desktop: preset desktop).
- **Bằng chứng Lighthouse:** `docs/evidence/lighthouse-summary.json` (lần đo cuối `executedAt 2026-12-19T11:40:52.144Z`, 117,4 giây, 10/10 lượt thành công) và 10 báo cáo đầy đủ trong `docs/evidence/lighthouse/*.json`.
- **Bằng chứng khác:** `docs/evidence/a11y-results.json`, `docs/evidence/test-results.json`, `docs/evidence/e2e-results.json`, `docs/evidence/npm-audit-summary.json`, `docs/evidence/image-optimization.json`.
- **Lưu ý:** đây là số liệu local, chỉ để đối chiếu tương đối; **chưa đo trên hosting/CDN thật vì chưa deploy** (chủ trương deploy miễn phí đã được duyệt, đang chờ xác thực GitHub/hosting).

## 1. Kết quả Lighthouse (10/10 lượt đo thành công — 5 trang × mobile/desktop)

| Preset | Trang | Performance | Accessibility | Best Practices | SEO | LCP (ms) | TBT (ms) | CLS | TTFB (ms) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | `index.html` | 98 | 100 | 100 | 100 | 1642 | 109 | 0 | 2 |
| Mobile | `mau.html` | 100 | 100 | 100 | 100 | 1359 | 80 | 0,017 | 7 |
| Mobile | `quy-trinh.html` | 92 | 100 | 100 | 100 | 1483 | 343 | 0 | 3 |
| Mobile | `brief.html` | 94 | 100 | 100 | 100 | 1205 | 275 | 0,017 | 1 |
| Mobile | `studio.html` | **78** | 100 | 100 | 100 | 1661 | 937 | 0,006 | 4 |
| Desktop | `index.html` | 100 | 100 | 100 | 100 | 314 | 0 | 0,012 | 2 |
| Desktop | `mau.html` | 100 | 100 | 100 | 100 | 325 | 0 | 0,012 | 2 |
| Desktop | `quy-trinh.html` | 100 | 100 | 100 | 100 | 464 | 0 | 0,013 | 4 |
| Desktop | `brief.html` | 100 | 100 | 100 | 100 | 461 | 60 | 0,016 | 1 |
| Desktop | `studio.html` | 100 | 100 | 100 | 100 | 364 | 43 | 0,008 | 2 |

**Trung bình:**

| Preset | Performance | Accessibility | Best Practices | SEO |
|---|---:|---:|---:|---:|
| Mobile | **92** | 100 | 100 | 100 |
| Desktop | **100** | 100 | 100 | 100 |

**Đối chiếu mục tiêu trong BRIEF (R9):** mục tiêu mobile Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95; desktop tương tự. Kết quả lần đo cuối:

- **Accessibility / Best Practices / SEO:** 100 cả 10/10 lượt.
- **Desktop Performance:** 100 cả 5/5 trang.
- **Mobile Performance:** trung bình 92; 4/5 trang đạt 92–100; riêng **`studio.html` đạt 78** (< 90) do TBT 937 ms — phân tích ở mục 1.2.

> **Độ dao động giữa các lần đo local:** Lighthouse trên localhost không nén/không CDN dao động rõ rệt theo tải CPU của máy. So với lần chạy trước trên cùng mã nguồn (trước khi sửa CLS của studio): `studio.html` mobile 83 → 78, `index.html` mobile 100 → 98, `brief.html` mobile 91 → 94; `studio.html` desktop 85 (CLS 0,267) → **100** (CLS 0,008) sau khi sửa. Báo cáo ghi đúng số của lần chạy cuối, không chọn lọc lần đẹp nhất.

### 1.1. Sửa CLS của `studio.html` desktop (85 → 100)

- Lần đo trước, `studio.html` desktop chỉ đạt Perf 85 với CLS 0,267. Truy vết layout shift cho thấy nguyên nhân chính là **footer bị đẩy xuống** khi khối `.studio-shell` ngắn hơn chiều cao viewport ở trạng thái bàn làm việc (shift 0,2519), cộng thêm dịch chuyển nhỏ do font swap muộn.
- **Sửa trong `src/assets/css/studio.css`:** thêm `.studio-shell { min-height: 100vh; padding-block: clamp(1.6rem, 3.2vw, 2.75rem) clamp(3.5rem, 6vw, 6rem); }` và override khi in `.studio-shell { min-height: 0; padding: 0; }`. Đã kiểm tra thị giác tại 1440×950 và 1440×1600: bàn làm việc lấp đầy chiều cao, footer nằm sát sau lưới thẻ, không còn khoảng trống bất thường hay nhảy khi tải.
- Sau sửa: `studio.html` desktop **Perf 100**, LCP 364 ms, TBT 43 ms, **CLS 0,008**. Phần CLS còn lại (0,0075) là dịch chuyển nhỏ của `section.studio-shell` do font `be-vietnam-pro-latin-ext-...woff2` swap muộn — chấp nhận được, không sửa thêm để tránh rủi ro giao diện.

### 1.2. Phân tích `studio.html` mobile (Perf 78, TBT 937 ms)

Đây là điểm chưa đạt ngưỡng duy nhất trong lần đo cuối; đã điều tra bằng trace + đo trực tiếp (các script chẩn đoán đặt ở thư mục tạm, không đưa vào sản phẩm) và **quyết định dừng sửa mã ứng dụng, ghi nhận trung thực**:

- **Khi máy đã ấm (4× CPU throttle, đo lại cùng trang):** tổng thời gian JS + dựng hình + vẽ chỉ **40,5 ms** — DOM 8,4 ms, dựng scene/thumbnail 14,9 ms, paint 16,8 ms. Logic của ứng dụng không phải nút cổ chai.
- **Khi tải lạnh (boot trace):** import module ~1.663 ms, chờ font ~1.057 ms, dựng scene ~899 ms, layout ~302 ms, paint ~119 ms; task layout đầu tiên chiếm ~936–1.763 ms (Layout ~694–1.482 ms, Paint ~118–144 ms); boot `RunMicrotasks` ~1.019 ms.
- **Long task Lighthouse ghi nhận:** 418 ms @ ~913 ms, 204 ms @ ~1.413 ms, 82 ms @ ~1.331 ms, 142 ms @ ~756 ms, 128 ms @ ~3.376 ms, và 959 ms “Unattributable” @ ~2.417 ms. Tổng main-thread: Style & Layout ~1.218 ms, Other ~1.053 ms, Script ~675 ms.
- **Nguyên nhân:** chi phí **style/layout lần đầu** của giao diện studio nhiều control (form thuộc tính, danh sách slide, lưới thẻ) + **nạp module ES + font + canvas lần đầu** trên CPU bị throttle 4×; không phải lỗi logic nghiệp vụ. Ứng dụng vẫn hoạt động đúng trên mobile 375/390 px (E2E #12, kiểm tra tràn ngang, vùng chạm ≥ 44 px) và không có lỗi console.
- **Đã cân nhắc và không làm:** tách nhỏ/trì hoãn thêm module, vẽ thumbnail sau, bỏ font chờ ban đầu… được đánh giá là rủi ro cao cho lợi ích thấp trên localhost (điểm mobile studio phụ thuộc mạnh vào thời gian layout lần đầu và dao động giữa các lần đo). Hướng đúng là **đo lại trên hosting thật có nén + HTTP/2 + CDN** và nếu cần thì tối ưu theo dữ liệu production (xem mục 6).

### 1.3. Các trang còn lại

- **`index.html` mobile 98** (TBT 109 ms), **`mau.html` 100** (TBT 80 ms), **`quy-trinh.html` 92** (TBT 343 ms), **`brief.html` 94** (TBT 275 ms): cả 4 trang đều ≥ 90; `brief.html` đã tăng từ 88 (lần trước) lên 94 nhờ chuyển font sang WOFF2 và dao động thuận lợi của máy local. Không có long task nào vượt ngưỡng đáng kể ở 3 trang đầu.
- Desktop cả 5 trang đạt Perf 100, LCP 314–464 ms, TBT 0–60 ms, CLS 0,008–0,016.

## 2. Việc đã tối ưu trong sản phẩm

| Hạng mục | Đã làm | Bằng chứng / ghi chú |
|---|---|---|
| Ảnh | 23 biến thể WebP responsive (nhiều kích thước, có `srcset`/`sizes`), tổng 2.386.548 byte (~2,28 MiB), sinh từ đầu ra thật của dự án mẫu bằng `sharp` | `docs/evidence/image-optimization.json`, `scripts/optimize-images.mjs` |
| Thuộc tính ảnh | Mọi `<img>` có `width`, `height`, `alt`; ảnh dưới màn hình đầu dùng `loading="lazy"` + `decoding="async"`; ảnh hero/above-the-fold ưu tiên tải | Kiểm tra A5, C2 |
| Ảnh OG | `og-cover.jpg` 1200×630 render bằng Playwright + Chrome từ `scripts/og-template.html` (dùng SVG/HTML tiếng Việt có dấu thay vì text trong SVG bị vỡ dấu qua sharp) | `scripts/make-og.mjs`, `src/assets/img/og-cover.jpg` |
| Video | Không đặt thẻ `<video>` trong HTML; chỉ tạo khi mở dialog mẫu “Video 1080p”; đóng dialog thì gỡ video; poster + `preload="metadata"` | E12, `src/mau.html` template `work-tpl-motion-video` |
| Font | Chuyển toàn bộ sang **21 tệp WOFF2** (376.456 byte, giảm so với ~1,2 MB TTF trước đây) + 2 giấy phép OFL; `font-display: swap`; preload 4 tệp chính (Be Vietnam Pro 400 vietnamese/latin + Playfair Display variable vietnamese/latin), subset còn lại tải theo `unicode-range` | `src/assets/fonts/`, `src/assets/css/styles.css`, kiểm tra render tiếng Việt qua ảnh chụp + test |
| CSS | `styles.css` 76.915 byte (design system trang tĩnh) + `studio.css` 29.240 byte (riêng Xưởng thiết kế, chỉ tải ở `studio.html`); custom properties, không framework, không ảnh nền lớn, không gradient tím/glassmorphism/glow | `dist/assets/css/` |
| JavaScript | JS thuần không thư viện runtime: `main.js` 7.455 B, `gallery.js` 5.519 B, `brief.js` 25.379 B (defer); `studio/` gồm 7 ES module tổng 127.817 B, chỉ tải ở `studio.html`; không analytics, không third-party request | Kiểm tra mạng A4/E2E |
| Thư viện xuất tệp | PptxGenJS 4.0.1 (450,1 KB) + jsPDF 4.2.1 (410,3 KB) **không nằm trong đường tải ban đầu** — chỉ nạp động khi người dùng bấm xuất tệp | `src/assets/vendor/`, `src/assets/js/studio/exporters.js` |
| Animation | Tôn trọng `prefers-reduced-motion`: dừng marquee, ẩn nút pause, tắt reveal, dải định dạng wrap gọn (không tạo vùng cuộn ngang) | H1, H2; ảnh `state-index-reduced-motion-1440.png` |
| Layout stability | Kích thước ảnh/video khai báo trước; font preload; `.studio-shell { min-height: 100vh }` chống nhảy footer; CLS đo được 0–0,017 (mobile) và 0,008–0,016 (desktop) | Lighthouse |
| Build | Build tĩnh không bundle runtime, không source map, không node_modules trong `dist/`; tự kiểm tra liên kết nội bộ; 74 tệp, 9.864.816 byte | G1–G3 |
| Server preview | Hỗ trợ Range request cho video, extensionless → `.html`, 404 thật, header bảo mật cơ bản (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`) | `scripts/serve.mjs` |
| Không-JS mobile | Fallback CSS `html:not(.js)` trong `@media (max-width: 1080px)` giữ menu mobile dạng danh sách tĩnh khi JavaScript tắt (không cần JS) | H3 |

## 3. Accessibility (axe-core 4.14.1)

- **38 lượt quét, 0 vi phạm** trên bộ tag `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`; **1.632 pass**; 0 lỗi chạy (chi tiết thời gian và timestamp trong `docs/evidence/a11y-results.json`). Phạm vi: 6 trang × desktop 1440 + mobile 375, 7 tab trang chủ, 4 trạng thái gallery/dialog, 3 trạng thái brief, 12 trạng thái Xưởng thiết kế (8 desktop + 4 mobile 390).
- Đã sửa các nhóm lỗi phát hiện qua axe:
  1. `label-content-name-mismatch` trên `.brand` ở các trang: bỏ `aria-label` khác nội dung nhìn thấy, thêm `<span class="sr-only">— về trang chủ</span>`.
  2. `scrollable-region-focusable` trên `.marquee` khi `prefers-reduced-motion: reduce`: chuyển dải định dạng sang wrap nhiều dòng căn giữa, ẩn track trùng, không còn vùng cuộn ngang.
  3. `label-content-name-mismatch` ×10 trên nút đổi thứ tự slide trong Xưởng thiết kế (chữ “Lên”/“Xuống” nhìn thấy khác `aria-label`): bỏ chữ khỏi DOM, vẽ glyph `↑`/`↓` bằng CSS `::before` trên `.icon-btn[data-action="slide-up"|"slide-down"]`, giữ `aria-label` đầy đủ.
- Đã sửa thêm trước đó: `role="region"` cho vùng preview brief có `aria-label`, mô tả văn bản cho video không âm thanh, bẫy focus chủ động cho dialog (12 lần Tab/Shift+Tab).
- **Còn “cần xem tay” (incomplete, không phải vi phạm) — 346 node trên toàn bộ lượt quét:** `color-contrast` 345 node (chủ yếu ký tự mũi tên `→`/`↓`/`↑` trong `<span aria-hidden="true">`, một số node trên nền ảnh/trạng thái hover, và **canvas preview của Xưởng thiết kế** — axe không phân tích pixel canvas) và `video-caption` 1 node (video không âm thanh, đã có mô tả văn bản thay thế). Chi tiết trong `docs/test-report.md` và `docs/design-review.md`.

## 4. SEO

| Hạng mục | Trạng thái |
|---|---|
| Title + meta description duy nhất | Có cho 6 trang (5 trang nội dung + 404) (kiểm tra A1) |
| `lang="vi"`, đúng 1 `h1`/trang, cấp heading không nhảy bậc | Đạt (A1, A6) |
| Open Graph + Twitter card + ảnh OG 1200×630 + alt | Có; `og:image` tương đối khi chưa có `SITE_URL`, tự đổi thành URL tuyệt đối khi build có `SITE_URL` |
| JSON-LD | 5 khối trên 5 trang nội dung (Organization/WebSite, FAQPage, CreativeWork/CollectionPage...) parse hợp lệ (A7) |
| Canonical + `sitemap.xml` | Chỉ sinh khi có `SITE_URL` (G1, G3): 5 URL nội dung gồm `studio.html`, không gồm 404; bản bàn giao không có domain nên không sinh, không bịa domain |
| `robots.txt` | Cho phép thu thập; thêm dòng `Sitemap:` khi có `SITE_URL` (A14, G1) |
| 404 | HTTP 404 thật, `meta robots noindex`, 3 lối thoát (A13, E2E #13) |
| Liên kết nội bộ | 17 URL kể cả fragment đều tồn tại (A8); không anchor chết (A9) |
| Lighthouse SEO | 100 cả 10/10 lượt đo |

**Việc cần làm khi có domain thật:** build lại với `SITE_URL`, kiểm tra canonical/sitemap/OG URL tuyệt đối, submit sitemap lên Google Search Console/Bing nếu muốn (chưa làm, không có tài khoản).

## 5. Bảo mật & dependency

- `npm audit --json` lúc `2026-12-19T11:28:07.031Z`: **0 lỗ hổng** (info/low/moderate/high/critical = 0) trên **152 dependency**, toàn bộ là `devDependencies`; website build ra tệp tĩnh không phụ thuộc runtime. Bằng chứng: `docs/evidence/npm-audit-summary.json`.
- Đã xử lý 2 cảnh báo `high` (dev-only, `pptxgenjs → image-size@1.2.1`) bằng `overrides` ghim `image-size` lên `^2.4.0`; sau đó audit về 0.
- Không tìm thấy mẫu secret/private key/API key trong `src/`, `scripts/`, `tests/`, `docs/` (quét mẫu `BEGIN PRIVATE KEY`, `api_key`, `secret`, `password` — 0 kết quả).
- Không dùng `innerHTML`/`eval` với dữ liệu người dùng ở cả Brief Builder và Xưởng thiết kế (`views.js` dựng DOM bằng `createElement`/`textContent`); đã kiểm thử XSS (F13, F14). Chi tiết trong `docs/security-review.md`.

## 6. Cơ hội tối ưu tiếp theo (chưa làm)

| Ưu tiên | Việc | Lợi ích dự kiến | Điều kiện / rủi ro |
|---:|---|---|---|
| 1 | Đo lại Lighthouse trên hosting thật có Brotli/gzip + HTTP/2 + cache asset | Điểm phản ánh đúng người dùng thật; WOFF2/HTML/CSS/JS nén qua Brotli giảm thêm đáng kể | Cần hoàn tất deploy và có URL thật |
| 2 | Tối ưu TBT mobile của `studio.html` (hiện 937 ms, Perf 78) theo dữ liệu production | Cải thiện điểm mobile nếu vẫn dưới ngưỡng sau khi có CDN/nén | Rủi ro cao nếu làm mù trên localhost (layout lần đầu + boot module/font trên CPU 4×); hướng khả thi: trì hoãn dựng thumbnail không nằm trong viewport, giảm số control hiển thị ban đầu, hoặc dựng sẵn ảnh thu nhỏ cho dự án mẫu — cần đo lại và test kỹ, không đánh đổi chức năng |
| 3 | Giảm số font tải trên trang `brief.html` hoặc `font-display: optional` cho weight phụ | Giảm tải mạng và nguy cơ reflow trên mobile yếu | Cân nhắc mất chữ hiển thị đúng font ngay lần đầu ở weight phụ; cần test lại thiết kế |
| 4 | Tách CSS theo trang hoặc critical CSS cho `brief.html` / `studio.html` | Giảm CSS không dùng (Lighthouse vẫn báo CSS dư trên các trang ít thành phần) | Tăng độ phức tạp build; `studio.css` đã tách riêng; `styles.css` ~75 KB chưa phải nút cổ chai chính |
| 5 | Thêm `Cache-Control: immutable` cho asset có hash hoặc đặt CDN cache | Tăng tốc lần truy cập lại | Cần cấu hình hosting/CDN, không thuộc phạm vi local |
| 6 | Nén video MP4 hoặc thêm nguồn WebM/AV1 | Video 5,6 MB chỉ tải khi mở dialog nên ít ảnh hưởng trang chính; tối ưu cho người xem video | Cần ffmpeg (đã có trong môi trường studio) và kiểm tra chất lượng |
| 7 | Bổ sung CSP chi tiết khi deploy | Giảm rủi ro XSS/injection | Cần biết chính xác domain, inline script JSON-LD và inline script nhỏ hiện có; cấu hình theo hosting |
| 8 | Kiểm thử Firefox/WebKit/Safari thật | Bao phủ trình duyệt rộng hơn | Cần cài browser/thiết bị; hiện mới có Chrome trên Windows |

## 7. Kết luận

Chất lượng local ở mức tốt: **91/91 kiểm tra chức năng/SEO/a11y/studio**, **14/14 Playwright Test E2E**, **38/38 lượt axe 0 vi phạm (1.632 pass)**, Lighthouse **desktop 100 cả 5 trang**, **mobile trung bình 92** với 4/5 trang đạt 92–100 và Accessibility/Best Practices/SEO 100 toàn bộ; `npm audit` 0 lỗ hổng trên 152 dependency dev. Điểm chưa đạt ngưỡng duy nhất là **`studio.html` mobile Perf 78 (TBT 937 ms)** — đã điều tra nguyên nhân (chi phí layout lần đầu + boot module/font trên CPU throttle 4×, logic ứng dụng chỉ ~40 ms khi máy ấm) và ghi nhận trung thực, không chỉnh sửa số liệu hay che giấu. Chưa có số liệu đo trên môi trường production vì website **chưa deploy** (đang chờ xác thực GitHub/hosting).
