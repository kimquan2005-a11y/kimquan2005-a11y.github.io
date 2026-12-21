# Kiến trúc — Website AI Graphic Studio

## 1. Quyết định kiến trúc

**Static multi-page site + ứng dụng client-side, không backend, không framework runtime.** Lý do:

- Các trang giới thiệu, hồ sơ mẫu, quy trình và lập brief chủ yếu là nội dung tĩnh; không cần CMS hay database.
- **Xưởng thiết kế** (`studio.html`) là ứng dụng web thật chạy hoàn toàn trong trình duyệt: dữ liệu dự án nằm trong `localStorage` (`ags.studio.v1`), dựng hình bằng canvas 2D, xuất PNG/PDF/PPTX bằng thư viện JavaScript đã vendor sẵn — không upload, không cần server.
- **Kho sản phẩm** (`kho.html`) là trang tĩnh đọc `kho/manifest.json` (JSON công khai nằm cạnh website) để liệt kê 7 tệp mẫu thật (PNG/PDF/PPTX) + 3 ảnh xem trước, cho lọc theo loại và tải trực tiếp — không backend, không database. **Đưa tệp lên kho** là tùy chọn trong Xưởng thiết kế: người dùng dán personal access token fine-grained của chính mình (chỉ lưu `localStorage` khóa `ags.kho.token.v1`, không vào repo/mã nguồn); trình duyệt gọi trực tiếp GitHub REST API (Git Data API) để ghi `kho/…` lên nhánh `gh-pages` (bản công khai) và `src/kho/…` lên nhánh `main` (nguồn giữ qua các lần deploy lại), mỗi tệp là một commit không force.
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
│  ├─ pptx-tools.md               # validator cấu trúc PPTX + hậu xử lý animation OOXML (zero-dependency)
│  └─ evidence/                   # test/e2e/a11y/lighthouse/npm-audit/pptx JSON + log + ảnh chụp
├─ scripts/
│  ├─ build.mjs                   # src → dist, kiểm tra asset/link nội bộ, canonical/sitemap khi có SITE_URL
│  ├─ serve.mjs                   # static server zero-dependency (dev/preview)
│  ├─ lighthouse.mjs              # đo 6 trang × mobile/desktop, ghi evidence
│  ├─ capture-evidence.mjs        # chụp 26 ảnh nền bằng chứng bằng Playwright (gồm trang kho)
│  ├─ optimize-images.mjs         # tạo WebP từ đầu ra thật của AI-GRAPHIC-STUDIO
│  ├─ make-og.mjs, og-template.html # render og-cover.jpg 1200×630
│  ├─ validate-pptx.mjs           # CLI kiểm tra ZIP/OPC/XML/animation của tệp .pptx
│  ├─ pptx-animation-postprocess.mjs # CLI extract / patch / inspect animation OOXML
│  └─ lib/{ooxml,pptx-animations,pptx-validate}.mjs # ZIP+XML parser, catalog effect, validator (Node built-in)
├─ src/
│  ├─ index.html                  # Trang chủ
│  ├─ mau.html                    # Hồ sơ mẫu + bộ lọc + dialog + video lazy
│  ├─ quy-trinh.html              # Quy trình, kiểm chứng, giới hạn
│  ├─ brief.html                  # Brief Builder
│  ├─ kho.html                    # Kho sản phẩm: lọc & tải tệp công khai từ manifest
│  ├─ studio.html                 # Xưởng thiết kế (ứng dụng client-side + panel đưa tệp lên kho)
│  ├─ 404.html
│  ├─ robots.txt
│  ├─ kho/                        # Dữ liệu công khai của kho (nguồn trên main, copy vào dist/kho)
│  │  ├─ manifest.json            # 7 tệp mẫu (version 1) + nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”
│  │  ├─ files/                   # 7 tệp thật: poster PNG+PDF, infographic PNG+PDF, slides PNG+PDF+PPTX
│  │  └─ thumbs/                  # 3 ảnh xem trước JPEG 560px
│  └─ assets/
│     ├─ css/styles.css           # Design system trang tĩnh + responsive + reduced-motion + print
│     ├─ css/kho.css              # Giao diện Kho sản phẩm (lưới thẻ, bộ lọc, trạng thái lỗi)
│     ├─ css/studio.css           # Giao diện Xưởng thiết kế + panel/hộp thoại kết nối GitHub
│     ├─ js/main.js               # nav mobile, scroll reveal, tabs, marquee pause, năm hiện tại
│     ├─ js/gallery.js            # lọc + dialog chi tiết + video lazy (mau.html)
│     ├─ js/brief.js              # form, preview, localStorage, copy/download
│     ├─ js/kho.js                # đọc kho/manifest.json, vẽ thẻ bằng DOM API, lọc, lỗi + thử lại
│     ├─ js/studio/               # app.js, store.js, schema.js, scenes.js, render.js, views.js, exporters.js, kho.js
│     ├─ vendor/                  # pptxgen.bundle.js (4.0.1), jspdf.umd.min.js (4.2.1) — nạp lazy
│     ├─ fonts/                   # 12 WOFF2 OFL (233.980 byte) + 2 giấy phép (bỏ 9 tệp / 142.476 byte không dùng)
│     ├─ img/                     # 23 WebP + og-cover.jpg + favicon/icon
│     ├─ video/motion-tra-may-1080p.mp4
│     └─ site.webmanifest
├─ tests/
│  ├─ run-tests.mjs               # 104 kiểm tra (G, A–I, J1–J15 studio, K1–K13 kho/upload)
│  ├─ pptx-tools.test.mjs         # 14 test công cụ PPTX (validator, round-trip animation OOXML, âm tính, CLI)
│  ├─ a11y-check.mjs              # 40 lượt quét axe-core
│  ├─ helpers.mjs                 # startServer, scrollThrough, assert...
│  └─ e2e/studio.spec.mjs         # 14 Playwright Test
├─ dist/                          # kết quả build tĩnh (80 tệp / 11.648.444 B không SITE_URL; 81 tệp / 11.650.815 B có SITE_URL; không commit)
└─ node_modules/                  # dependency dev (không đưa lên hosting)
```

## 3. Luồng dữ liệu & tính năng

### 3.1. Điều hướng
`index.html` (mặc định) ↔ `mau.html` ↔ `quy-trinh.html` ↔ `brief.html` ↔ `kho.html` ↔ `studio.html`; `404.html` cho đường dẫn sai. Header/footer nhất quán (6 link điều hướng + CTA); `aria-current="page"` đặt đúng trang; menu desktop gập thành nút menu dưới 1280px (`matchMedia('(min-width: 1280px)')` + `@media (max-width: 1279px)`), bấm mở panel toàn màn hình (khóa cuộn, Esc đóng, bẫy focus, trả focus về nút mở). Khi JavaScript tắt, CSS fallback `html:not(.js)` giữ menu mobile dạng danh sách tĩnh.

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
| `kho.js` | Client Kho: kiểm tra định dạng/kiểm tra token GitHub (`checkToken`: `GET /repos/{repo}` với `permissions.push` + `GET /user`), `uploadExportToKho` ghi Git Data API (`blob → tree → commit → PATCH ref force=false`) lên `gh-pages` (`kho/…`) và `main` (`src/kho/…`), gộp `manifest.json`, thử lại tối đa 2 lần khi non-fast-forward, phân loại lỗi tiếng Việt; mọi hàm nhận `fetchImpl` để test không cần mạng và không đụng DOM/`localStorage` |
| `app.js` | Điều khiển: boot, bàn làm việc (tạo/đổi tên/nhân bản/xóa 2 bước/lọc), mở trình biên tập, sửa trường, đổi theme, quản lý slide, autosave debounce 450 ms + flush `pagehide`/`visibilitychange`, xuất tệp và thông báo trạng thái; panel “Kho sản phẩm”, hộp thoại kết nối GitHub (`<dialog>`), lưu/xóa token fine-grained trong `localStorage` khóa `ags.kho.token.v1`, đưa tệp đã xuất + ảnh xem trước (JPEG 560px) lên kho, thông báo tiến trình/lỗi/lỗi một phần, kích hoạt nút “Đưa lên kho” theo loại tệp đã xuất gần nhất |

**Dữ liệu & giới hạn:**
- Mỗi dự án luôn có 3 khối dữ liệu `poster`, `infographic`, `slides`; giao diện chỉ hiện khối theo `type` đang chọn. Dự án bài trình bày mới có sẵn 3 slide khởi tạo (Bìa / Nội dung chính / Kết thúc).
- Kiểu: Poster 1080×1350 (4:5), Infographic 1080×1620 (2:3), Bài trình bày 16:9 (1920×1080). 5 kiểu slide: `cover`, `points`, `stats`, `quote`, `closing`; mỗi slide có ghi chú diễn giả.
- 4 theme: `paper`, `pine`, `clay`, `ink`. Tối đa 40 dự án; tên tối đa 60 ký tự; có kiểm tra trùng tên khi tạo/nhân bản (thêm ` 2`, ` 3`…); tên rỗng quay về “Poster chưa đặt tên”…
- Dữ liệu chỉ trong trình duyệt đang dùng; không đồng bộ giữa thiết bị; xóa dữ liệu trình duyệt sẽ mất dự án.

**Xuất tệp:**
- **PNG:** canvas đúng kích thước gốc (poster 1080×1350, infographic 1080×1620, mỗi slide 1920×1080), tải về qua `Blob` + `URL.createObjectURL`.
- **PDF:** jsPDF 4.2.1 nạp động khi bấm xuất; mỗi trang là ảnh JPEG chất lượng 0.92 (raster, không vector/CMYK); poster 1 trang 540×675 pt, infographic 1 trang 540×810 pt, bài trình bày 1 trang/slide 960×540 pt.
- **PPTX:** chỉ hiện nút với bài trình bày; PptxGenJS 4.0.1 nạp động; mỗi slide gồm shape/text gốc biên tập được (không nhúng ảnh), kèm `addNotes`; font thay thế Georgia/Arial/Consolas. Thư viện luôn ghi một entry thư mục rỗng `ppt/media/` trong zip — đã kiểm chứng không có tệp media nào bên trong.
- **Kiểm chứng PPTX:** đã kiểm cấu trúc ZIP/CRC/OPC/XML, số slide, shape/text, ghi chú, không media nhúng bằng `scripts/validate-pptx.mjs` và bộ 14 test công cụ (zero-dependency, Node built-in `node:zlib` + parser XML riêng). **Chưa mở/phát thử trong Microsoft PowerPoint / LibreOffice / WPS** (máy không cài); validator chỉ xác minh cấu trúc, không xác minh hiển thị/font/animation thực tế. Chưa thử in PDF thực tế.

**Hiệu năng boot:** `app.js` chờ `ensureFonts()` rồi mới dựng scene/thumbnail (tránh đo chữ bằng font dự phòng); sau khi vẽ xong toàn bộ thumbnail bàn làm việc mới đặt `document.documentElement.dataset.studioReady = '1'` (test và ảnh chụp chờ cờ này). Trên mobile CPU 4×, chi phí style/layout lần đầu và boot là phần lớn TBT — xem `docs/optimization-report.md`.

### 3.6. Kho sản phẩm (`kho.html`) & đưa tệp lên kho

**Dữ liệu kho (công khai):** `src/kho/` (copy sang `dist/kho/` khi build, cũng nằm trên nhánh `main` và `gh-pages` công khai):

```json
{
  "version": 1,
  "updatedAt": "2026-12-20T11:53:42.202Z",
  "items": [
    {
      "id": "mau-poster-png", "title": "Trà Mây — Poster ra mắt", "project": "Trà Mây — Poster ra mắt",
      "type": "poster", "format": "PNG", "file": "files/tra-may-poster-ra-mat-poster.png",
      "thumb": "thumbs/tra-may-poster-ra-mat.jpg", "bytes": 202376, "width": 1080, "height": 1350,
      "pages": 1, "createdAt": "2026-12-20", "sample": true,
      "note": "Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0"
    }
  ]
}
```

- 7 mục mẫu: poster (PNG, PDF), infographic (PNG, PDF), bài trình bày 5 slide (PNG slide 01, PDF, PPTX); 3 ảnh xem trước JPEG. Tổng 7 tệp 1.715.329 byte (~1,72 MB).
- `src/assets/js/kho.js` (IIFE, không module): `fetch('kho/manifest.json', {cache:'no-store'})` → kiểm tra cấu trúc/whitelist (id, type, format, đường dẫn `files/…`/`thumbs/…` không `..`, số byte/kích thước) → dựng thẻ bằng DOM API + `textContent` (không `innerHTML`); ảnh `loading="lazy"` kèm `width`/`height`/`alt`; nút tải là `<a download href="kho/files/…">`; 4 bộ lọc `[data-filter]` + `aria-pressed`, bộ đếm `Hiển thị N / 7 tệp`; lỗi tải/sai cấu trúc hiện `#kho-error` + nút “Thử tải lại”; đặt `document.documentElement.dataset.khoReady = '1'` và `dataset.khoCount`; phát sự kiện `kho:rendered`.
- Ghi chú công khai trên trang: mọi tệp trong kho là công khai; các mục mẫu đều ghi “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”.

