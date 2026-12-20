# Website AI Graphic Studio

Website giới thiệu năng lực của **AI Graphic Studio — Xưởng thiết kế & trình bày** kèm **ứng dụng web thực sự chạy trong trình duyệt**: trưng bày 12 mẫu thật từ dự án mẫu Trà Mây, công bố quy trình và giới hạn kỹ thuật, cung cấp **Brief Builder**, và **Xưởng thiết kế** (`studio.html`) để tạo poster, infographic, bài trình bày (slide) rồi **xuất tệp thật** (PNG, PDF, PPTX) ngay trên máy người dùng.

- **Trạng thái:** hoàn tất, đã kiểm thử thật ở local và **đã deploy công khai trên GitHub Pages** (6 trang, 91 kiểm tra, 38 lượt axe, 14 E2E, 10 lượt Lighthouse local + 10 lượt Lighthouse production, 45 kiểm tra production).
- **Website công khai:** **https://kimquan2005-a11y.github.io/** — Xưởng thiết kế: **https://kimquan2005-a11y.github.io/studio.html**
- **GitHub repo:** **https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io** (công khai) — nhánh `main` chứa source + tài liệu + bằng chứng; nhánh `gh-pages` chứa bản build tĩnh đang được GitHub Pages phục vụ (HTTPS bắt buộc).
- **Địa chỉ local:** `http://127.0.0.1:4173/` (chạy bằng lệnh bên dưới); Xưởng thiết kế: `http://127.0.0.1:4173/studio.html`.
- **Thư mục dự án:** `D:\khởi nghiệp\web-studio\projects\ai-graphic-studio`.

> Dự án mẫu Trà Mây là **thương hiệu hư cấu**; ảnh minh hoạ là **ảnh CC0** (không phải ảnh sản phẩm thật); số liệu QA và mô tả kỹ thuật lấy từ đầu ra thật của `AI-GRAPHIC-STUDIO`. Website không có thông tin liên hệ, khách hàng, giá bán hay testimonial bịa đặt.

---

## 1. Chức năng trong phạm vi

| Trang | Đường dẫn | Nội dung chính |
|---|---|---|
| Trang chủ | `/index.html` | Hero, dải định dạng, 7 tab năng lực (điều khiển bằng chuột + bàn phím), mẫu nổi bật, case study Trà Mây, quy trình, FAQ minh bạch, CTA |
| Hồ sơ mẫu | `/mau.html` | 12 thẻ mẫu thật, 4 bộ lọc danh mục, dialog chi tiết cho từng mẫu, video motion 1080p chỉ tải khi mở, ghi công ảnh CC0 |
| Quy trình & kiểm chứng | `/quy-trinh.html` | 6 chặng quy trình, ma trận đầu ra, số liệu QA thật (31 + 17 kiểm tra), giới hạn đã biết, công nghệ |
| Lập brief | `/brief.html` | Form 5 mục bắt buộc + tùy chọn, validation, xem trước trực tiếp, thanh hoàn chỉnh, lưu nháp `localStorage`, sao chép clipboard, tải `.txt`, xóa 2 bước |
| Xưởng thiết kế | `/studio.html` | Ứng dụng client-side: quản lý dự án, trình biên tập poster / infographic / bài trình bày, xuất PNG / PDF / PPTX thật |
| 404 | `/404.html` | Trang lỗi tĩnh có 3 lối thoát; server trả HTTP 404 cho đường dẫn lạ |
| `robots.txt` | `/robots.txt` | Cho phép thu thập; dòng `Sitemap:` trỏ `https://kimquan2005-a11y.github.io/sitemap.xml` trên bản deploy |

**Không có trong phạm vi:** backend, database, đăng nhập/tài khoản, đồng bộ đám mây, form gửi email, thanh toán, CMS, analytics/cookie, thông tin liên hệ giả.

### Công cụ Brief Builder (`brief.html`)

- Dữ liệu **không được gửi đi đâu**; không gọi mạng, không backend.
- 5 mục bắt buộc: tên dự án (`≤ 80`), ít nhất 1 đầu ra (7 lựa chọn), mục tiêu (`≤ 600`), khách hàng mục tiêu (`≤ 400`), thông điệp chính (`≤ 500`).
- Xem trước dựng bằng DOM API + `textContent` (không `innerHTML` với dữ liệu người dùng).
- Lưu nháp tự động vào `localStorage` khóa `ags.brief.v1` (debounce 400 ms, flush khi `pagehide`/ẩn trang); nút “Xóa toàn bộ” xác nhận 2 bước.
- Sao chép dùng Clipboard API (có fallback), tải tệp `.txt` bằng `Blob`; tên tệp `brief-<slug>-<YYYYMMDD>.txt`.
- Nút “Điền ví dụ mẫu” dùng dữ liệu hư cấu Trà Mây, có ghi chú rõ trong preview và tệp tải ra.

