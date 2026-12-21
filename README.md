# Website AI Graphic Studio

Website giới thiệu năng lực của **AI Graphic Studio — Xưởng thiết kế & trình bày** kèm **ứng dụng web thực sự chạy trong trình duyệt**: trưng bày 12 mẫu thật từ dự án mẫu Trà Mây, công bố quy trình và giới hạn kỹ thuật, cung cấp **Brief Builder**, **Xưởng thiết kế** (`studio.html`) để tạo poster, infographic, bài trình bày (slide) rồi **xuất tệp thật** (PNG, PDF, PPTX) ngay trên máy người dùng, và **Kho sản phẩm** (`kho.html`) — nơi tải các tệp đã xuất (7 tệp mẫu công khai, kèm ảnh xem trước) cùng tính năng tùy chọn **đưa tệp mới từ Xưởng thiết kế lên kho** qua GitHub của chính bạn.

- **Trạng thái:** hoàn tất, đã kiểm thử thật ở local và **đã deploy công khai trên GitHub Pages** (6 trang + 404, 104 kiểm tra, 14 test công cụ PPTX, 40 lượt axe, 14 E2E, 12 lượt Lighthouse local + 12 lượt Lighthouse production, 59 kiểm tra production).
- **Website công khai:** **https://kimquan2005-a11y.github.io/** — Xưởng thiết kế: **https://kimquan2005-a11y.github.io/studio.html** — Kho sản phẩm: **https://kimquan2005-a11y.github.io/kho.html**
- **GitHub repo:** **https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io** (công khai) — nhánh `main` chứa source + tài liệu + bằng chứng + `src/kho/`; nhánh `gh-pages` chứa bản build tĩnh đang được GitHub Pages phục vụ (HTTPS bắt buộc).
- **Địa chỉ local:** `http://127.0.0.1:4173/` (chạy bằng lệnh bên dưới); Xưởng thiết kế: `http://127.0.0.1:4173/studio.html`; Kho: `http://127.0.0.1:4173/kho.html`.
- **Thư mục dự án:** `D:\khởi nghiệp\web-studio\projects\ai-graphic-studio`.

> Dự án mẫu Trà Mây là **thương hiệu hư cấu**; ảnh minh hoạ là **ảnh CC0** (không phải ảnh sản phẩm thật); mọi tệp trong Kho sản phẩm đều mang nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”. Số liệu QA và mô tả kỹ thuật lấy từ đầu ra thật của `AI-GRAPHIC-STUDIO`. Website không có thông tin liên hệ, khách hàng, giá bán hay testimonial bịa đặt. **Mọi tệp trong kho là công khai** — không đưa tài liệu nội bộ hay dữ liệu cá nhân lên kho.

---

## 1. Chức năng trong phạm vi

| Trang | Đường dẫn | Nội dung chính |
|---|---|---|
| Trang chủ | `/index.html` | Hero, dải định dạng, 7 tab năng lực (điều khiển bằng chuột + bàn phím), mẫu nổi bật, case study Trà Mây, quy trình, FAQ minh bạch, CTA |
| Hồ sơ mẫu | `/mau.html` | 12 thẻ mẫu thật, 4 bộ lọc danh mục, dialog chi tiết cho từng mẫu, video motion 1080p chỉ tải khi mở, ghi công ảnh CC0 |
| Quy trình & kiểm chứng | `/quy-trinh.html` | 6 chặng quy trình, ma trận đầu ra, số liệu QA thật (31 + 17 kiểm tra), giới hạn đã biết, công nghệ |
| Lập brief | `/brief.html` | Form 5 mục bắt buộc + tùy chọn, validation, xem trước trực tiếp, thanh hoàn chỉnh, lưu nháp `localStorage`, sao chép clipboard, tải `.txt`, xóa 2 bước |
| Kho sản phẩm | `/kho.html` | 7 tệp mẫu thật (poster/infographic/bài trình bày × PNG/PDF/PPTX) + 3 ảnh xem trước, lọc theo loại, tải trực tiếp, trạng thái lỗi + thử lại; ghi rõ mọi tệp là công khai |
| Xưởng thiết kế | `/studio.html` | Ứng dụng client-side: quản lý dự án, trình biên tập poster / infographic / bài trình bày, xuất PNG / PDF / PPTX thật; panel “Kho sản phẩm” + hộp thoại kết nối GitHub để **đưa tệp đã xuất lên kho** (tùy chọn, cần token của chính người dùng) |
| 404 | `/404.html` | Trang lỗi tĩnh có 3 lối thoát; server trả HTTP 404 cho đường dẫn lạ |
| `robots.txt` | `/robots.txt` | Cho phép thu thập; dòng `Sitemap:` trỏ `https://kimquan2005-a11y.github.io/sitemap.xml` trên bản deploy |