**Luồng đưa tệp lên kho (trong `studio.html`, tùy chọn — cần token của chính người dùng):**

1. Người dùng xuất một tệp (PNG/PDF/PPTX) trong trình biên tập → nút “Đưa lên kho (công khai)” bật, gợi ý nêu rõ tên tệp/dung lượng và việc tệp sẽ công khai.
2. Chưa có token → mở `<dialog id="kho-dialog">` hướng dẫn tạo **fine-grained PAT** (`github.com/settings/tokens?type=beta`, Only select repositories → repo này, Repository permissions → Contents: Read and write). Token chỉ nhận `github_pat_…` (hoặc classic `ghp_…`), chỉ lưu `localStorage` khóa `ags.kho.token.v1` sau khi kiểm tra thành công, không bao giờ hiện lại trong DOM hay thông báo lỗi.
3. “Kiểm tra & lưu” → `checkToken()`: `GET /repos/{repo}` (đòi `permissions.push === true`) + `GET /user` (lấy login; lỗi khác 401 không chặn).
4. “Đưa lên kho (công khai)” → với mỗi nhánh trong `KHO_BRANCHES` (`gh-pages` tiền tố `kho/`, `main` tiền tố `src/kho/`): `GET git/ref/heads/{branch}` → `GET git/commits/{sha}` (tree gốc) → `GET contents/{prefix}manifest.json?ref={branch}` (404 = kho trống; nội dung base64 giải mã, JSON hỏng/sai cấu trúc → dừng để không ghi đè) → gộp mục mới vào đầu `items` (thay mục trùng `id`/`file`) → `POST git/blobs` (tệp, ảnh xem trước JPEG 560px, manifest text) → `POST git/trees` với `base_tree` → `POST git/commits` (parents `[refSha]`) → `PATCH git/refs/heads/{branch}` với `force:false`. Non-fast-forward (409/422) thử lại tối đa 2 lần; lỗi sau khi đã ghi nhánh đầu → `KhoError('partial')` kèm `.partial` (commit đã xong, nhánh lỗi, URL) và thông báo bảo người dùng bấm lại (an toàn khi lặp).
5. Chờ GitHub Pages: `HEAD https://<site>/kho/files/<filename>?v=<ts>` tối đa 20 lần × 3 s (có thể tắt `waitForLive`), trả `{ok, repo, filename, entry, thumbUploaded, liveUrl, manifestUrl, liveReady, liveStatus, commits}`; tiến trình báo qua `onProgress(phase, branch)` (`encode/ref/manifest/blobs/tree/ref-update/retry/wait/done`).
6. Lỗi được phân loại tiếng Việt (`classifyKhoError`): 401 token sai/hết hạn/thu hồi, 403 thiếu quyền, 404 repo/nhánh, 429/403 rate limit, 5xx, lỗi mạng; thông báo không bao giờ chứa token. Token sai/hết hạn không bị xóa âm thầm — panel “Quản lý kết nối…” để thay hoặc ngắt kết nối (xóa `localStorage`).
7. Token nằm trong `localStorage` cùng origin → cùng giới hạn như nháp brief/dự án: không nhúng script bên thứ ba (không CSP tùy chỉnh trên GitHub Pages), nên ngắt kết nối/xóa token sau khi dùng xong trên máy chung; token chỉ có quyền với 1 repo này.