### Ứng dụng Xưởng thiết kế (`studio.html`)

- **Bàn làm việc:** 3 dự án mẫu Trà Mây (poster, infographic, bài trình bày 5 slide — luôn dán nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”), tạo mới, đổi tên, nhân bản, xóa có xác nhận 2 bước, lọc theo loại, tối đa 40 dự án; lưu tự động vào `localStorage` khóa `ags.studio.v1` (debounce 450 ms + flush khi rời trang).
- **Trình biên tập:** poster 1080×1350 px (4:5), infographic 1080×1620 px (2:3), bài trình bày 16:9 (1920×1080) với 5 kiểu slide (Bìa / Nội dung chính / Số liệu / Trích dẫn / Kết thúc) và ghi chú diễn giả; 4 chủ đề (paper / pine / clay / ink); sửa chữ, màu, thứ tự và nội dung trực tiếp, xem trước bằng canvas thật.
- **Kiến trúc dựng hình:** một “scene graph” dùng chung (rect / line / circle / text, đo chữ bằng `canvas.measureText`) → vẽ canvas 2D cho preview/PNG/PDF, đồng thời ánh xạ sang shape và text gốc của PowerPoint cho PPTX.
- **Xuất tệp thật, chạy hoàn toàn trong trình duyệt:**
  - **PNG:** ảnh canvas đúng kích thước gốc (poster 1080×1350, infographic 1080×1620, mỗi slide 1920×1080).
  - **PDF:** 1 trang cho poster/infographic, nhiều trang cho bài trình bày (jsPDF 4.2.1 nạp lazy, ảnh JPEG chất lượng 0.92; tỷ lệ 0.5 px→pt: slide 960×540 pt, poster 540×675 pt, infographic 540×810 pt).
  - **PPTX:** chỉ cho bài trình bày (PptxGenJS 4.0.1 nạp lazy) — mỗi slide gồm shape/text gốc biên tập được, kèm ghi chú diễn giả, không nhúng ảnh slide; font hệ thống thay thế Georgia / Arial / Consolas khi mở PowerPoint.
- **Giới hạn đã biết:** PDF là ảnh raster JPEG (không phải vector, không CMYK); PPTX chưa được mở thật trong Microsoft PowerPoint / LibreOffice / WPS trên máy này (mới kiểm cấu trúc OOXML/zip và nội dung XML); dữ liệu chỉ nằm trong `localStorage` của trình duyệt đang dùng, không đồng bộ giữa thiết bị.

---

## 2. Công nghệ

| Thành phần | Công nghệ / phiên bản | Ghi chú |
|---|---|---|
| Frontend | HTML5, CSS hiện đại (custom properties, grid, `clamp()`), JavaScript thuần (IIFE cho trang tĩnh, ES module cho `studio/`; không framework) | Không phụ thuộc runtime |
| Font | Playfair Display (variable + italic), Be Vietnam Pro (4 weight) — self-host **WOFF2** (subset latin / latin-ext / vietnamese), giấy phép SIL OFL 1.1 | 21 tệp WOFF2 (376.456 byte) + 2 tệp giấy phép OFL trong `src/assets/fonts/` |
| Hình ảnh | WebP responsive (`srcset`/`sizes`), 23 biến thể + `og-cover.jpg` 1200×630 | Tạo từ đầu ra thật bằng `sharp` |
| Video | MP4 H.264 1920×1080, 30 fps, 33,3 giây | Chỉ tạo `<video>` khi mở dialog mẫu motion |
| Thư viện xuất tệp (vendored) | PptxGenJS 4.0.1 (`pptxgen.bundle.js`, 450,1 KB) + jsPDF 4.2.1 (`jspdf.umd.min.js`, 410,3 KB) | Chỉ nạp lazy khi người dùng bấm xuất tệp; không gọi mạng |
| Build | Node.js script thuần (`scripts/build.mjs`) | Copy `src → dist`, kiểm tra link/asset nội bộ, tùy chọn chèn SEO khi có `SITE_URL` |
| Dev server | Node.js `http` thuần (`scripts/serve.mjs`) | Hỗ trợ Range request cho video, extensionless → `.html`, trang 404 |
| Kiểm thử | `@playwright/test` 1.66.1, `@axe-core/playwright` 4.14.1 (axe-core 4.14.1) | 91 kiểm tra + 38 lượt quét axe + 14 E2E Playwright Test |
| Đo hiệu năng | `lighthouse` 13.9.1 | 10 lượt đo (5 trang × mobile/desktop) trên Chrome hệ thống, server local |
| Môi trường đã kiểm chứng | Windows 11, Node.js v26.15.1, npm 11.21.3, Google Chrome 159.0.8154.108 | Chưa kiểm chứng Firefox/Safari/Edge |
| Hosting | GitHub Pages (nhánh `gh-pages`, HTTPS bắt buộc; `Server: GitHub.com`, gzip, CDN) | **Đã deploy** tại https://kimquan2005-a11y.github.io/ |