**Không có trong phạm vi:** backend/database/đăng nhập của website, đồng bộ đám mây tự động, form gửi email, thanh toán, CMS, analytics/cookie, thông tin liên hệ giả. Việc đưa tệp lên kho là **do người dùng chủ động** bằng personal access token GitHub của chính họ (không có token dùng chung hay OAuth của website) — xem mục dưới.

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
- **Đưa tệp đã xuất lên Kho sản phẩm (tùy chọn):** sau khi xuất PNG/PDF/PPTX, nút “Đưa lên kho (công khai)” sáng lên. Chưa kết nối → hộp thoại hướng dẫn tạo **fine-grained personal access token** tại `github.com/settings/tokens?type=beta` (Only select repositories → `kimquan2005-a11y/kimquan2005-a11y.github.io`; Repository permissions → Contents: Read and write). Token chỉ lưu trong `localStorage` của trình duyệt (`ags.kho.token.v1`) sau khi kiểm tra quyền ghi, không bao giờ nằm trong repo/mã nguồn/thông báo lỗi. Khi bấm đưa lên, trình duyệt gọi GitHub REST API (Git Data API) ghi **2 commit không force**: `gh-pages` → `kho/files/…` + `kho/thumbs/…` + `kho/manifest.json` và `main` → `src/kho/…`, rồi chờ tệp công khai trả HTTP 200. Có thông báo tiến trình, lỗi tiếng Việt (401/403/404/giới hạn/lỗi mạng/lỗi một phần), tự thử lại khi nhánh vừa đổi, nút “Quản lý kết nối…” để thay token hoặc ngắt kết nối. **Mọi tệp đưa lên kho là công khai vĩnh viễn trong lịch sử repo.**

### Kho sản phẩm (`kho.html`)

- Đọc `kho/manifest.json` (tệp tĩnh công khai cạnh website, hiện có 7 mục `version: 1`, tổng 1.715.329 byte): poster (PNG 1080×1350, PDF), infographic (PNG 1080×1620, PDF), bài trình bày 5 slide (PNG slide 01 1920×1080, PDF 5 trang, PPTX 5 slide) + 3 ảnh xem trước JPEG 560px.
- Mỗi thẻ: ảnh xem trước `loading="lazy"` kèm `width`/`height`/`alt`, mã tấm “PLATE 01…”, nhãn định dạng, tiêu đề, mô tả, kích thước/số trang/dung lượng, nhãn “Dự án mẫu · Hư cấu · CC0”, nút tải thật (`<a download href="kho/files/…">`).
- 4 bộ lọc (Tất cả / Poster / Infographic / Bài trình bày) cập nhật `aria-pressed`, ẩn/hiện thẻ, bộ đếm “Hiển thị N / 7 tệp”; lỗi tải manifest hoặc sai cấu trúc → thông báo rõ + nút “Thử tải lại”.
- Dữ liệu kho nằm ở `src/kho/` (nguồn trên `main`) và được build copy sang `dist/kho/` (và nhánh `gh-pages`). Khi deploy lại từ `dist/`, cần đồng bộ `src/kho/` vào `gh-pages/kho/` để không mất tệp người dùng đã đưa lên (xem mục 6).

---

## 2. Công nghệ

| Thành phần | Công nghệ / phiên bản | Ghi chú |
|---|---|---|
| Frontend | HTML5, CSS hiện đại (custom properties, grid, `clamp()`), JavaScript thuần (IIFE cho trang tĩnh, ES module cho `studio/`; không framework) | Không phụ thuộc runtime |
| Font | Playfair Display (variable normal + italic), Be Vietnam Pro (chỉ 400/600 normal; đã bỏ 500/700 và italic không dùng) — self-host **WOFF2** (subset latin / latin-ext / vietnamese), giấy phép SIL OFL 1.1 | **12 tệp WOFF2 (233.980 byte)** + 2 tệp giấy phép OFL trong `src/assets/fonts/` (trước tối ưu: 21 tệp / 376.456 byte; −9 tệp, −142.476 byte) |
| Hình ảnh | WebP responsive (`srcset`/`sizes`), 23 biến thể + `og-cover.jpg` 1200×630 | Tạo từ đầu ra thật bằng `sharp` |
| Video | MP4 H.264 1920×1080, 30 fps, 33,3 giây | Chỉ tạo `<video>` khi mở dialog mẫu motion |
| Thư viện xuất tệp (vendored) | PptxGenJS 4.0.1 (`pptxgen.bundle.js`, 450,1 KB) + jsPDF 4.2.1 (`jspdf.umd.min.js`, 410,3 KB) | Chỉ nạp lazy khi người dùng bấm xuất tệp; không gọi mạng |
| Build | Node.js script thuần (`scripts/build.mjs`) | Copy `src → dist`, kiểm tra link/asset nội bộ, tùy chọn chèn SEO khi có `SITE_URL` |
| Dev server | Node.js `http` thuần (`scripts/serve.mjs`) | Hỗ trợ Range request cho video, extensionless → `.html`, trang 404 |
| Kiểm thử | `@playwright/test` 1.66.1, `@axe-core/playwright` 4.14.1 (axe-core 4.14.1) | 104 kiểm tra + 40 lượt quét axe + 14 E2E Playwright Test |
| Đo hiệu năng | `lighthouse` 13.9.1 | 12 lượt đo local + 12 lượt production (6 trang × mobile/desktop) trên Chrome hệ thống |
| Môi trường đã kiểm chứng | Windows 11, Node.js v26.15.1, npm 11.21.3, Google Chrome 159.0.8154.108 | Chưa kiểm chứng Firefox/Safari/Edge |
| Hosting | GitHub Pages (nhánh `gh-pages`, HTTPS bắt buộc; `Server: GitHub.com`, gzip, CDN) | **Đã deploy** tại https://kimquan2005-a11y.github.io/ (kể cả `/kho.html` và `/kho/…`) |