> Ghi chú kiểm chứng: luồng trình duyệt được kiểm thử thật bằng Playwright với GitHub API được giả lập (K12, K13: cả nhánh thành công, non-fast-forward, partial, 401 khi PATCH, thiếu mạng, poll live); các endpoint đọc và CORS preflight đã được đối chiếu trên GitHub API thật. Thao tác ghi thật bằng fine-grained PAT do người dùng tự thực hiện lần đầu trong trình duyệt (xem `docs/test-report.md` mục 8).

### 3.7. Build & kiểm tra
`scripts/build.mjs`:
1. Xóa/tạo `dist/`, copy toàn bộ `src/` (gồm `src/kho/`).
2. Quét tất cả `.html`: kiểm tra `href`/`src` nội bộ trỏ tới tệp tồn tại trong `dist/` (bỏ qua `#`, `mailto:`, `http(s):`), báo lỗi nếu thiếu.
3. Nếu có env `SITE_URL`: chèn `<link rel="canonical">`, `og:url`, đổi `og:image` thành URL tuyệt đối cho 6 trang nội dung (không gồm 404), sinh `sitemap.xml` 6 URL và thêm `Sitemap:` vào `robots.txt`; URL sai bị từ chối (exit 1).
4. In kích thước output, cảnh báo tệp lớn.