Toàn bộ dependency đều là `devDependencies`; `dist/` là website tĩnh không cần Node khi chạy thật. Hai thư viện xuất tệp đã được sao chép sẵn vào `src/assets/vendor/` nên `dist/` không phụ thuộc `node_modules/`. `npm overrides` ghim `image-size` lên `^2.4.0` để xử lý cảnh báo bảo mật của dependency gián tiếp (chỉ dùng lúc build/test).

---

## 3. Cài đặt & chạy

### Yêu cầu môi trường

- Node.js (đã kiểm chứng với v26.15.1; các bản Node LTS mới hơn nên chạy được, chưa kiểm chứng riêng).
- npm (đi kèm Node) để cài dependency và chạy script.
- Google Chrome cài tại `C:\Program Files\Google\Chrome\Application\chrome.exe` nếu muốn chạy lại test/Lighthouse (có thể đặt `CHROME_PATH`).

### Cài đặt

```powershell
cd "D:\khởi nghiệp\web-studio\projects\ai-graphic-studio"
npm.cmd install
```

> Trên máy này PowerShell chặn `npm.ps1` do ExecutionPolicy, nên tài liệu dùng `npm.cmd` / `npx.cmd`. Nếu `npm` chạy bình thường trên máy bạn, có thể bỏ `.cmd`.

### Chạy dev (không cần build)

```powershell
npm.cmd run dev
# Mở http://127.0.0.1:4173/ hoặc http://127.0.0.1:4173/studio.html
```

Server đọc trực tiếp `src/`. Dừng bằng `Ctrl+C`.

### Build & xem bản production tĩnh

```powershell
npm.cmd run build
npm.cmd run preview
# Mở http://127.0.0.1:4173/ — phục vụ dist/
```

Khi không đặt `SITE_URL`, build không sinh canonical, `og:url` tuyệt đối hay `sitemap.xml` (không bịa domain). Bản deploy công khai đã được build với `SITE_URL=https://kimquan2005-a11y.github.io`.

### Các lệnh khác

| Lệnh | Việc làm | Thời gian tham khảo |
|---|---|---|
| `npm.cmd run build` | Build `src/` → `dist/`, kiểm tra liên kết/asset nội bộ | ~1–2 giây |
| `npm.cmd run dev` | Server local cho `src/` tại cổng 4173 | — |
| `npm.cmd run preview` | Server local cho `dist/` tại cổng 4173 | — |
| `npm.cmd test` | Tự build rồi chạy bộ kiểm thử chức năng/SEO/a11y/studio 91 mục (`tests/run-tests.mjs --dir dist`) | ~4,3 phút |
| `npm.cmd run test:e2e` | Tự build rồi chạy 14 test Playwright Test (`tests/e2e/studio.spec.mjs`) | ~40–70 giây |
| `npm.cmd run test:a11y` | Tự build rồi quét axe-core 38 lượt (`tests/a11y-check.mjs`) | ~2,3 phút |
| `npm.cmd run lighthouse` | Đo Lighthouse 5 trang × mobile/desktop (`scripts/lighthouse.mjs`) | ~2–4 phút |
| `npm.cmd run optimize:images` | Tạo lại ảnh WebP từ đầu ra thật của `AI-GRAPHIC-STUDIO` | Chỉ chạy khi cần cập nhật ảnh |
| `node scripts/capture-evidence.mjs` | Chụp lại ảnh bằng chứng vào `docs/evidence/screens/` (cần build trước) | ~1–2 phút |

Lưu ý:

- Các bộ test tự spawn server tĩnh ở cổng riêng (4317/4318, 4311, 4320, 4321) và tự đóng sau khi xong.
- Nên chạy các bộ test tuần tự (không song song) để tránh tranh CPU làm sai lệch Lighthouse và ổn định thời gian chờ.
- `optimize:images` đọc nguồn từ `D:\khởi nghiệp\AI-GRAPHIC-STUDIO\projects\...` — không bắt buộc để build/chạy website.

### Biến môi trường (chỉ tên biến, không có giá trị bí mật)

| Biến | Bắt buộc? | Mục đích |
|---|---|---|
| `SITE_URL` | Không | URL gốc thật của website (ví dụ `https://ten-mien-that.example`). Khi có, `scripts/build.mjs` chèn `<link rel="canonical">`, `og:url`, đổi `og:image` thành URL tuyệt đối, sinh `sitemap.xml` (5 trang, không gồm 404) và thêm dòng `Sitemap:` vào `robots.txt`. Giá trị sai định dạng hoặc có query/hash làm build thất bại. **Bản deploy dùng `https://kimquan2005-a11y.github.io`**; build local không đặt biến này. |
| `CHROME_PATH` | Không | Đường dẫn `chrome.exe` cho `scripts/lighthouse.mjs` nếu Chrome không nằm ở vị trí mặc định. |

Ví dụ build với domain thật (đã dùng cho bản deploy):

```powershell
$env:SITE_URL = "https://kimquan2005-a11y.github.io"
npm.cmd run build
Remove-Item Env:SITE_URL   # tùy chọn: bỏ biến sau khi build
```

Không có biến bí mật nào, không cần `.env`.

---

## 4. Cấu trúc thư mục

```text
projects/ai-graphic-studio/
├─ package.json / package-lock.json
├─ playwright.config.mjs          # Cấu hình Playwright Test (server cổng 4311, Chrome hệ thống)
├─ README.md                      # Tệp này
├─ BRIEF.md                       # Brief, phạm vi, tiêu chí R1–R11, phê duyệt Bước 5
├─ HANDOFF.md                     # Báo cáo bàn giao theo mẫu studio
├─ docs/
│  ├─ architecture.md             # Kiến trúc, luồng dữ liệu, bảo mật, triển khai
│  ├─ design-plan.md              # Hướng thiết kế, token, component, trạng thái
│  ├─ test-report.md              # Báo cáo kiểm thử thật + bằng chứng
│  ├─ optimization-report.md      # Lighthouse, axe, SEO, hiệu năng, đề xuất
│  ├─ design-review.md            # Rà soát thiết kế, tương phản, responsive, visual QA
│  ├─ security-review.md          # Rà soát bảo mật, quyền riêng tư, dependency
│  └─ evidence/
│     ├─ test-results.json        # 91 kiểm tra thật (tests/run-tests.mjs)
│     ├─ e2e-results.json         # 14 test Playwright Test
│     ├─ a11y-results.json        # 38 lượt quét axe-core
│     ├─ lighthouse-summary.json  # Tổng hợp 10 lượt Lighthouse local
│     ├─ lighthouse/              # 10 báo cáo JSON đầy đủ (5 trang × mobile/desktop, local)
│     ├─ lighthouse-production-summary.json  # Tổng hợp 10 lượt Lighthouse trên URL GitHub Pages
│     ├─ lighthouse-production/   # 10 báo cáo JSON đầy đủ trên URL công khai
│     ├─ production-check.json    # 45 kiểm tra production trên URL công khai
│     ├─ image-optimization.json  # Nhật ký tối ưu 23 ảnh WebP
│     ├─ npm-audit-summary.json   # Kết quả npm audit
│     └─ screens/                 # 24 ảnh chụp local (1440px, 390px, studio) + 2 ảnh production
├─ scripts/
│  ├─ build.mjs                   # Build tĩnh + kiểm tra liên kết + SEO tùy chọn
│  ├─ serve.mjs                   # Static server zero-dependency (dev/preview)
│  ├─ lighthouse.mjs              # Đo Lighthouse local, ghi evidence
│  ├─ capture-evidence.mjs        # Chụp ảnh bằng chứng bằng Playwright
│  ├─ optimize-images.mjs         # Sinh WebP từ đầu ra thật của AI-GRAPHIC-STUDIO
│  ├─ make-og.mjs                 # Render og-cover.jpg từ og-template.html (Playwright)
│  └─ og-template.html            # Mẫu 1200×630 cho ảnh OG
├─ src/
│  ├─ index.html, mau.html, quy-trinh.html, brief.html, studio.html, 404.html
│  ├─ robots.txt
│  └─ assets/
│     ├─ css/styles.css           # Design system trang tĩnh + responsive + reduced motion + print
│     ├─ css/studio.css           # Giao diện Xưởng thiết kế (desktop/tablet/mobile)
│     ├─ js/main.js               # Menu mobile, tab, marquee pause, scroll reveal, năm hiện tại
│     ├─ js/gallery.js            # Bộ lọc + dialog chi tiết (mẫu)
│     ├─ js/brief.js              # Brief Builder
│     ├─ js/studio/               # app.js, store.js, schema.js, scenes.js, render.js, views.js, exporters.js
│     ├─ vendor/                  # pptxgen.bundle.js, jspdf.umd.min.js (bản sao cố định, nạp lazy)
│     ├─ fonts/                   # 21 WOFF2 OFL + 2 giấy phép
│     ├─ img/                     # 23 WebP + og-cover.jpg
│     ├─ video/motion-tra-may-1080p.mp4
│     ├─ favicon.svg, apple-touch-icon.png, icon-192.png, icon-512.png
│     └─ site.webmanifest
├─ tests/
│  ├─ run-tests.mjs               # Bộ 91 kiểm tra (G, A–I, J1–J15 studio)
│  ├─ a11y-check.mjs              # Quét axe-core 38 lượt
│  ├─ helpers.mjs                 # startServer, scrollThrough, assert...
│  └─ e2e/studio.spec.mjs         # 14 test Playwright Test
├─ dist/                          # Kết quả build tĩnh (74 tệp, 9.864.816 byte); không sửa tay
└─ node_modules/                  # Dependency dev (không đưa lên hosting)
```