Toàn bộ dependency đều là `devDependencies`; `dist/` là website tĩnh không cần Node khi chạy thật. Hai thư viện xuất tệp đã được sao chép sẵn vào `src/assets/vendor/` nên `dist/` không phụ thuộc `node_modules/`. `npm overrides` ghim `image-size` lên `^2.4.0` để xử lý cảnh báo bảo mật của dependency gián tiếp (chỉ dùng lúc build/test). Tính năng đưa tệp lên kho không cần thư viện mới: dùng `fetch` sẵn có của trình duyệt gọi GitHub REST API.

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
| `npm.cmd test` | Tự build rồi chạy bộ kiểm thử chức năng/SEO/a11y/studio/kho 104 mục (`tests/run-tests.mjs --dir dist`) | ~5–6,6 phút |
| `npm.cmd run test:pptx` | Chạy 14 test công cụ PPTX thuần Node (`tests/pptx-tools.test.mjs`: validator, round-trip animation OOXML, âm tính, CLI) | ~5–20 giây |
| `npm.cmd run validate:pptx -- <file.pptx> [--require-animation] [--strict] [--json]` | Kiểm tra cấu trúc ZIP/OPC/XML/animation một tệp `.pptx` (exit 0/1/2) | ~1 giây |
| `npm.cmd run pptx:postprocess -- <extract\|patch\|inspect> ...` | Hậu xử lý animation OOXML cho `.pptx` (ví dụ Canva MCP export) — xem `docs/pptx-tools.md` | ~1–2 giây |
| `npm.cmd run test:e2e` | Tự build rồi chạy 14 test Playwright Test (`tests/e2e/studio.spec.mjs`) | ~40–70 giây |
| `npm.cmd run test:a11y` | Tự build rồi quét axe-core 40 lượt (`tests/a11y-check.mjs`) | ~4,2 phút |
| `npm.cmd run lighthouse` | Đo Lighthouse 6 trang × mobile/desktop (`scripts/lighthouse.mjs`) | ~4–5 phút |
| `npm.cmd run optimize:images` | Tạo lại ảnh WebP từ đầu ra thật của `AI-GRAPHIC-STUDIO` | Chỉ chạy khi cần cập nhật ảnh |
| `node scripts/capture-evidence.mjs` | Chụp lại ảnh bằng chứng vào `docs/evidence/screens/` (cần build trước) | ~1–2 phút |

Lưu ý:

- Các bộ test tự spawn server tĩnh ở cổng riêng (4317/4318, 4311, 4320, 4321) và tự đóng sau khi xong.
- Nên chạy các bộ test tuần tự (không song song) để tránh tranh CPU làm sai lệch Lighthouse và ổn định thời gian chờ.
- `optimize:images` đọc nguồn từ `D:\khởi nghiệp\AI-GRAPHIC-STUDIO\projects\...` — không bắt buộc để build/chạy website.

### Biến môi trường (chỉ tên biến, không có giá trị bí mật)