`scripts/serve.mjs`: HTTP server tĩnh zero-dependency, MIME type đúng, hỗ trợ Range request (video), `/` → `index.html`, đường dẫn không đuôi → `.html`, 404 → `404.html`, header bảo mật cơ bản (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, `Permissions-Policy`), `Cache-Control: no-store` cho dev. Không dùng cho production.

### 3.8. Công cụ PPTX zero-dependency (`scripts/lib/`, `docs/pptx-tools.md`)

- **Phân định trách nhiệm:** Canva MCP (hoặc PptxGenJS trong Xưởng thiết kế) tạo nội dung/bố cục và export `.pptx`; các script này chỉ xử lý lớp animation OOXML + kiểm tra cấu trúc, không gọi mạng, không cần token, không sửa nội dung/bố cục, không đụng `AI-GRAPHIC-STUDIO`.
- **Validator (`validate-pptx.mjs`):** kiểm toàn vẹn ZIP (CRC32, entry trùng/traversal/encrypted/ZIP64), part OPC bắt buộc, XML well-formed (từ chối DOCTYPE/ENTITY), content types/relationships, `p:sldSz`/`p:sldIdLst`, shape id duy nhất, thứ tự schema `p:sld`/`p:timing`, `cTn`/`spTgt`/`bldLst`, hỗ trợ `--require-animation`, `--strict`, `--json`. Cảnh báo mặc định (không fail): Override mồ côi `slideMaster2..5` do PptxGenJS 4.0.1, effect thiếu entry `bldLst` (tuỳ chọn OOXML), slide mồ côi.
- **Hậu xử lý animation (`pptx-animation-postprocess.mjs`):** `extract` plan từ deck nguồn (`ai-graphic-studio.canva-ooxml-plan/1`, fingerprint shape theo tên/chữ/bbox), `patch` chèn lại `p:transition` + `p:timing` vào deck đích (khớp shape theo tên → `text_exact` → `text_fuzzy` → `bbox_iou`, báo `unmatched_effects`/`skipped_plan_slides`), `inspect` xem nhanh. Báo cáo tách `ok` (cấu trúc hợp lệ) khỏi `complete` (phủ đủ animation). Chỉ entry slide thay đổi bị nén lại, entry khác raw-copy.
- **Bằng chứng:** `npm.cmd run test:pptx` 14/14 pass (`docs/evidence/pptx-tools-test.log`); `validate:pptx` trên PPTX mẫu Kho `ok: true`, 17 check (16 pass, 1 cảnh báo Override mồ côi, 0 lỗi) (`docs/evidence/pptx-validation-kho.json`, `generated_at 2026-12-21T09:52:02.293Z`). **Chưa có vòng export trực tiếp qua Canva MCP** (không có công cụ Canva trong môi trường) và **chưa phát thử animation trong PowerPoint desktop/LibreOffice** — chỉ xác minh OOXML/ZIP/XML.