---

## 5. Kết quả kiểm thử & chất lượng (số liệu thật)

Ngày đo: **2026-12-19 → 2026-12-20** (giờ lưu trong evidence là UTC). Chi tiết đầy đủ ở `docs/test-report.md`, `docs/optimization-report.md` và các tệp trong `docs/evidence/`.

| Hạng mục | Kết quả | Bằng chứng |
|---|---|---|
| Build sạch không `SITE_URL` | 74 tệp, 9.864.816 byte; 0 lỗi liên kết nội bộ | `docs/evidence/test-results.json` |
| Kiểm thử chức năng/SEO/a11y/studio | **91/91 đạt**, 0 lỗi, 240,2 giây, Chrome 159.0.8154.108 | `docs/evidence/test-results.json` (`2026-12-20T10:41:56.468Z`) |
| Playwright Test (E2E) | **14/14 passed**, 0 failed/skipped/flaky, 26,8 giây | `docs/evidence/e2e-results.json` (bắt đầu `2026-12-20T10:42:09.603Z`) |
| axe-core (WCAG 2.0/2.1/2.2 A/AA + best-practice) | **38/38 lượt 0 vi phạm**, 0 lỗi chạy, 1.632 pass, 127,7 giây | `docs/evidence/a11y-results.json` (`2026-12-20T10:44:54.932Z`) |
| Lighthouse local | 10/10 lượt đo thành công (5 trang × mobile/desktop) — xem bảng dưới | `docs/evidence/lighthouse-summary.json` (`2026-12-19T11:40:52.144Z`) |
| npm audit | 0 lỗ hổng (info/low/moderate/high/critical đều 0) trên 152 dependency (dev) | `docs/evidence/npm-audit-summary.json` (`2026-12-20T10:47:52.364Z`, npm 11.21.3) |
| **Kiểm tra production** (URL công khai GitHub Pages) | **45/45 đạt, 0 lỗi**: 5 trang HTTP 200 + meta/canonical/`og:url`/font/0 tràn ngang/0 lỗi console; 404 HTTP 404; sitemap 5 URL; robots; `og-cover.jpg`; video Range 206; studio 3 dự án mẫu + sửa poster + xuất PNG 1080×1350, PDF 1 trang, slide PNG 1920×1080, PPTX 5 slide + 5 notes + 0 media; Brief ví dụ + tải `.txt`; mobile 390 không tràn ngang | `docs/evidence/production-check.json` (`2026-12-20T11:25:05.325Z`), ảnh `docs/evidence/screens/production-*.png` |
| **Lighthouse production** (URL công khai) | 10/10 lượt thành công — desktop TB **100** (`index` 99), mobile TB **89** (`studio` 73); A11y/BP/SEO 100 cả 10 lượt — xem bảng dưới | `docs/evidence/lighthouse-production-summary.json` (`2026-12-20T11:27:58.179Z`), `docs/evidence/lighthouse-production/` |
| Ảnh WebP | 23 biến thể, tổng 2.386.548 byte (~2,28 MiB) | `docs/evidence/image-optimization.json` |
| Font WOFF2 | 21 tệp, 376.456 byte + 2 giấy phép OFL | `src/assets/fonts/` |