| Biến | Bắt buộc? | Mục đích |
|---|---|---|
| `SITE_URL` | Không | URL gốc thật của website (ví dụ `https://ten-mien-that.example`). Khi có, `scripts/build.mjs` chèn `<link rel="canonical">`, `og:url`, đổi `og:image` thành URL tuyệt đối, sinh `sitemap.xml` (6 trang, không gồm 404) và thêm dòng `Sitemap:` vào `robots.txt`. Giá trị sai định dạng hoặc có query/hash làm build thất bại. **Bản deploy dùng `https://kimquan2005-a11y.github.io`**; build local không đặt biến này. |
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
├─ BRIEF.md                       # Brief, phạm vi, tiêu chí R1–R14, phê duyệt Bước 5
├─ HANDOFF.md                     # Báo cáo bàn giao theo mẫu studio
├─ docs/
│  ├─ architecture.md             # Kiến trúc, luồng dữ liệu, Kho + GitHub API upload, bảo mật, triển khai
│  ├─ design-plan.md              # Hướng thiết kế, token, component, trạng thái
│  ├─ test-report.md              # Báo cáo kiểm thử thật + bằng chứng
│  ├─ optimization-report.md      # Lighthouse/a11y/SEO/hiệu năng (gồm tối ưu font)
│  ├─ pptx-tools.md               # Hậu xử lý animation OOXML (Canva MCP) + validator PPTX; tự động vs kiểm tay
│  ├─ design-review.md            # Rà soát thiết kế, tương phản, responsive, visual QA
│  ├─ security-review.md          # Mô hình mối đe dọa, XSS, token GitHub, quyền riêng tư, dependency
│  └─ evidence/
│     ├─ test-results.json        # 104 kiểm tra thật (tests/run-tests.mjs)
│     ├─ e2e-results.json         # 14 test Playwright Test
│     ├─ a11y-results.json        # 40 lượt quét axe-core
│     ├─ pptx-tools-test.log      # 14/14 test công cụ PPTX (validator + round-trip animation)
│     ├─ pptx-validation-kho.json # Báo cáo validator cho PPTX mẫu trong Kho
│     ├─ lighthouse-summary.json  # Tổng hợp 12 lượt Lighthouse local
│     ├─ lighthouse/              # 12 báo cáo JSON đầy đủ (6 trang × mobile/desktop, local)
│     ├─ lighthouse-production-summary.json  # Tổng hợp 12 lượt Lighthouse trên URL GitHub Pages
│     ├─ lighthouse-production/   # 12 báo cáo JSON đầy đủ trên URL công khai
│     ├─ production-check.json    # 59 kiểm tra production trên URL công khai
│     ├─ image-optimization.json  # Nhật ký tối ưu 23 ảnh WebP
│     ├─ npm-audit-summary.json   # Kết quả npm audit
│     └─ screens/                 # 29 ảnh chụp (26 local 1440/390 + 3 production)
├─ scripts/
│  ├─ build.mjs                   # Build tĩnh + kiểm tra liên kết + SEO tùy chọn
│  ├─ serve.mjs                   # Static server zero-dependency (dev/preview)
│  ├─ lighthouse.mjs              # Đo Lighthouse local, ghi evidence
│  ├─ validate-pptx.mjs           # CLI kiểm tra cấu trúc/animation .pptx (zero-dependency)
│  ├─ pptx-animation-postprocess.mjs # CLI extract/patch/inspect animation OOXML cho .pptx
│  ├─ lib/                        # ooxml.mjs (ZIP/XML), pptx-animations.mjs, pptx-validate.mjs
│  ├─ capture-evidence.mjs        # Chụp ảnh bằng chứng bằng Playwright
│  ├─ optimize-images.mjs         # Sinh WebP từ đầu ra thật của AI-GRAPHIC-STUDIO
│  ├─ make-og.mjs                 # Render og-cover.jpg từ og-template.html (Playwright)
│  └─ og-template.html            # Mẫu 1200×630 cho ảnh OG
├─ src/
│  ├─ index.html, mau.html, quy-trinh.html, brief.html, kho.html, studio.html, 404.html
│  ├─ robots.txt
│  ├─ kho/                        # Dữ liệu Kho công khai: manifest.json + files/ (7 tệp) + thumbs/ (3 JPEG)
│  └─ assets/
│     ├─ css/styles.css           # Design system trang tĩnh + responsive + reduced motion + print
│     ├─ css/kho.css              # Giao diện Kho sản phẩm
│     ├─ css/studio.css           # Giao diện Xưởng thiết kế + panel/hộp thoại GitHub
│     ├─ js/main.js               # Menu mobile, tab, marquee pause, scroll reveal, năm hiện tại
│     ├─ js/gallery.js            # Bộ lọc + dialog chi tiết (mẫu)
│     ├─ js/brief.js              # Brief Builder
│     ├─ js/kho.js                # Trang Kho: đọc manifest, dựng thẻ, lọc, lỗi + thử lại
│     ├─ js/studio/               # app.js, store.js, schema.js, scenes.js, render.js, views.js, exporters.js, kho.js
│     ├─ vendor/                  # pptxgen.bundle.js, jspdf.umd.min.js (bản sao cố định, nạp lazy)
│     ├─ fonts/                   # 12 WOFF2 OFL (233.980 byte) + 2 giấy phép
│     ├─ img/                     # 23 WebP + og-cover.jpg
│     ├─ video/motion-tra-may-1080p.mp4
│     ├─ favicon.svg, apple-touch-icon.png, icon-192.png, icon-512.png
│     └─ site.webmanifest
├─ tests/
│  ├─ run-tests.mjs               # Bộ 104 kiểm tra (G, A–I, J1–J15 studio, K1–K13 kho/upload)
│  ├─ pptx-tools.test.mjs         # 14 test validator + hậu xử lý animation PPTX (zero-dependency)
│  ├─ a11y-check.mjs              # Quét axe-core 40 lượt
│  ├─ helpers.mjs                 # startServer, scrollThrough, assert...
│  └─ e2e/studio.spec.mjs         # 14 test Playwright Test
├─ dist/                          # Kết quả build tĩnh (80 tệp / 11.648.444 B không SITE_URL; 81 tệp / 11.650.815 B với SITE_URL); không sửa tay, không commit
└─ node_modules/                  # Dependency dev (không đưa lên hosting)
```

---

## 5. Kết quả kiểm thử & chất lượng (số liệu thật)

Ngày đo: **2026-12-21** (bản tối ưu font + CLS `studio.html` + bộ công cụ PPTX; bằng chứng trước đó ngày 2026-12-19 → 2026-12-20 được thay bằng lần chạy mới; giờ lưu trong evidence là UTC). Chi tiết đầy đủ ở `docs/test-report.md`, `docs/optimization-report.md`, `docs/pptx-tools.md` và các tệp trong `docs/evidence/`.

| Hạng mục | Kết quả | Bằng chứng |
|---|---|---|
| Build sạch không `SITE_URL` | **80 tệp / 11.648.444 B** (không sinh `sitemap.xml`); bản deploy có `SITE_URL`: **81 tệp / 11.650.815 B**; 0 lỗi liên kết nội bộ | `docs/evidence/test-results.json` |
| Kiểm thử chức năng/SEO/a11y/studio/kho | **104/104 đạt**, 0 lỗi, 294,9 giây, Chrome 159.0.8154.108 | `docs/evidence/test-results.json` (`2026-12-21T09:47:42.928Z`) |
| Playwright Test (E2E) | **14/14 passed**, 0 failed/skipped/flaky, 34,8 giây | `docs/evidence/e2e-results.json` (`startTime 2026-12-21T09:48:24.020Z`) |
| axe-core (WCAG 2.0/2.1/2.2 A/AA + best-practice) | **40/40 lượt 0 vi phạm**, 0 lỗi chạy, 1.722 pass, 165,0 giây | `docs/evidence/a11y-results.json` (`2026-12-21T09:51:49.817Z`) |
| **Công cụ PPTX** (zero-dependency) | **14/14 test pass**, 0 fail, 0 skip — validator + round-trip animation OOXML + âm tính + CLI; validator trên PPTX mẫu Kho: **17 check (16 pass, 1 cảnh báo, 0 lỗi), `ok: true`** | `docs/evidence/pptx-tools-test.log`, `docs/evidence/pptx-validation-kho.json` (`2026-12-21T09:52:02.293Z`) |
| Lighthouse local | 12/12 lượt đo thành công (6 trang × mobile/desktop) — desktop TB **100**, mobile TB **97**; xem bảng dưới | `docs/evidence/lighthouse-summary.json` (`2026-12-21T10:04:26.149Z`) |
| npm audit | 0 lỗ hổng (info/low/moderate/high/critical đều 0) trên 152 dependency (dev) | `docs/evidence/npm-audit-summary.json` (`2026-12-21T10:15:13.069Z`, npm 11.21.3) |
| **Kiểm tra production** (URL công khai GitHub Pages) | **59/59 đạt, 0 lỗi**: 6 trang HTTP 200 + meta/canonical/`og:url`/font/0 tràn ngang/0 lỗi console; `/kho/manifest.json` 200 + 7 tệp (PNG/PDF/PPTX đúng MIME + byte) + 3 ảnh xem trước; `kho.html` 7 thẻ + 7 ảnh + lọc + tải tệp thật; 404 HTTP 404; sitemap 6 URL; robots; `og-cover.jpg`; video Range 206; studio 3 dự án mẫu + sửa poster + xuất PNG 1080×1350, PDF 1 trang, slide PNG 1920×1080, PPTX 5 slide + 5 notes + 0 media; Brief ví dụ + tải `.txt`; mobile 390 không tràn ngang | `docs/evidence/production-check.json` (`2026-12-21T10:07:01.562Z`), ảnh `docs/evidence/screens/production-*.png` |
| **Lighthouse production** (URL công khai) | 12/12 lượt thành công — desktop TB **100**, mobile TB **91**; A11y/BP/SEO 100 cả 12 lượt; recheck 3 lượt mobile `studio.html`: **90/90/90** — xem bảng dưới | `docs/evidence/lighthouse-production-summary.json` (`2026-12-21T10:10:02.769Z`), `docs/evidence/lighthouse-production-studio-recheck.json` (`capturedAt 2026-12-21T10:10:54.615Z`) |
| Ảnh WebP | 23 biến thể, tổng 2.386.548 byte (~2,28 MiB) | `docs/evidence/image-optimization.json` |
| Font WOFF2 | **12 tệp, 233.980 byte** + 2 giấy phép OFL (trước tối ưu: 21 tệp / 376.456 byte; −9 tệp, −142.476 byte) | `src/assets/fonts/` |
| Kho mẫu | 7 tệp thật (poster PNG+PDF, infographic PNG+PDF, slides PNG+PDF+PPTX), tổng 1.715.329 byte + 3 ảnh xem trước JPEG 560px; manifest 3.756 byte | `src/kho/manifest.json`, `src/kho/files/`, `src/kho/thumbs/` |

**Lighthouse — 12 lượt đo local (`2026-12-21T10:04:26.149Z`; 6 trang × mobile/desktop), server localhost không nén:**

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
| Desktop | `studio.html` | 99 | 100 | 100 | 100 | 326 | 8 | **0,062** | 2 |

**Trung bình local:** desktop Performance **100**, mobile Performance **97**; Accessibility / Best Practices / SEO **100** cả 12/12 lượt. Mobile còn `brief.html` 88 do TBT 464 ms; desktop `studio.html` 99 với CLS 0,062 (một lần font-swap trong `UL.studio-facts`, vẫn < 0,1 và đã giảm từ 0,173 trước khi sửa). Các trang khác CLS mobile 0,006–0,023, desktop 0,007–0,013. Chi tiết trong `docs/optimization-report.md`.

**Lighthouse — 12 lượt đo trên production (`2026-12-21T10:10:02.769Z`; 6 trang × mobile/desktop), `https://kimquan2005-a11y.github.io` (gzip + CDN GitHub Pages):**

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