## 4. Nội dung & nguồn dữ liệu

| Dữ liệu | Nguồn | Ghi chú |
|---|---|---|
| Ảnh mẫu (WebP) | `AI-GRAPHIC-STUDIO/projects/tra-may-campaign/exports/*`, `.../tra-may-motion/work/previews/*` | Tối ưu bằng `sharp`, không sửa nguồn; `docs/evidence/image-optimization.json` |
| Video motion 1080p | `AI-GRAPHIC-STUDIO/exports/tra-may-motion/tra-may-motion-1080p.mp4` | Bản sao y nguyên 5 610 798 B |
| Font | `AI-GRAPHIC-STUDIO/typography/fonts` (Be Vietnam Pro, Playfair Display) | SIL OFL 1.1; bản web dùng WOFF2 (**12 tệp, 233.980 byte**) + 2 giấy phép (chỉ giữ Be Vietnam Pro 400/600 normal + Playfair Display variable normal/italic; bỏ 9 tệp / 142.476 byte không dùng) |
| Số liệu QA | `qa-report.json` của 2 dự án mẫu | Trích đúng ngày/giờ/số liệu; ghi “lần kiểm chứng gần nhất” |
| Credit ảnh CC0 | `projects/tra-may-campaign/assets/credits.json` | Ghi trong modal + mục ghi công ở `mau.html` |
| Brief Builder | Người dùng nhập | Chỉ lưu `localStorage` (`ags.brief.v1`), không gửi mạng |
| Xưởng thiết kế | Người dùng nhập + 3 dự án mẫu Trà Mây | Lưu `localStorage` (`ags.studio.v1`); dữ liệu mẫu có nhãn hư cấu/CC0 |
| Kho sản phẩm (`src/kho/`) | 7 tệp xuất thật từ 3 dự án mẫu Trà Mây + 3 ảnh xem trước JPEG 560px | `manifest.json` khai báo `sample: true`, `note: “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”`; tệp công khai |
| Tệp người dùng đưa lên kho | Người dùng tự xuất trong Xưởng thiết kế rồi bấm “Đưa lên kho (công khai)” (cần fine-grained PAT của chính họ) | Ghi vào repo công khai qua GitHub API: `kho/…` (`gh-pages`) và `src/kho/…` (`main`); `sample: false`; token chỉ trong `localStorage` (`ags.kho.token.v1`) |