**Lighthouse — 10 lượt đo (5 trang × mobile/desktop), server localhost không nén:**

| Preset | Trang | Performance | Accessibility | Best Practices | SEO | LCP (ms) | TBT (ms) | CLS | TTFB (ms) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | `index.html` | 98 | 100 | 100 | 100 | 1642 | 109 | 0 | 2 |
| Mobile | `mau.html` | 100 | 100 | 100 | 100 | 1359 | 80 | 0,017 | 7 |
| Mobile | `quy-trinh.html` | 92 | 100 | 100 | 100 | 1483 | 343 | 0 | 3 |
| Mobile | `brief.html` | 94 | 100 | 100 | 100 | 1205 | 275 | 0,017 | 1 |
| Mobile | `studio.html` | 78 | 100 | 100 | 100 | 1661 | 937 | 0,006 | 4 |
| Desktop | `index.html` | 100 | 100 | 100 | 100 | 314 | 0 | 0,012 | 2 |
| Desktop | `mau.html` | 100 | 100 | 100 | 100 | 325 | 0 | 0,012 | 2 |
| Desktop | `quy-trinh.html` | 100 | 100 | 100 | 100 | 464 | 0 | 0,013 | 4 |
| Desktop | `brief.html` | 100 | 100 | 100 | 100 | 461 | 60 | 0,016 | 1 |
| Desktop | `studio.html` | 100 | 100 | 100 | 100 | 364 | 43 | 0,008 | 2 |

**Trung bình local:** mobile Performance **92** (4/5 trang đạt 92–100; riêng `studio.html` 78 do TBT 937 ms — đã điều tra, xem `docs/optimization-report.md` mục 1.2), desktop Performance **100**; Accessibility / Best Practices / SEO **100** cả 10/10 lượt.

**Lighthouse — 10 lượt đo trên production (5 trang × mobile/desktop), `https://kimquan2005-a11y.github.io` (gzip + CDN GitHub Pages):**

| Preset | Trang | Performance | Accessibility | Best Practices | SEO | LCP (ms) | TBT (ms) | CLS | TTFB (ms) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | `index` | 90 | 100 | 100 | 100 | 987 | 418 | 0 | 50 |
| Mobile | `mau` | 88 | 100 | 100 | 100 | 991 | 466 | 0 | 56 |
| Mobile | `quy-trinh` | 96 | 100 | 100 | 100 | 1612 | 192 | 0 | 297 |
| Mobile | `brief` | 98 | 100 | 100 | 100 | 1291 | 152 | 0 | 317 |
| Mobile | `studio` | **73** | 100 | 100 | 100 | 1373 | **1620** | 0 | 299 |
| Desktop | `index` | 99 | 100 | 100 | 100 | 611 | 0 | 0,008 | 288 |
| Desktop | `mau` | 100 | 100 | 100 | 100 | 441 | 11 | 0,016 | 317 |
| Desktop | `quy-trinh` | 100 | 100 | 100 | 100 | 411 | 0 | 0,015 | 300 |
| Desktop | `brief` | 100 | 100 | 100 | 100 | 348 | 8 | 0,013 | 288 |
| Desktop | `studio` | 100 | 100 | 100 | 100 | 364 | 76 | 0,009 | 287 |

**Trung bình production:** mobile Performance **89**, desktop Performance **100**; Accessibility / Best Practices / SEO **100** cả 10/10 lượt. Mobile production thấp hơn local ở các trang tĩnh do TTFB mạng thật (50–317 ms so với 1–7 ms local); `studio.html` mobile còn **73** (TBT 1620 ms) cùng bản chất với local 78 — chi phí layout lần đầu + nạp module/font/canvas trên CPU throttle 4×. Chưa tối ưu sâu trong đợt này; hướng xử lý ở `docs/optimization-report.md` mục 6.

**Lưu ý về Lighthouse:** bảng local đo trên server tĩnh localhost không nén, không CDN (chỉ để đối chiếu); bảng production đo trên URL công khai GitHub Pages (gzip, HTTP/2, CDN, HTTPS). Cả hai dùng Chrome headless. Xem phân tích trong `docs/optimization-report.md`.