**Trung bình production:** mobile Performance **91**, desktop Performance **100**; Accessibility / Best Practices / SEO **100** cả 12/12 lượt. Còn 3 trang mobile cá nhân dưới 90: `index` 86, `quy-trinh` 87 (TBT 520–549 ms do CPU throttle 4× + dao động mạng) và local `brief` 88 (TBT 464 ms). Chạy lại riêng 3 lượt mobile production cho `studio.html`: **90 / 90 / 90** (`docs/evidence/lighthouse-production-studio-recheck.json`, `capturedAt 2026-12-21T10:10:54.615Z`; TBT 412/390/418 ms, CLS 0/0/0, tải 10 tệp font thực 191,5–191,7 KB). Các số 73–78 hoặc 85 của `studio.html` mobile là kết quả cũ trước đợt tối ưu font + sửa CLS. Hướng tối ưu ở `docs/optimization-report.md` mục 6.

**Lưu ý về Lighthouse:** bảng local đo trên server tĩnh localhost không nén, không CDN (chỉ để đối chiếu); bảng production đo trên URL công khai GitHub Pages (gzip, HTTP/2, CDN, HTTPS). Cả hai dùng Chrome headless. Xem phân tích trong `docs/optimization-report.md`.

**Lưu ý về axe:** 40 lượt quét có 0 vi phạm; còn **401 node “cần xem tay” (incomplete, không phải vi phạm)** gồm `color-contrast` 386 node (chủ yếu ký tự mũi tên `→`/`↓`/`↑` trong `<span aria-hidden="true">`, một số node trên nền ảnh/hover, ảnh xem trước trong Kho, và canvas preview của studio — axe không phân tích pixel ảnh/canvas), `link-in-text-block` 14 node (liên kết trong đoạn văn chỉ khác màu, cần kiểm bằng mắt) và `video-caption` 1 node (video không có âm thanh; đã có mô tả văn bản cho trình đọc màn hình). Chi tiết trong `docs/test-report.md`.