## 5. Bảo mật & quyền riêng tư

- Không có backend, không thu thập dữ liệu, không cookie, không analytics, không tài nguyên bên thứ ba (font/JS/ảnh/thư viện vendor đều self-host).
- Brief và dự án Xưởng thiết kế chỉ nằm trong `localStorage` trình duyệt người dùng; không truyền qua mạng.
- **Kho sản phẩm & đưa tệp lên kho:** `kho/manifest.json`, 7 tệp mẫu và 3 ảnh xem trước là nội dung công khai (repo công khai, trang tĩnh). Trang `kho.html` không gọi API bên thứ ba — chỉ `fetch` tệp tĩnh cùng origin. Mạng ra ngoài duy nhất là khi người dùng chủ động bấm “Kiểm tra & lưu”/“Đưa lên kho” trong Xưởng thiết kế: gọi `https://api.github.com` bằng `Authorization: Bearer <token>` (token không vào URL, không vào thân request, không ghi log), sau đó `HEAD` lên URL công khai của tệp để chờ Pages xuất bản. Token chỉ lưu `localStorage` khóa `ags.kho.token.v1` sau khi kiểm tra thành công; không có token trong source/repo/bằng chứng. Tệp đưa lên kho là công khai vĩnh viễn trong lịch sử repo (kể cả khi gỡ khỏi manifest) — UI cảnh báo rõ trước khi kết nối.
- Không dùng `eval`/`new Function`/`innerHTML` với dữ liệu người dùng; preview/editor dựng bằng DOM API + `textContent`; URL tải về tạo bằng `Blob` + `URL.createObjectURL` và thu hồi sau khi dùng.
- `localStorage` được đọc qua `JSON.parse` có `try/catch`, chuẩn hoá/giới hạn kiểu & độ dài trước khi dùng; dữ liệu hỏng hoặc storage bị chặn không làm sập ứng dụng.
- Thư viện vendor (`pptxgen.bundle.js`, `jspdf.umd.min.js`) là bản sao cố định trong `src/assets/vendor/`, không gọi mạng, chỉ nạp khi người dùng bấm xuất tệp.
- Header bảo mật từ server local; khi deploy tĩnh cần cấu hình thêm headers tại nền tảng (ghi trong README/security-review).
- `.gitignore` chặn `node_modules/`, `dist/`, log, `.env*`, artifact test.