**Lưu ý về axe:** các node “cần xem tay” (incomplete, không phải vi phạm) gồm `color-contrast` (chủ yếu trên canvas preview của studio và ký tự mũi tên `→`/`↓` trong `<span aria-hidden="true">`) và `video-caption` (video không có âm thanh; đã có mô tả văn bản cho trình đọc màn hình). Chi tiết trong `docs/test-report.md`.

---

## 6. Deploy (đã thực hiện — GitHub Pages)

**Bản deploy hiện tại:** https://kimquan2005-a11y.github.io/ — nguồn là nhánh `gh-pages` của repo công khai https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io, HTTPS bắt buộc, build lúc `2026-12-20T11:22:50Z` → `11:23:13Z`.

Cách bản deploy được tạo (để cập nhật lại khi sửa nội dung):

1. Chạy test local trước khi deploy:
   ```powershell
   npm.cmd test
   npm.cmd run test:e2e
   npm.cmd run test:a11y
   ```
2. Build với URL thật để sinh `canonical`, `og:url`, `og:image` tuyệt đối, `sitemap.xml` và dòng `Sitemap:` trong `robots.txt`:
   ```powershell
   $env:SITE_URL = "https://kimquan2005-a11y.github.io"
   npm.cmd run build
   Remove-Item Env:SITE_URL
   ```
3. Cập nhật nhánh `gh-pages` (chỉ chứa nội dung `dist/` + `.nojekyll`, không chứa source/node_modules):
   ```powershell
   $wt = "$env:TEMP\opencode\pages-deploy"
   # lần đầu: git worktree add --orphan -b gh-pages $wt
   # các lần sau: dùng lại worktree hiện có
   Remove-Item "$wt\*" -Recurse -Force -ErrorAction SilentlyContinue
   Copy-Item "dist\*" $wt -Recurse -Force
   New-Item -ItemType File -Path "$wt\.nojekyll" -Force | Out-Null
   git -C $wt add -A
   git -C $wt commit -m "deploy: build tinh voi SITE_URL=https://kimquan2005-a11y.github.io"
   git -C $wt push origin gh-pages
   ```
4. Chờ GitHub Pages build xong (theo dõi bằng `gh api repos/kimquan2005-a11y/kimquan2005-a11y.github.io/pages/builds` nếu có `gh`/đã đăng nhập; trạng thái `built`), rồi kiểm tra lại URL công khai: HTTP 200 cho 5 trang, 404, sitemap/robots, asset, console, video Range, Brief Builder, Xưởng thiết kế (sửa + xuất PNG/PDF/PPTX thật), mobile 390 và Lighthouse production. Bằng chứng hiện tại: `docs/evidence/production-check.json` (45/45) và `docs/evidence/lighthouse-production-summary.json` (10/10).
5. Chỉ sửa tài liệu/tests (không đổi `src/`): commit và `git push origin main`; nhánh `gh-pages` giữ nguyên.

**Rollback:** đưa nhánh `gh-pages` về commit tốt trước đó (`git -C $wt revert <commit>` hoặc `git push --force-with-lease origin <commit-tot>:gh-pages` sau khi xác nhận) — lịch sử `main` vẫn giữ nguyên. Không cần thao tác này ở hiện tại.

**Tài khoản & chi phí:** cần tài khoản GitHub của chủ dự án (`kimquan2005-a11y`) đã đăng nhập qua `gh auth login --web --hostname github.com --git-protocol https` + `gh auth setup-git`; repo công khai + GitHub Pages miễn phí **0 ₫**, tên miền mặc định `*.github.io`. Không có credential nào trong repo.

**Nền tảng khác (nếu sau này muốn):** Cloudflare Pages / Vercel cũng deploy được `dist/` (build command `npm run build`, output `dist`, biến `SITE_URL`) — cần đăng nhập thêm nền tảng tương ứng; cho phép header tùy chỉnh (CSP, cache) tốt hơn GitHub Pages.

Nếu triển khai lại, nên cân nhắc cấu hình thêm trên hosting/CDN: cache lâu cho asset, `Content-Security-Policy` phù hợp (hiện `serve.mjs` chỉ đặt một số header cơ bản cho local; GitHub Pages không cho đặt CSP tùy chỉnh — xem `docs/security-review.md`).

---

## 7. Hạn chế & điều cần lưu ý