---

## 6. Deploy (đã thực hiện — GitHub Pages)

**Bản deploy hiện tại (cập nhật 2026-12-21: tối ưu font còn 12 WOFF2 + sửa CLS `studio.html`):** https://kimquan2005-a11y.github.io/ — nguồn là nhánh `gh-pages` của repo công khai https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io (commit `11dc106`, 82 tệp = 81 tệp build + `.nojekyll`; nhánh `main` có commit chốt 2026-12-21 kèm bộ công cụ PPTX + tài liệu/bằng chứng), HTTPS bắt buộc. Trang **https://kimquan2005-a11y.github.io/kho.html**, manifest **https://kimquan2005-a11y.github.io/kho/manifest.json**, Xưởng thiết kế **https://kimquan2005-a11y.github.io/studio.html**.

Cách bản deploy được tạo (để cập nhật lại khi sửa nội dung):

1. Chạy test local trước khi deploy:
   ```powershell
   npm.cmd test
   npm.cmd run test:e2e
   npm.cmd run test:a11y
   ```
2. Build với URL thật để sinh `canonical`, `og:url`, `og:image` tuyệt đối, `sitemap.xml` (6 trang) và dòng `Sitemap:` trong `robots.txt`:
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
   # Đồng bộ kho từ nguồn bền main/src/kho vào gh-pages/kho để không mất tệp người dùng đã đưa lên:
   git -C $wt fetch origin main
   git -C $wt checkout origin/main -- src/kho
   Copy-Item "$wt\src\kho\*" "$wt\kho" -Recurse -Force
   Remove-Item "$wt\src" -Recurse -Force
   git -C $wt add -A
   git -C $wt commit -m "deploy: build tinh voi SITE_URL=https://kimquan2005-a11y.github.io"
   git -C $wt push origin gh-pages
   ```
   > **Lưu ý đồng bộ kho:** mỗi lần đưa tệp lên kho từ Xưởng thiết kế, công cụ ghi **cả** `gh-pages` (`kho/…` — bản công khai ngay) **và** `main` (`src/kho/…` — nguồn bền). Đoạn `checkout origin/main -- src/kho` rồi copy vào `kho` ở trên bảo đảm bản `gh-pages` luôn có đủ tệp người dùng đã đưa lên (kể cả khi `dist/kho` chỉ chứa 7 tệp mẫu). Nếu quên bước này, tệp vẫn còn trên `main/src/kho/` và có thể đồng bộ lại bất cứ lúc nào.
4. Chờ GitHub Pages build xong (thường 15–60 giây; theo dõi bằng `gh api repos/kimquan2005-a11y/kimquan2005-a11y.github.io/pages/builds` nếu có `gh`/đã đăng nhập; trạng thái `built`), rồi kiểm tra lại URL công khai: HTTP 200 cho 6 trang (gồm `/kho.html`), `/kho/manifest.json`, 7 tệp kho + 3 ảnh xem trước, 404, sitemap/robots, asset (CSS/JS/app mới), console, video Range, tải tệp từ trang kho, Brief Builder, Xưởng thiết kế (sửa + xuất PNG/PDF/PPTX thật), mobile 390 và Lighthouse production. Bằng chứng hiện tại: `docs/evidence/production-check.json` (59/59, `2026-12-21T10:07:01.562Z`), `docs/evidence/lighthouse-production-summary.json` (12/12, `2026-12-21T10:10:02.769Z`) và `docs/evidence/lighthouse-production-studio-recheck.json` (3 lượt mobile studio 90/90/90).
5. Chỉ sửa tài liệu/tests (không đổi `src/`): commit và `git push origin main`; nhánh `gh-pages` giữ nguyên.
   > **Lưu ý kỹ thuật khi push:** lần push đầu có thể bị GitHub trả HTTP 408 nếu gói push lớn (ảnh chụp bằng chứng) đi chậm; thử lại với `git -c http.version=HTTP/1.1 -c http.postBuffer=524288000 push origin main` (đã dùng thực tế cho commit `c753070` và lần push `main` ngày 2026-12-21).

**Rollback:** đưa nhánh `gh-pages` về commit tốt trước đó (`git -C $wt revert 11dc106` hoặc `git push --force-with-lease origin 9942351:gh-pages` sau khi xác nhận) — lịch sử `main` vẫn giữ nguyên. Không cần thao tác này ở hiện tại.

**Tài khoản & chi phí:** cần tài khoản GitHub của chủ dự án (`kimquan2005-a11y`) đã đăng nhập qua `gh auth login --web --hostname github.com --git-protocol https` + `gh auth setup-git`; repo công khai + GitHub Pages miễn phí **0 ₫**, tên miền mặc định `*.github.io`. Không có credential nào trong repo. Muốn dùng nút “Đưa lên kho (công khai)” trong Xưởng thiết kế, chủ repo tự tạo **fine-grained PAT** (Contents: Read and write trên đúng repo này) và dán vào hộp thoại kết nối — token chỉ nằm trong `localStorage` của trình duyệt đó, có thể thu hồi/ngắt kết nối bất cứ lúc nào.

**Nền tảng khác (nếu sau này muốn):** Cloudflare Pages / Vercel cũng deploy được `dist/` (build command `npm run build`, output `dist`, biến `SITE_URL`) — cần đăng nhập thêm nền tảng tương ứng; cho phép header tùy chỉnh (CSP, cache) tốt hơn GitHub Pages.

Nếu triển khai lại, nên cân nhắc cấu hình thêm trên hosting/CDN: cache lâu cho asset, `Content-Security-Policy` phù hợp (hiện `serve.mjs` chỉ đặt một số header cơ bản cho local; GitHub Pages không cho đặt CSP tùy chỉnh — xem `docs/security-review.md`).

---

## 7. Hạn chế & điều cần lưu ý

1. **Mobile Performance còn 3 trang cá nhân dưới 90 và dao động:** Lighthouse mobile mới nhất — local trung bình **97** (còn `brief.html` **88** do TBT 464 ms), production trung bình **91** (còn `index` **86**, `quy-trinh` **87** do TBT 520–549 ms). Desktop trung bình **100** cả local lẫn production (`studio` 99); `studio.html` desktop CLS đã giảm còn **0,062** (từ 0,173) và mobile production chạy lại 3 lượt đều **90** / CLS 0. Nguyên nhân là TBT trên CPU throttle 4× (layout lần đầu + nạp module/font/canvas) và dao động giữa các lần đo; Accessibility/Best Practices/SEO vẫn 100 cả 24 lượt. Các số 73–78/85 của `studio.html` là kết quả cũ trước đợt tối ưu. Hướng tối ưu ở `docs/optimization-report.md` mục 6.
2. **Chưa có thông tin liên hệ thật** (email/số điện thoại/địa chỉ) nên website không có form gửi mail hay thông tin liên hệ; Brief Builder chỉ tạo brief để người dùng tự sao chép/tải và gửi qua kênh của mình.
3. **Dùng tên miền mặc định GitHub Pages** (`kimquan2005-a11y.github.io`); chưa có tên miền riêng. Muốn tên miền riêng cần mua và cấu hình Custom domain (phát sinh chi phí) — khi đó đổi `SITE_URL` và build/deploy lại.
4. **Chỉ kiểm chứng trên Chrome 159 (Windows)** — chưa test thật Firefox, Safari, Edge hay thiết bị di động vật lý. Đã kiểm tra responsive 320/375/768/1024/1440px, reduced-motion, không-JS bằng Playwright.
5. **Xuất tệp trong Xưởng thiết kế:** PDF là ảnh raster JPEG (không chọn được vector/CMYK); PPTX được kiểm cấu trúc OOXML, số slide, shape/text gốc và ghi chú bằng cách đọc lại gói ZIP/XML (kể cả bộ validator zero-dependency `scripts/validate-pptx.mjs` và 14 test công cụ) — **chưa mở thử trong Microsoft PowerPoint / LibreOffice / WPS** vì máy không có các phần mềm này; font trong PPTX dùng bộ thay thế Georgia / Arial / Consolas. Dữ liệu dự án chỉ lưu trong `localStorage` của trình duyệt đang dùng (tối đa 40 dự án), không đồng bộ thiết bị và có thể mất nếu người dùng xóa dữ liệu trình duyệt.
6. **Nội dung mẫu là hư cấu** — Trà Mây, nhân vật Nguyễn Minh Anh, giá 480.000đ và số liệu thị trường chỉ để minh hoạ; ảnh CC0 không phải ảnh sản phẩm thật. Không được dùng như case study khách hàng thật.
7. **Phạm vi kiểm thử chức năng:** bộ 104 kiểm tra (gồm K1–K13 cho Kho và luồng đưa tệp lên kho) + 14 E2E + 40 lượt axe + 14 test công cụ PPTX (`npm run test:pptx`) chạy trên Chrome hệ thống; không có backend để kiểm thử bảo mật phía server (không tồn tại). `serve.mjs` chỉ dành cho dev/preview, không phải cấu hình production.
8. **Số liệu QA của xưởng (31 + 17 kiểm tra)** được trích từ báo cáo QA thật của dự án mẫu Trà Mây; 2 cảnh báo liên quan việc máy không có Microsoft PowerPoint desktop để kiểm tra phát animation — đã công bố nguyên văn trên trang Quy trình.
9. **Không có phân tích người dùng/analytics** vì không thu thập dữ liệu; số liệu hiệu năng là Lighthouse local + production, không phải RUM. GitHub Pages không cho đặt CSP tùy chỉnh và cache asset chỉ `max-age=600`.
10. **Hạn chế của axe:** một số node `color-contrast` trên canvas preview của studio (và ảnh xem trước trong Kho) được axe để ở trạng thái “cần xem tay” (axe không phân tích pixel ảnh/canvas); màu chữ trên canvas do ứng dụng tự chọn theo bảng màu có kiểm tương phản, nhưng chưa có công cụ đo pixel tự động.
11. **Kho sản phẩm & đưa tệp lên kho:** mọi tệp trong kho là **công khai** (repo công khai + lịch sử Git; gỡ khỏi manifest không xóa được lịch sử). Nút “Đưa lên kho (công khai)” cần **fine-grained PAT của chính chủ repo** (Contents: Read and write trên đúng repo này) — website không có token dùng chung/OAuth; token chỉ nằm trong `localStorage` (`ags.kho.token.v1`) và có thể ngắt kết nối/thu hồi. Đường **ghi** qua GitHub API mới được kiểm thử bằng mock API trong trình duyệt/Node (K9–K13); đường **đọc** + CORS preflight đã đối chiếu trên GitHub API thật; **chưa chạy một lần ghi thật nào bằng PAT** (cần người dùng tự tạo token và bấm thử). Manifest đọc qua Contents API giới hạn 1 MB (hiện 3.756 byte).
12. **Canva MCP làm mất animation OOXML khi export `.pptx`:** đã xác nhận trên Canva export thật (2 slide/1 slide đều 0 `p:timing`/0 `p:transition`). Bộ công cụ hậu xử lý `scripts/pptx-animation-postprocess.mjs` (trích plan từ deck nguồn → chèn lại animation lên bản Canva export, khớp shape theo tên/chữ/bbox, báo `unmatched` trung thực) đã kiểm 14/14 test và round-trip trên deck thật; **chưa có vòng export mới trực tiếp từ Canva MCP** (Canva MCP là công cụ phía agent/người dùng, không tích hợp trong repo) và **chưa phát thử animation trong PowerPoint desktop/LibreOffice** do máy không cài — chỉ xác minh cấu trúc OOXML/ZIP/XML. Xem `docs/pptx-tools.md`.
13. **Kiểm tra PPTX tự động chỉ ở mức cấu trúc:** `scripts/validate-pptx.mjs` kiểm ZIP/CRC, OPC, content types, relationships, XML well-formed, shape id, thứ tự schema, timing/transition/bldLst. Cảnh báo mặc định (không fail) gồm Override mồ côi do PptxGenJS 4.0.1 sinh `slideMaster2..5` (PowerPoint bỏ qua được; `--strict` sẽ fail), thiếu entry `bldLst` (tuỳ chọn theo OOXML) và slide mồ côi. Không thể tự động xác minh hiển thị/font thay thế/chuyển động thực tế — cần mở bằng PowerPoint desktop hoặc LibreOffice Impress; xem danh sách `VERIFIED_AUTOMATICALLY` / `REQUIRES_MANUAL_DESKTOP_CHECK` trong báo cáo JSON.

---

## 8. Chi phí & tài nguyên

- **Chi phí tiền mặt:** 0 ₫ (chỉ dùng công cụ mã nguồn mở/miễn phí đã cài + GitHub Pages miễn phí; không mua tên miền, không dùng dịch vụ trả phí, không gọi API ngoài khi chạy website — trừ khi người dùng chủ động bấm đưa tệp lên Kho bằng token của chính họ).
- **Tài khoản/dịch vụ ngoài:** tài khoản GitHub của chủ dự án (`kimquan2005-a11y`) được dùng sau khi người dùng tự xác thực thiết bị qua `gh` CLI portable; token lưu trong OS keyring, không nằm trong repo. Không dùng tài khoản hosting nào khác.
- **Dữ liệu:** brief và dự án của người dùng chỉ nằm trong `localStorage` trình duyệt của họ; website không có analytics và không tự động gửi dữ liệu đi đâu. Ngoại lệ duy nhất do người dùng chủ động: bấm “Kiểm tra & lưu token” (chỉ kiểm tra quyền, không tải tệp) hoặc “Đưa lên kho (công khai)” sẽ gọi GitHub REST API bằng token fine-grained của chính họ và công khai tệp đã chọn trong repo. Token lưu `localStorage` khóa `ags.kho.token.v1`; không có token nào trong repo/tài liệu.

---

## 9. Tài liệu liên quan

- `BRIEF.md` — yêu cầu, phạm vi đã duyệt, trạng thái R1–R14.
- `HANDOFF.md` — báo cáo bàn giao cuối theo mẫu studio.
- `docs/architecture.md`, `docs/design-plan.md` — kiến trúc và thiết kế.
- `docs/test-report.md`, `docs/optimization-report.md`, `docs/pptx-tools.md`, `docs/design-review.md`, `docs/security-review.md` — báo cáo chuyên môn.
- `docs/evidence/` — toàn bộ bằng chứng đo thật (JSON, Lighthouse, ảnh chụp).