## 6. Triển khai & rollback

- **Build:** `npm ci && npm run build` → thư mục `dist/` (**80 tệp, 11.648.444 byte** khi không đặt `SITE_URL`, không sinh `sitemap.xml`; **81 tệp, 11.650.815 byte** ở bản deploy có `SITE_URL`, gồm `sitemap.xml` 947 byte, `kho/`).
- **Trạng thái hiện tại (2026-12-21):** repo công khai `https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io` — nhánh `main` chứa source + tests + bộ công cụ PPTX + tài liệu + bằng chứng (commit chốt 2026-12-21, tiếp sau `f6de764`); nhánh `gh-pages` chứa bản build tĩnh của `dist/` (build với `SITE_URL=https://kimquan2005-a11y.github.io`, kèm `.nojekyll`; commit `11dc106`, **82 tệp theo dõi**) và đang được **GitHub Pages** phục vụ tại **https://kimquan2005-a11y.github.io/** (HTTPS bắt buộc, gzip + CDN, `Cache-Control: max-age=600`). Không có `dist/`/`node_modules/` trên `main`. Chi tiết lệnh deploy/rollback: `HANDOFF.md` mục 8.
- **Build bản deploy:** `$env:SITE_URL = "https://kimquan2005-a11y.github.io"; npm.cmd run build` → `dist/` có `canonical`, `og:url`, `og:image` tuyệt đối, `sitemap.xml` 6 URL, `robots.txt` dòng `Sitemap:` (**81 tệp** trong `dist/` + `.nojekyll` = **82 tệp** trong worktree `gh-pages`).
- **GitHub Pages:** dùng repo `<tài-khoản>.github.io` phục vụ ở gốc tên miền nên đường dẫn gốc `/...` trong `dist/404.html` hoạt động không cần base path; nếu chuyển sang project page dưới thư mục con phải xử lý base path trước. **Lưu ý deploy lại:** nếu deploy đè toàn bộ `gh-pages` từ `dist/`, các tệp người dùng đã đưa lên kho chỉ nằm trên `gh-pages` sẽ mất cho tới khi chạy lại lệnh đồng bộ từ `main`/`src/kho/` (xem `HANDOFF.md` mục 8). Vì vậy luồng đưa tệp lên kho ghi **cả** `gh-pages/kho/…` (bản đang chạy) **và** `main/src/kho/…` (nguồn giữ lâu dài).
- **Cloudflare Pages / Vercel (phương án thay thế):** build command `npm run build`, output `dist`; đặt `SITE_URL` để sinh canonical/sitemap; cho phép CSP/cache header tùy chỉnh.
- **Rollback:** nhánh `gh-pages` giữ lịch sử commit — `git revert 11dc106` hoặc push lại commit tốt `9942351` để GitHub Pages build lại; lịch sử `main` giữ nguyên.
- **Kiểm chứng sau deploy:** `docs/evidence/production-check.json` (59/59 đạt, `executedAt 2026-12-21T10:07:01.562Z`), `docs/evidence/lighthouse-production-summary.json` (12/12 lượt, `executedAt 2026-12-21T10:10:02.769Z`: mobile TB 91, desktop TB 100, A11y/BP/SEO 100 cả 12 lượt) và `docs/evidence/lighthouse-production-studio-recheck.json` (3 lượt mobile `studio.html`: 90/90/90, CLS 0).