1. **Mobile Performance của Xưởng thiết kế còn thấp:** Lighthouse mobile `studio.html` đạt **73 trên production** (TBT 1620 ms) và 78 local (TBT 937 ms) do chi phí layout lần đầu + nạp module/font/canvas trên CPU throttle 4×; chức năng vẫn dùng bình thường, nhưng nếu cần tối ưu sâu xem hướng ở `docs/optimization-report.md` mục 6.
2. **Chưa có thông tin liên hệ thật** (email/số điện thoại/địa chỉ) nên website không có form gửi mail hay thông tin liên hệ; Brief Builder chỉ tạo brief để người dùng tự sao chép/tải và gửi qua kênh của mình.
3. **Dùng tên miền mặc định GitHub Pages** (`kimquan2005-a11y.github.io`); chưa có tên miền riêng. Muốn tên miền riêng cần mua và cấu hình Custom domain (phát sinh chi phí) — khi đó đổi `SITE_URL` và build/deploy lại.
4. **Chỉ kiểm chứng trên Chrome 159 (Windows)** — chưa test thật Firefox, Safari, Edge hay thiết bị di động vật lý. Đã kiểm tra responsive 320/375/768/1024/1440px, reduced-motion, không-JS bằng Playwright.
5. **Xuất tệp trong Xưởng thiết kế:** PDF là ảnh raster JPEG (không chọn được vector/CMYK); PPTX mới được kiểm cấu trúc OOXML, số slide, shape/text gốc và ghi chú bằng cách đọc lại gói zip/XML — **chưa mở thử trong Microsoft PowerPoint / LibreOffice / WPS** vì máy không có các phần mềm này; font trong PPTX dùng bộ thay thế Georgia / Arial / Consolas. Dữ liệu dự án chỉ lưu trong `localStorage` của trình duyệt đang dùng (tối đa 40 dự án), không đồng bộ thiết bị và có thể mất nếu người dùng xóa dữ liệu trình duyệt.
6. **Nội dung mẫu là hư cấu** — Trà Mây, nhân vật Nguyễn Minh Anh, giá 480.000đ và số liệu thị trường chỉ để minh hoạ; ảnh CC0 không phải ảnh sản phẩm thật. Không được dùng như case study khách hàng thật.
7. **Phạm vi kiểm thử chức năng:** bộ 91 kiểm tra + 14 E2E + 38 axe chạy trên Chrome hệ thống; không có backend để kiểm thử bảo mật phía server (không tồn tại). `serve.mjs` chỉ dành cho dev/preview, không phải cấu hình production.
8. **Số liệu QA của xưởng (31 + 17 kiểm tra)** được trích từ báo cáo QA thật của dự án mẫu Trà Mây; 2 cảnh báo liên quan việc máy không có Microsoft PowerPoint desktop để kiểm tra phát animation — đã công bố nguyên văn trên trang Quy trình.
9. **Không có phân tích người dùng/analytics** vì không thu thập dữ liệu; số liệu hiệu năng là Lighthouse local + production, không phải RUM. GitHub Pages không cho đặt CSP tùy chỉnh và cache asset chỉ `max-age=600`.
10. **Hạn chế của axe:** một số node `color-contrast` trên canvas preview của studio được axe để ở trạng thái “cần xem tay” (axe không phân tích pixel canvas); màu chữ trên canvas do ứng dụng tự chọn theo bảng màu có kiểm tương phản, nhưng chưa có công cụ đo pixel tự động cho canvas.

---

## 8. Chi phí & tài nguyên

- **Chi phí tiền mặt:** 0 ₫ (chỉ dùng công cụ mã nguồn mở/miễn phí đã cài + GitHub Pages miễn phí; không mua tên miền, không dùng dịch vụ trả phí, không gọi API ngoài khi chạy website).
- **Tài khoản/dịch vụ ngoài:** tài khoản GitHub của chủ dự án (`kimquan2005-a11y`) được dùng sau khi người dùng tự xác thực thiết bị qua `gh` CLI portable; token lưu trong OS keyring, không nằm trong repo. Không dùng tài khoản hosting nào khác.
- **Dữ liệu:** brief và dự án của người dùng chỉ nằm trong `localStorage` trình duyệt của họ; không có dữ liệu nào rời máy (website không có analytics).

---

## 9. Tài liệu liên quan

- `BRIEF.md` — yêu cầu, phạm vi đã duyệt, trạng thái R1–R13.
- `HANDOFF.md` — báo cáo bàn giao cuối theo mẫu studio.
- `docs/architecture.md`, `docs/design-plan.md` — kiến trúc và thiết kế.
- `docs/test-report.md`, `docs/optimization-report.md`, `docs/design-review.md`, `docs/security-review.md` — báo cáo chuyên môn.
- `docs/evidence/` — toàn bộ bằng chứng đo thật (JSON, Lighthouse, ảnh chụp).