## 7. Rủi ro còn lại

- **Đã giải quyết bằng deploy:** URL công khai/domain thật (GitHub Pages `https://kimquan2005-a11y.github.io`) — bản deploy đã build với `SITE_URL` nên có canonical/OG URL tuyệt đối/sitemap; Lighthouse đã đo cả local lẫn production.
- Chưa có CSP tùy chỉnh/cache dài hạn trên GitHub Pages (giới hạn nền tảng; cần Cloudflare Pages/Vercel nếu muốn).
- Chưa có thông tin liên hệ thật → không có form gửi đi; CTA dừng ở bước tạo brief để người dùng tự gửi.
- Xưởng thiết kế: PDF là raster JPEG; PPTX đã kiểm cấu trúc OOXML bằng validator zero-dependency + 14 test công cụ nhưng **chưa mở thử/phát animation trong PowerPoint/LibreOffice/WPS**; dữ liệu không đồng bộ thiết bị; giới hạn 40 dự án; TBT mobile còn cao ở 3 trang cá nhân (local `brief` 88, production `index` 86/`quy-trinh` 87 — trung bình mobile 97 local / 91 production, desktop 100; xem optimization-report). Canva MCP chưa có vòng export trực tiếp — post-processor animation chạy standalone trên tệp cục bộ.
- Kho & đưa tệp lên kho: cần personal access token fine-grained do chủ repo tự tạo (không có tài khoản/token dùng chung); token nằm trong `localStorage` (rủi ro nếu nhúng script bên thứ ba — không nhúng); tệp đưa lên là công khai vĩnh viễn trong lịch sử Git; thao tác ghi thật bằng PAT chưa được chạy tự động (đã kiểm chứng đường đọc + CORS trên GitHub API thật, đường ghi qua mock 2 nhánh); manifest đọc qua Contents API giới hạn 1 MB (kho nhỏ, hiện 3.756 byte); nếu hai người ghi cùng lúc, non-fast-forward được thử lại tối đa 2 lần rồi báo lỗi rõ.
- Chỉ kiểm chứng trên Chrome 159 / Windows 11; chưa test Firefox/Safari/Edge thật.
- Hình ảnh/video mẫu thuộc dự án mẫu Trà Mây; khi có dự án khách hàng thật cần thay nội dung gallery + credit tương ứng.
