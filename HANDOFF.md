# HANDOFF — Website AI Graphic Studio

| Trường | Giá trị |
|---|---|
| Dự án / slug | Website AI Graphic Studio — `/` (`ai-graphic-studio`) |
| Ngày bàn giao | `2026-12-21` |
| Người thực hiện | Autonomous Web Development Studio (`web-director`, phối hợp các vai trò kiến trúc / UI-UX / frontend / QA / security / DevOps / SEO theo mô hình trong `AGENTS.md`) |
| Trạng thái tổng | `COMPLETE` — **đã deploy công khai**, đã kiểm thử thật cả local và production (đã tối ưu font còn 12 WOFF2, sửa CLS `studio.html`, thêm bộ công cụ PPTX; còn việc cần người dùng/máy ngoài: một lần ghi thật lên Kho bằng PAT, vòng Canva MCP trực tiếp và mở PowerPoint/LibreOffice để phát animation — xem mục 9) |
| Thư mục source | `D:\khởi nghiệp\web-studio\projects\ai-graphic-studio\` |
| Website công khai | **https://kimquan2005-a11y.github.io/** — Xưởng thiết kế: **https://kimquan2005-a11y.github.io/studio.html** — Kho sản phẩm: **https://kimquan2005-a11y.github.io/kho.html** |
| GitHub repo | **https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io** (công khai) |
| Website local | `http://127.0.0.1:4173/` — Xưởng thiết kế: `http://127.0.0.1:4173/studio.html`, Kho: `http://127.0.0.1:4173/kho.html` (`npm.cmd run preview` sau khi build, hoặc `npm.cmd run dev`) |
| Nhánh / deploy | `main` = source + tests + tài liệu + bằng chứng (commit tối ưu font/CLS + bộ công cụ PPTX ngày 2026-12-21); `gh-pages` = bản build tĩnh của `dist/` + `.nojekyll` (commit deploy `11dc106`, 82 tệp theo dõi; GitHub Pages, HTTPS bắt buộc) |

## 1. Tóm tắt bàn giao

- **Đã làm được:** website tĩnh **6 trang nội dung + 404** (+ `robots.txt`, `sitemap.xml`), tiếng Việt đủ dấu, nhận diện “toà soạn in ấn gặp bản vẽ kỹ thuật” (giấy ấm / mực xanh rêu / đất nung / vàng son; Playfair Display + Be Vietnam Pro self-host WOFF2). Trưng bày 12 mẫu thật từ dự án mẫu Trà Mây (luôn dán nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”), trang Quy trình công bố số liệu QA thật + giới hạn, **Brief Builder** chạy hoàn toàn client-side, **Xưởng thiết kế** (`studio.html`) — ứng dụng web client-side thực sự: quản lý dự án trong `localStorage`, trình biên tập Poster 1080×1350 / Infographic 1080×1620 / Bài trình bày 16:9 (5 bố cục slide, ghi chú diễn giả, 4 theme), **xuất tệp thật PNG / PDF / PPTX** ngay trong trình duyệt (PptxGenJS 4.0.1 + jsPDF 4.2.1 vendored, nạp lazy), và **Kho sản phẩm** (`kho.html`) — trang công khai liệt kê **7 tệp mẫu thật** (poster PNG+PDF, infographic PNG+PDF, bài trình bày PNG+PDF+PPTX; tổng 1.715.329 byte) + 3 ảnh xem trước JPEG 560 px, lọc theo loại, tải trực tiếp; kèm **panel “Kho sản phẩm” + hộp thoại kết nối GitHub** trong Xưởng thiết kế để người dùng (tùy chọn) **đưa tệp đã xuất lên kho công khai** bằng fine-grained PAT của chính họ qua GitHub Git Data API (ghi 2 nhánh `gh-pages` `kho/…` và `main` `src/kho/…`). Font self-host đã rút gọn còn **12 tệp WOFF2 / 233.980 byte** (bỏ 9 tệp / 142.476 byte không dùng), CLS `studio.html` được xử lý bằng ẩn `.studio-shell` theo `visibility` tới khi app mount; kèm **bộ công cụ PPTX zero-dependency** (`scripts/validate-pptx.mjs`, `scripts/pptx-animation-postprocess.mjs`) kiểm cấu trúc ZIP/OPC/XML và trích/chèn lại animation OOXML cho trường hợp Canva MCP export làm mất animation (không đụng nội dung/bố cục, không cần token).
- **Chất lượng đã đo thật (local, 2026-12-21):** bộ kiểm thử `npm test` **104/104 đạt** (294,9 giây, `executedAt 2026-12-21T09:47:42.928Z`); Playwright Test E2E **14/14 passed** (34,8 giây, bắt đầu `2026-12-21T09:48:24.020Z`); axe-core **40/40 lượt 0 vi phạm / 1.722 pass / 0 lỗi chạy** (165,0 giây, `executedAt 2026-12-21T09:51:49.817Z`; còn 401 node “cần xem tay” — không phải vi phạm); công cụ PPTX **14/14 test** (`test:pptx`) và validator trên PPTX mẫu Kho **17 check: 16 pass, 1 cảnh báo, 0 lỗi** (`ok: true`; `generated_at 2026-12-21T09:52:02.293Z`); Lighthouse local **12/12 lượt** (6 trang × mobile/desktop, `executedAt 2026-12-21T10:04:26.149Z`, 127,8 giây): **desktop Performance TB 100**, **mobile TB 97**, Accessibility/Best Practices/SEO **100 cả 12 lượt**; `npm audit` **0 lỗ hổng** trên 152 dependency dev (`2026-12-21T10:15:13.069Z`).
- **Đã deploy & kiểm chứng production thật (cập nhật 2026-12-21):** repo công khai + push `main` + nhánh `gh-pages` commit **`11dc106`** (82 tệp theo dõi = 81 tệp build + `.nojekyll`) + GitHub Pages bật HTTPS bắt buộc. Build với `SITE_URL=https://kimquan2005-a11y.github.io` sinh `canonical`, `og:url`, `og:image` tuyệt đối, `sitemap.xml` **6 URL** (947 byte, gồm `kho.html`), `robots.txt` có dòng `Sitemap:`. **Kiểm tra production 59/59 đạt, 0 lỗi** (`docs/evidence/production-check.json`, `executedAt 2026-12-21T10:07:01.562Z`): 6 trang HTTP 200 + meta/canonical/font/0 tràn ngang/0 lỗi console; `/kho/manifest.json` 200 (7 mục), 7 tệp kho qua HTTP đúng byte/MIME (1.715.329 byte), 3 ảnh xem trước 200; `/kho.html` 7 thẻ + lọc poster còn 2 + tải thật `tra-may-poster-ra-mat-poster.png` đủ 202.376 byte; 404 đúng HTTP 404; sitemap 6 URL; robots; `og-cover.jpg` 200; video Range 206; Xưởng thiết kế mở 3 dự án mẫu + sửa tiêu đề + xuất PNG/PDF/PPTX thật đọc lại đúng cấu trúc; Brief Builder tải `.txt` thật; mobile 390 không tràn ngang/0 lỗi. **Lighthouse production 12/12 lượt** (`docs/evidence/lighthouse-production-summary.json`, `executedAt 2026-12-21T10:10:02.769Z`): desktop Performance **TB 100** (5/6 trang 100, `studio` 99), mobile **TB 91** (`kho` 97, `mau` 92, `brief` 91, `studio` 90, `quy-trinh` 87, `index` 86), Accessibility/Best Practices/SEO **100 cả 12 lượt** (tổng **24/24 lượt** local + production). Chạy lại riêng 3 lượt mobile production cho `studio.html`: **90 / 90 / 90** (`lighthouse-production-studio-recheck.json`, `capturedAt 2026-12-21T10:10:54.615Z`).
- **Hạn chế chính:** (1) **Mobile Performance trung bình đã đạt ≥ 90** (local 97, production 91) nhưng còn **3 trang cá nhân dưới 90**: `brief.html` local 88 (TBT 464 ms), `index` production 86 (TBT 549 ms), `quy-trinh` production 87 (TBT 520 ms); desktop production TB 100 nhưng `studio` 99, local `studio` 99 với CLS 0,062 (font-swap trong `UL.studio-facts`, vẫn < 0,1); mobile production `studio` 90 (TBT ~405 ms), chạy lại 3 lượt đều 90; nguyên nhân là TBT trên CPU throttle 4× (style/layout lần đầu + nạp module/font/canvas) cộng dao động. (2) **Luồng đưa tệp lên kho mới kiểm thử bằng GitHub API giả lập** (K9–K13 + trình duyệt thật với route chặn); đường **đọc** + CORS preflight đã đối chiếu GitHub API thật; **chưa chạy lần ghi thật nào bằng fine-grained PAT** — cần người dùng tự tạo token và bấm thử. (3) Mọi tệp trong kho là **công khai** (repo công khai + lịch sử Git); token nằm trong `localStorage` (`ags.kho.token.v1`). (4) **PPTX/Canva MCP:** validator và hậu xử lý animation mới kiểm cấu trúc ZIP/OPC/XML + round-trip trên deck mẫu/local; **chưa có vòng export trực tiếp qua Canva MCP** (không có công cụ Canva MCP trong môi trường này) và **chưa mở/phát thử trong Microsoft PowerPoint/LibreOffice/WPS** (máy không cài). (5) Chỉ kiểm chứng trên Chrome 159 / Windows 11. (6) PDF là raster JPEG. (7) Dữ liệu dự án/brief chỉ nằm trong `localStorage` trình duyệt.
- **Việc còn lại của người dùng:** không bắt buộc để dùng website. Muốn thử đưa tệp lên kho: mở https://kimquan2005-a11y.github.io/studio.html → xuất một tệp → “Kết nối kho…” → làm theo 4 bước tạo fine-grained PAT (Only select repositories: `kimquan2005-a11y/kimquan2005-a11y.github.io`; Contents: Read and write) → dán token → “Kiểm tra & lưu token” → “Đưa lên kho (công khai)”. Muốn cập nhật nội dung: sửa `src/` (hoặc `docs/`), chạy lại test, build với `SITE_URL`, cập nhật nhánh `gh-pages` (xem mục 8). Muốn dùng tên miền riêng: mua tên miền và cấu hình Custom domain trên GitHub Pages (phát sinh chi phí — chưa làm).

## 2. Công nghệ sử dụng

| Thành phần | Công nghệ / phiên bản | Lý do chọn |
|---|---|---|
| Frontend | HTML5, CSS hiện đại (custom properties, grid, `clamp()`), JavaScript thuần (IIFE cho trang tĩnh, ES module cho `studio/` và `kho.js`), không framework | Nhẹ, không phụ thuộc runtime, dễ bảo trì, hosting tĩnh 0 ₫ |
| Xưởng thiết kế | Scene graph dùng chung (`rect`/`line`/`circle`/`text`, đo chữ bằng `canvas.measureText`) → canvas 2D (preview/PNG/PDF) + ánh xạ shape/text gốc cho PPTX | Một nguồn dựng hình duy nhất, đảm bảo preview = tệp xuất; PPTX biên tập được |
| Thư viện xuất tệp | PptxGenJS 4.0.1 (`pptxgen.bundle.js`, 450,1 KB) + jsPDF 4.2.1 (`jspdf.umd.min.js`, 410,3 KB), vendored trong `src/assets/vendor/` | Nạp lazy khi bấm xuất, không gọi mạng, không phụ thuộc CDN |
| Kho sản phẩm | Dữ liệu tĩnh `src/kho/` (`manifest.json` `version: 1`, 7 tệp, 3 ảnh xem trước) copy sang `dist/kho/`; trang đọc manifest + render DOM bằng `createElement`/`textContent`, không `innerHTML` | Tĩnh 100%, không backend, ai có URL cũng tải được; dễ thêm tệp bằng tay hoặc qua API |
| Đưa tệp lên kho (tùy chọn) | Gọi trực tiếp **GitHub REST API** từ trình duyệt bằng **fine-grained PAT của chính người dùng** (`github_pat_…`, cũng nhận classic `ghp_…`; từ chối OAuth `gho_…`): `GET /repos/{repo}`, `GET /user`, Git Data API (`blob → tree(base_tree) → commit → PATCH ref force:false`) trên 2 nhánh, chờ GitHub Pages live bằng `HEAD` | Không cần backend/trung gian, 0 ₫, token chỉ nằm trên máy người dùng; retry ≤ 2 khi non-fast-forward |
| Backend / API | **Không có** (không server, không database, không auth riêng) | Brief (`ags.brief.v1`), dự án (`ags.studio.v1`), token kho (`ags.kho.token.v1`) lưu `localStorage`; dữ liệu không rời máy trừ khi người dùng chủ động bấm đưa tệp lên kho |
| Database | **Không có** | Không cần cho phạm vi |
| Font / ảnh / video | Playfair Display + Be Vietnam Pro self-host **12 WOFF2** (233.980 byte) + 2 OFL; 23 biến thể WebP responsive (2.386.548 byte) + `og-cover.jpg` 1200×630; MP4 H.264 1080p 33,3 giây chỉ tải khi mở dialog | Nhẹ, không request bên thứ ba |
| Công cụ PPTX (zero-dependency) | `scripts/validate-pptx.mjs` (ZIP/CRC/OPC/content types/relationships/XML/shape id/schema order/timing/transition/bldLst), `scripts/pptx-animation-postprocess.mjs` (extract/patch/inspect animation OOXML), `scripts/lib/{ooxml,pptx-animations,pptx-validate}.mjs` | Node built-in `node:zlib` + parser XML riêng, không thêm dependency, không gọi mạng/token; 14/14 test |
| Build | `node scripts/build.mjs` (copy `src → dist`, kiểm tra link/asset, chèn SEO tùy chọn khi có `SITE_URL`) | Build tĩnh zero-dependency, ~1–2 giây |
| Dev/preview server | `node scripts/serve.mjs` (Node `http` thuần, Range request cho video, 404 thật, header bảo mật cơ bản) | Chỉ dùng local, bind `127.0.0.1` |
| Test / đo | `@playwright/test` 1.66.1 (Chrome hệ thống), `@axe-core/playwright` 4.14.1 (axe-core 4.14.1), `lighthouse` 13.9.1, `sharp` | Đo thật, lưu bằng chứng JSON/ảnh trong `docs/evidence/` |
| Hosting | **GitHub Pages** — nhánh `gh-pages`, HTTPS bắt buộc, gzip + CDN GitHub (`Server: GitHub.com`, `Cache-Control: max-age=600`, HSTS `max-age=31556952`) | Miễn phí 0 ₫, tên miền mặc định `kimquan2005-a11y.github.io`, đã deploy |

## 3. Cấu trúc thư mục & tệp quan trọng

```text
projects/ai-graphic-studio/
├─ README.md                      # Giới thiệu, công nghệ, cài đặt, chạy, test, deploy, Kho + upload, hạn chế
├─ BRIEF.md                       # Brief, phạm vi, tiêu chí R1–R14, phê duyệt Bước 5 + bổ sung Kho
├─ HANDOFF.md                     # Báo cáo bàn giao (tệp này)
├─ package.json / package-lock.json
├─ playwright.config.mjs
├─ docs/
│  ├─ architecture.md             # Kiến trúc, luồng dữ liệu, scene graph, Kho + GitHub API upload, bảo mật, deploy
│  ├─ design-plan.md              # Hướng thiết kế, token, component, trạng thái, studio
│  ├─ test-report.md              # Báo cáo kiểm thử thật + bằng chứng
│  ├─ optimization-report.md      # Lighthouse local + production, axe, SEO, hiệu năng, cơ hội
│  ├─ design-review.md            # Rà soát thiết kế, tương phản, responsive, visual QA
│  ├─ security-review.md          # Rà soát bảo mật, quyền riêng tư, token GitHub, dependency
│  ├─ pptx-tools.md               # Công cụ PPTX: validator cấu trúc + hậu xử lý animation OOXML (Canva MCP)
│  └─ evidence/                   # test-results.json (104), e2e-results.json (14), a11y-results.json (40 lượt),
│                                 # pptx-tools-test.log (14/14), pptx-validation-kho.json (17 check),
│                                 # lighthouse-summary.json + lighthouse/*.json (12 local),
│                                 # lighthouse-production-summary.json + lighthouse-production/*.json (12 production),
│                                 # lighthouse-production-studio-recheck.json (3 lượt mobile studio),
│                                 # production-check.json (59/59), npm-audit-summary.json,
│                                 # image-optimization.json, screens/ (26 ảnh local + 3 ảnh production = 29)
├─ scripts/                       # build.mjs, serve.mjs, lighthouse.mjs, capture-evidence.mjs,
│                                 # optimize-images.mjs, make-og.mjs, og-template.html,
│                                 # validate-pptx.mjs, pptx-animation-postprocess.mjs, lib/{ooxml,pptx-animations,pptx-validate}.mjs
├─ src/
│  ├─ index.html, mau.html, quy-trinh.html, brief.html, kho.html, studio.html, 404.html, robots.txt
│  ├─ kho/{manifest.json, files/ (7 tệp PNG/PDF/PPTX), thumbs/ (3 JPEG 560px)}
│  └─ assets/{css/{styles.css,kho.css,studio.css}, js/{main.js,gallery.js,brief.js,kho.js,studio/*}, vendor/, fonts/, img/, video/, icons...}
├─ tests/
│  ├─ run-tests.mjs               # 104 kiểm tra (G, A–I, J1–J15, K1–K13)
│  ├─ pptx-tools.test.mjs         # 14 test công cụ PPTX (validator, round-trip animation OOXML, âm tính, CLI)
│  ├─ a11y-check.mjs              # 40 lượt axe-core
│  ├─ helpers.mjs
│  └─ e2e/studio.spec.mjs         # 14 Playwright Test
├─ dist/                          # Build tĩnh (không commit — .gitignore; 80 tệp / 11.648.444 B không SITE_URL; 81 tệp / 11.650.815 B có SITE_URL); bản deploy nằm trên nhánh gh-pages
└─ node_modules/                  # Dependency dev (không commit — .gitignore)
```

## 4. Cài đặt, chạy, build, test

```powershell
cd "D:\khởi nghiệp\web-studio\projects\ai-graphic-studio"
# Yêu cầu: Node.js v26.15.1 (đã kiểm chứng), npm 11.21.3, Google Chrome tại
#   C:\Program Files\Google\Chrome\Application\chrome.exe (hoặc đặt CHROME_PATH)
npm.cmd install          # cài devDependencies (website build ra không cần node_modules)
npm.cmd run dev          # server local cho src/ tại http://127.0.0.1:4173/
npm.cmd run build        # build src/ -> dist/ (kiểm tra liên kết/asset)
npm.cmd run preview      # server local cho dist/ tại http://127.0.0.1:4173/
npm.cmd test             # tự build + 104 kiểm tra chức năng/SEO/a11y/studio/kho (~4,9 phút)
npm.cmd run test:e2e     # tự build + 14 Playwright Test (~35 giây)
npm.cmd run test:a11y    # tự build + 40 lượt axe-core (~2,8 phút)
npm.cmd run lighthouse   # 12 lượt Lighthouse local (6 trang × mobile/desktop, ~2,1 phút)
npm.cmd run test:pptx    # 14 test công cụ PPTX (validator + round-trip animation OOXML, zero-dependency)
npm.cmd run validate:pptx -- src/kho/files/tra-may-bai-trinh-bay-5-slide.pptx --json
npm.cmd run pptx:postprocess -- inspect src/kho/files/tra-may-bai-trinh-bay-5-slide.pptx --json
node scripts/capture-evidence.mjs   # chụp 26 ảnh bằng chứng local (cần dist/ đã build)
```

- **Biến môi trường (chỉ tên biến + mục đích):** `SITE_URL` (không bắt buộc — URL gốc thật; khi có sẽ sinh `canonical`, `og:url`, `og:image` tuyệt đối, `sitemap.xml` **6 URL**, dòng `Sitemap:` trong `robots.txt`; bản deploy đã build với `https://kimquan2005-a11y.github.io`); `CHROME_PATH` (không bắt buộc — đường dẫn `chrome.exe`). Không có biến bí mật, không cần `.env`.
- **Lệnh build bản deploy:** `$env:SITE_URL = "https://kimquan2005-a11y.github.io"; npm.cmd run build` (khi xong có thể `Remove-Item Env:SITE_URL`). Build local không đặt `SITE_URL` (**80 tệp, 11.648.444 byte**) không có canonical/sitemap; bản có `SITE_URL` **81 tệp, 11.650.815 byte** (gồm `sitemap.xml` 947 byte). **Lưu ý:** `npm.cmd test`/`test:e2e`/`test:a11y` tự build lại **không** `SITE_URL`, nên sau khi chạy test phải build lại với `SITE_URL` trước khi đồng bộ `gh-pages`.
- **Cổng mặc định:** `dev`/`preview` dùng 4173; Playwright E2E dùng 4311 (`webServer` tự chạy `scripts/serve.mjs` theo `playwright.config.mjs`, không cần cấu hình tạm). Nếu một tiến trình cũ đang giữ cổng, dừng tiến trình đó trước khi chạy lại.

## 5. Tính năng theo phạm vi đã duyệt

| Mã | Yêu cầu / tính năng | Trạng thái | Cách kiểm chứng / bằng chứng |
|---|---|---|---|
| R1 | 6 trang nội dung + 404 mở được, điều hướng nội bộ đúng, không link gãy | ✅ | I1 (4 lần điều hướng đúng trang/`h1`), I2 (anchor sâu `#kiem-chung`), A8 (26 URL nội bộ kể cả fragment tồn tại), A13 (404 HTTP 404 + `noindex` + 3 lối thoát), E2E #13; production: 6 trang HTTP 200 + 404 HTTP 404 (`production-check.json`) |
| R2 | Không lỗi console/runtime/network trên mọi trang | ✅ | A4 (6/6 trang tĩnh sạch sau khi cuộn hết, trừ console 404 dự kiến của trang lỗi), C8, F10; E2E `collectErrors`; production: 0 lỗi console trên 6 trang (gồm Kho) + Xưởng thiết kế + Brief Builder + mobile 390 |
| R3 | Responsive 320/375/768/1024/1440 không tràn ngang, ảnh không vỡ | ✅ | B1–B6 (5 breakpoint × 6 trang), B7 (94 vùng chạm ≥ 44×44 px @375), J12 (Xưởng thiết kế 320–1440), E2E #12, #14 (6 trang @320); production 1440 + mobile 390 tràn ngang 0 |
| R4 | Tab năng lực đổi nội dung bằng chuột + bàn phím | ✅ | C1–C6 (7 tab ARIA, click, mũi tên/Home/End, vòng), E2E #1 |
| R5 | Gallery lọc theo danh mục, mở/đóng modal, phục hồi focus | ✅ | E1–E15, E2E #5, #6 (video 1080p lazy) |
| R6 | Brief Builder: validation, preview, đếm hoàn chỉnh, lưu nháp, khôi phục, sao chép, tải `.txt`, xóa | ✅ | F1–F18, E2E #7; production: điền ví dụ + tải `.txt` thật đọc lại có “Trà Mây” |
| R7 | Mobile menu mở/đóng, Esc, focus trả về, khóa cuộn | ✅ | D1–D6, E2E #4 (menu gập dưới 1280 px) |
| R8 | Accessibility: axe không vi phạm; keyboard đi hết luồng chính | ✅ | axe **40/40 lượt 0 vi phạm**, 1.722 pass, 0 lỗi chạy, 165,0 giây (`a11y-results.json`, `executedAt 2026-12-21T09:51:49.817Z`), gồm `kho.html` desktop + mobile và 12 trạng thái studio; đã sửa `label-content-name-mismatch` ×7 trên nút tải Kho (trước đó các đợt cũ); còn 401 node “cần xem tay” (386 `color-contrast` + 14 `link-in-text-block` + 1 `video-caption`), không phải vi phạm; Lighthouse Accessibility 100 cả 24/24 lượt |
| R9 | Lighthouse mobile đạt ngưỡng mục tiêu (hoặc ghi rõ điểm thật + lý do) | ⚠️ trung bình đạt, còn 3 trang cá nhân < 90 | Local 12/12 lượt (`executedAt 2026-12-21T10:04:26.149Z`): desktop TB **100** (5/6 trang 100, `studio` 99), mobile TB **97** (`index` 99, `mau` 100, `quy-trinh` 98, `brief` **88**, `kho` 100, `studio` 98). Production 12/12 lượt (`executedAt 2026-12-21T10:10:02.769Z`): desktop TB **100** (5/6 trang 100, `studio` 99), mobile TB **91** (`kho` 97, `mau` 92, `brief` 91, `studio` 90, `quy-trinh` **87**, `index` **86**). `studio.html` mobile production chạy lại 3 lượt: **90/90/90**. A11y/BP/SEO 100 cả 24 lượt. 3 trang dưới 90 do TBT trên CPU throttle 4× + dao động (`brief` local 464 ms; `index` production 549 ms; `quy-trinh` production 520 ms). Chi tiết `docs/optimization-report.md` |
| R10 | Không có nút/chức năng giả; dữ liệu mẫu được dán nhãn | ✅ | A9, A10, E13–E15, F11, J1 (nhãn “Dự án mẫu · Hư cấu” + ghi chú hư cấu/CC0), K1–K4 (7 tệp kho mẫu `sample: true` + nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”) |
| R11 | Build `dist/` chạy được, kiểm tra asset nội bộ | ✅ | G1–G3: **80 tệp / 11.648.444 byte** khi không `SITE_URL` (có `kho/manifest.json` + tệp mẫu, không canonical/sitemap), 0 lỗi liên kết, từ chối URL sai; bản có `SITE_URL` **81 tệp / 11.650.815 byte** (gồm `sitemap.xml` 6 URL, 947 byte) đã lên GitHub Pages (nhánh `gh-pages` **82 tệp** gồm `.nojekyll`, commit `11dc106`) và kiểm tra production |
| R12 | Xưởng thiết kế: quản lý dự án, trình biên tập, xuất PNG/PDF/PPTX thật, lưu trữ, lỗi | ✅ | J1–J15 (15/15, gồm J6–J8 đọc lại tệp xuất thật; J9–J11 storage hỏng/đầy/bị chặn; J14 thư viện xuất lỗi tải có phục hồi; J15 giới hạn 40 dự án), E2E #8–#12; production: sửa tiêu đề + xuất PNG 1080×1350, PDF 1 trang MediaBox 540×675, slide PNG 1920×1080, PPTX 5 slide + 5 notes + 0 media nhúng, đọc lại từ tệp tải về thật |
| R13 | GitHub repo + deploy miễn phí tên miền mặc định | ✅ | Repo công khai `kimquan2005-a11y/kimquan2005-a11y.github.io`; website **https://kimquan2005-a11y.github.io/** (GitHub Pages nhánh `gh-pages`, commit `11dc106`, 82 tệp, HTTPS bắt buộc); kiểm chứng production **59/59** (`production-check.json`, `2026-12-21T10:07:01.562Z`), Lighthouse production **12/12** (`lighthouse-production-summary.json`, `2026-12-21T10:10:02.769Z`) + recheck `studio.html` mobile 90/90/90 |
| R14 | Kho sản phẩm công khai + đưa tệp từ Xưởng thiết kế lên kho (tính năng bổ sung đã duyệt — người dùng chốt “cả 2”) | ✅ phần local/production & mock; ⚠️ ghi thật cần PAT người dùng | K1–K5 (manifest 7 mục, 7 tệp + 3 ảnh xem trước đúng byte/chữ ký/MIME, 7 thẻ + lọc + tải thật, lỗi 503/manifest hỏng + thử lại); K6 (quét 29 tệp sạch secret, UI công khai/PAT/localStorage, không `innerHTML`); K7–K11 (token, 2 nhánh `gh-pages`/`main`, gộp manifest, retry non-fast-forward, lỗi một phần, poll live); K12–K13 (trình duyệt thật với GitHub API giả lập: hộp thoại, lưu token, upload 2 nhánh, 401 giữa chừng + gợi ý thay token); production: `/kho.html` 7 thẻ + 7 ảnh + lọc + tải tệp thật, `/kho/manifest.json` + 7 tệp + 3 ảnh HTTP 200 đúng byte; GitHub API thật: đường đọc + CORS preflight 200/204. **Chưa chạy ghi thật bằng fine-grained PAT** — cần người dùng tự tạo token (xem mục 9) |

## 6. Kết quả kiểm thử

| Hạng mục | Kết quả thật | Lệnh / công cụ | Bằng chứng |
|---|---|---|---|
| Bộ kiểm thử chức năng/SEO/a11y/studio/kho | **104/104 đạt**, 0 lỗi, 294,9 giây | `npm.cmd test` → `node tests/run-tests.mjs --dir dist` | `docs/evidence/test-results.json` (`executedAt 2026-12-21T09:47:42.928Z`) |
| Playwright / E2E | **14/14 passed**, 0 failed/skipped/flaky, 34,8 giây | `npm.cmd run test:e2e` (`tests/e2e/studio.spec.mjs`, Chrome hệ thống) | `docs/evidence/e2e-results.json` (`startTime 2026-12-21T09:48:24.020Z`, `duration 34816.924`) |
| axe-core accessibility | **40/40 lượt 0 vi phạm**, 1.722 pass, 0 lỗi chạy, 165,0 giây | `npm.cmd run test:a11y` (axe-core 4.14.1) | `docs/evidence/a11y-results.json` (`executedAt 2026-12-21T09:51:49.817Z`, `durationMs 165043`) |
| **Công cụ PPTX (mới)** | **14/14 pass**, 0 fail, 0 skip — validator, round-trip animation OOXML, test âm tính, CLI | `npm.cmd run test:pptx` | `docs/evidence/pptx-tools-test.log` |
| **Validator PPTX trên tệp mẫu Kho** | **17 check: 16 pass, 1 cảnh báo, 0 lỗi**, `ok: true` — 5 slide, 0 timing/transition/effect, 55 part, 117.462 B; cảnh báo 4 Override mồ côi `slideMaster2..5` do PptxGenJS 4.0.1 (`--strict` sẽ fail) | `npm.cmd run validate:pptx -- src/kho/files/tra-may-bai-trinh-bay-5-slide.pptx --json --out docs/evidence/pptx-validation-kho.json` | `docs/evidence/pptx-validation-kho.json` (`generated_at 2026-12-21T09:52:02.293Z`) |
| Kiểm tra console/runtime (local) | 0 lỗi ngoài dự kiến trên 6 trang tĩnh (gồm Kho) + toàn bộ luồng Xưởng thiết kế; 404 có đúng 1 console 404 dự kiến | Playwright `console`/`pageerror`/`requestfailed` | A4, C8, F10; E2E `collectErrors` |
| Form & luồng chính | Brief Builder F1–F18 đạt; Xưởng thiết kế J1–J15 đạt; Kho + upload K1–K13 đạt; xuất PNG/PDF/PPTX thật được đọc lại và kiểm cấu trúc | Playwright + đọc tệp tải về + mock GitHub API | `test-results.json`, `e2e-results.json` |
| Responsive (320/375/768/1024/1440) | 0 tràn ngang trên 6 trang nội dung × 5 breakpoint; Xưởng thiết kế 0 tràn ngang 320–1440, 0 vùng chạm < 44 px @375; 404 ổn định 320/1440; Kho + hộp thoại GitHub 375 px vừa màn hình, nút ≥ 44 px | Playwright đo `scrollWidth`/`getBoundingClientRect` | B1–B7, J12, K3, K12, E2E #12, #14 |
| Điều hướng & liên kết | 26 URL nội bộ (kể cả fragment) tồn tại; 0 anchor chết; chuỗi điều hướng nav đúng; anchor sâu cuộn đúng mục | Playwright | A8, A9, I1, I2 |
| npm audit | 0 lỗ hổng (info/low/moderate/high/critical = 0) trên 152 dependency dev | `npm audit --json` (npm 11.21.3) | `docs/evidence/npm-audit-summary.json` (`2026-12-21T10:15:13.069Z`) |
| **Kiểm tra production (URL công khai)** | **59/59 đạt, 0 lỗi** — 6 trang HTTP 200 + title/description/1 `h1`/canonical/`og:url`/font/0 tràn ngang/0 lỗi console; `/kho/manifest.json` 7 mục; 7 tệp kho qua HTTP đúng byte/MIME (1.715.329 byte) + 3 ảnh xem trước 200; `/kho.html` 7 thẻ, 7 ảnh, lọc poster 2/7, tải thật PNG 202.376 byte đúng chữ ký; 404 → HTTP 404 + 3 lối thoát; sitemap 6 URL; robots có Sitemap; `og-cover.jpg` 200; video Range → 206 đúng 1024 byte; studio 3 dự án mẫu, sửa poster + PNG 1080×1350 + PDF 1 trang; slides không có chữ “null”, 5 slide, PNG 1920×1080, PPTX 5 slide + 5 notes + 0 media nhúng; Brief ví dụ + tải `.txt` 1.608 byte; mobile 390 không tràn ngang/0 lỗi | Script Playwright trên `https://kimquan2005-a11y.github.io` | `docs/evidence/production-check.json` (`executedAt 2026-12-21T10:07:01.562Z`), ảnh `screens/production-home-1440.png`, `screens/production-kho-1440.png`, `screens/production-studio-slides-1440.png` |
| **Lighthouse production (URL công khai)** | **12/12 lượt đo thành công**, 146,0 giây — mobile TB **91**, desktop TB **100**; A11y/BP/SEO 100 cả 12 lượt — xem bảng mục 7.2; chạy lại 3 lượt mobile `studio.html`: **90/90/90** | Lighthouse 13.9.1 + Chrome headless trên `https://kimquan2005-a11y.github.io` | `docs/evidence/lighthouse-production-summary.json` (`executedAt 2026-12-21T10:10:02.769Z`), `docs/evidence/lighthouse-production/*.json` (12 tệp), `docs/evidence/lighthouse-production-studio-recheck.json` (`capturedAt 2026-12-21T10:10:54.615Z`) |

## 7. Tối ưu & chất lượng (chỉ số đã đo thật)

### 7.1. Lighthouse local (server tĩnh localhost, không nén) — 12/12 lượt, `2026-12-21T10:04:26.149Z`

| Preset | Trang | Performance | A11y / BP / SEO | LCP (ms) | TBT (ms) | CLS | TTFB (ms) |
|---|---|---:|---|---:|---:|---:|---:|
| Mobile | `index.html` | 99 | 100 / 100 / 100 | 1230 | 133 | 0,008 | 3 |
| Mobile | `mau.html` | 100 | 100 / 100 / 100 | 1355 | 51 | 0,017 | 1 |
| Mobile | `quy-trinh.html` | 98 | 100 / 100 / 100 | 1262 | 151 | 0,023 | 1 |
| Mobile | `brief.html` | **88** | 100 / 100 / 100 | 1205 | **464** | 0,017 | 1 |
| Mobile | `kho.html` | 100 | 100 / 100 / 100 | 1506 | 11 | 0,023 | 1 |
| Mobile | `studio.html` | 98 | 100 / 100 / 100 | 1657 | 100 | 0,006 | 1 |
| Desktop | `index.html` | 100 | 100 / 100 / 100 | 334 | 0 | 0,007 | 1 |
| Desktop | `mau.html` | 100 | 100 / 100 / 100 | 339 | 0 | 0,011 | 1 |
| Desktop | `quy-trinh.html` | 100 | 100 / 100 / 100 | 302 | 0 | 0,013 | 2 |
| Desktop | `brief.html` | 100 | 100 / 100 / 100 | 533 | 43 | 0,007 | 2 |
| Desktop | `kho.html` | 100 | 100 / 100 / 100 | 326 | 0 | 0,013 | 2 |
| Desktop | `studio.html` | 99 | 100 / 100 / 100 | 326 | 8 | 0,062 | 2 |

- **Trung bình local:** desktop Performance **100**, mobile Performance **97**; Accessibility / Best Practices / SEO **100 cả 12 lượt**.
- `studio.html` desktop 99 / CLS **0,062** (một lần font-swap trong `UL.studio-facts`, vẫn < 0,1); mobile 98 / CLS 0,006. Các trang khác CLS mobile 0,008–0,023, desktop 0,007–0,013.

### 7.2. Lighthouse production (GitHub Pages: gzip, CDN, HTTPS) — 12/12 lượt, `2026-12-21T10:10:02.769Z`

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

- **Trung bình production:** mobile Performance **91**, desktop Performance **100**; Accessibility / Best Practices / SEO **100 cả 12 lượt** (tổng **24/24** local + production).
- **Chạy lại 3 lượt mobile production cho `studio.html`** (`docs/evidence/lighthouse-production-studio-recheck.json`, `capturedAt 2026-12-21T10:10:54.615Z`): **90 / 90 / 90**; TBT 412 / 390 / 418 ms; LCP 910 / 1188 / 907 ms; CLS 0 / 0 / 0; 24 request; transfer 273.463 / 273.723 / 273.456 B; 10 tệp font thực tải (191.519–191.667 B).
- **Đọc số liệu trung thực:** trung bình mobile đã đạt ≥ 90 ở cả local (97) và production (91), nhưng còn **3 trang cá nhân dưới 90**: `brief.html` local 88 (TBT 464 ms), `index` production 86 (TBT 549 ms), `quy-trinh` production 87 (TBT 520 ms). Số **73–78** và số **85** của `studio.html` mobile là số cũ trước đợt tối ưu font + sửa CLS, không phải kết quả hiện tại. Nguyên nhân còn lại chính là TBT trên CPU throttle 4× (style/layout lần đầu + nạp module/font/canvas) cộng dao động CPU/mạng; logic ứng dụng khi máy ấm chỉ ~40 ms. Hướng tối ưu ở `docs/optimization-report.md` mục 6.
- **Header production quan sát được:** `content-encoding: gzip`, `cache-control: max-age=600`, `server: GitHub.com`; HTTPS bắt buộc (GitHub Pages `https_enforced: true`), HSTS. Không có CSP tùy chỉnh (giới hạn GitHub Pages).

### 7.3. Accessibility, bảo mật, dependency

- axe-core **40 lượt, 0 vi phạm, 1.722 pass** (7 trang × desktop/mobile gồm `kho.html`; 7 tab trang chủ; 4 trạng thái gallery/dialog; 3 trạng thái brief; 12 trạng thái studio), 165,0 giây (`2026-12-21T09:51:49.817Z`). Đã sửa thêm `label-content-name-mismatch` ×7 trên `a.kho-download` (aria-label bắt đầu bằng nhãn nhìn thấy). Còn **401 node incomplete** (386 `color-contrast` — mũi tên `aria-hidden`, nền ảnh/hover, ảnh xem trước Kho, canvas studio; 14 `link-in-text-block`; 1 `video-caption` — video không âm thanh, đã có mô tả văn bản) — không phải vi phạm, chi tiết trong `docs/test-report.md`.
- **PPTX & Canva MCP:** `npm.cmd run test:pptx` **14/14 pass**; validator trên PPTX mẫu Kho `ok: true` (17 check: 16 pass, 1 cảnh báo Override mồ côi `slideMaster2..5`, 0 lỗi). Hậu xử lý animation OOXML `scripts/pptx-animation-postprocess.mjs` kiểm round-trip/âm tính/CLI trên deck mẫu/Canva export có sẵn — **chưa có vòng export mới trực tiếp qua Canva MCP** và **chưa phát thử trong PowerPoint/LibreOffice**; chi tiết `docs/pptx-tools.md`.
- **Kho & token GitHub:** không có secret nào trong repo/build (K6 quét 29 tệp); token fine-grained PAT chỉ nằm trong `localStorage` (`ags.kho.token.v1`) trên máy người dùng, chỉ gửi header tới `https://api.github.com`, không vào URL/body/log/lỗi; nút “Ngắt kết nối”; cảnh báo công khai ở panel/hộp thoại. Chi tiết `docs/security-review.md`.
- **npm audit:** 0 lỗ hổng / 152 dependency dev (`npm-audit-summary.json` `2026-12-21T10:15:13.069Z`).
- Chi tiết phân tích: `docs/optimization-report.md`, `docs/test-report.md`, `docs/design-review.md`, `docs/security-review.md`.

## 8. GitHub & deploy (đã thực hiện)

- **Xác thực:** người dùng đồng ý và thực hiện xác thực thiết bị GitHub qua `gh` CLI portable v2.108.0 tại `C:\Users\Kimqu\AppData\Local\Temp\opencode\gh-cli\bin\gh.exe` (tài khoản `kimquan2005-a11y`, token OAuth `gho_…` lưu trong OS keyring — **không có token/secret nào trong repo**). `gh auth setup-git` cấu hình credential helper cho HTTPS. Token này là OAuth `gho_…` nên **không dùng** cho nút upload (client từ chối `gho_…`); upload cần fine-grained PAT `github_pat_…` do người dùng tự tạo.
- **Repository:** `gh repo create kimquan2005-a11y/kimquan2005-a11y.github.io --public` → **https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io** (public, default branch `main`).
- **Nhánh `main`:** các commit nền `f319d46` (website + Xưởng thiết kế), `c753070` (Kho sản phẩm + đưa tệp lên kho), `f6de764` (báo cáo Kho + bằng chứng), và commit chốt 2026-12-21 (tối ưu font còn 12 WOFF2, sửa CLS `studio.html`, bộ công cụ PPTX zero-dependency, cập nhật tài liệu/bằng chứng). `node_modules/`, `dist/` bị `.gitignore`; không có `dist/`/`node_modules/` trong repo.
- **Nhánh `gh-pages` (deploy):**
  1. Build với URL thật: `$env:SITE_URL = "https://kimquan2005-a11y.github.io"; npm.cmd run build` → `dist/` **81 tệp, 11.650.815 byte** (gồm `sitemap.xml` 6 URL, 947 byte; `kho/manifest.json`, 7 tệp kho, 3 ảnh xem trước; CSS/JS/app đã tối ưu + 12 WOFF2).
  2. Worktree `gh-pages` tại `C:\Users\Kimqu\AppData\Local\Temp\opencode\pages-deploy` (git worktree của repo): xóa nội dung cũ (trừ `.git`, `.nojekyll`), copy toàn bộ `dist/*`, đồng bộ `src/kho` từ `origin/main` (giữ tệp kho), commit **`11dc106`** `deploy: toi uu font 12 WOFF2 + sua CLS studio.html (2026-12-21)`, push lên `origin gh-pages` (`9942351..11dc106`, nhanh, không force). Nhánh `gh-pages` có **82 tệp theo dõi** (81 tệp build + `.nojekyll`).
  3. GitHub Pages nguồn nhánh `gh-pages`, thư mục `/`, HTTPS bắt buộc (`https_enforced: true`).
  4. Kiểm tra thực tế URL công khai sau deploy `11dc106`: `/kho.html`, `/kho/manifest.json`, 7 tệp kho, 3 ảnh xem trước, `/sitemap.xml`, CSS/JS/app mới HTTP 200; kiểm tra production **59/59 đạt** (mục 6), Lighthouse production **12/12** (mục 7.2) và recheck 3 lượt mobile `studio.html` **90/90/90**.
- **Quy ước đồng bộ:** chỉ thay đổi `docs/`/`tests/`/`evidence` trên `main` **không cần** cập nhật `gh-pages`. Khi sửa `src/` (hoặc `scripts/build.mjs`, `src/kho/`): chạy lại test, build với `SITE_URL`, copy `dist/*` vào worktree `pages-deploy`, commit + push `gh-pages`, chờ Pages build rồi kiểm lại production. Build local không `SITE_URL` (sau khi chạy `npm.cmd test`) không được đem đi deploy.
- **Ai chạy khi cần deploy/cập nhật lại:**
  ```powershell
  cd "D:\khởi nghiệp\web-studio\projects\ai-graphic-studio"
  npm.cmd test; npm.cmd run test:e2e; npm.cmd run test:a11y   # kiểm thử lại (tự build không SITE_URL)
  $env:SITE_URL = "https://kimquan2005-a11y.github.io"; npm.cmd run build; Remove-Item Env:SITE_URL
  # đồng bộ gh-pages: copy dist/* (giữ .nojekyll) vào worktree pages-deploy, commit, rồi:
  git -C "C:\Users\Kimqu\AppData\Local\Temp\opencode\pages-deploy" push origin gh-pages
  # đẩy main:
  git -c http.version=HTTP/1.1 -c http.postBuffer=524288000 push origin main
  ```
  Nếu phiên khác không có `gh`/keyring: đăng nhập lại bằng `gh auth login --web --hostname github.com --git-protocol https` (cần người dùng xác thực trên trình duyệt). Push lần đầu/lượng lớn dùng `-c http.version=HTTP/1.1 -c http.postBuffer=524288000`.
- **Rollback:** `git -C <worktree pages-deploy> log --oneline` → `git revert 11dc106` (hoặc push lại commit tốt gần nhất `9942351`) trên `gh-pages`; lịch sử `main` giữ nguyên để đối chiếu.
- **Chi phí deploy:** 0 ₫ (GitHub repo công khai + GitHub Pages miễn phí, tên miền mặc định `*.github.io`). Không dùng thẻ thanh toán, không mua tên miền, không dùng API trả phí.

## 9. Hạn chế còn tồn tại & việc làm tiếp

| # | Hạn chế | Lý do | Hướng xử lý / việc cần người dùng |
|---:|---|---|---|
| 1 | **Mobile Lighthouse Performance còn 3 trang cá nhân dưới 90 và dao động:** local TB **97** nhưng `brief` **88** (TBT 464 ms); production TB **91** nhưng `index` **86** (TBT 549 ms), `quy-trinh` **87** (TBT 520 ms); desktop TB 100 (cả local lẫn production), `studio` 99; mobile production `studio` 90 (TBT 405 ms), chạy lại 3 lượt **90/90/90** | TBT trên CPU throttle 4×: style/layout lần đầu + nạp module/font/canvas + dao động CPU/mạng giữa các lần đo; logic ứng dụng khi máy ấm chỉ ~40 ms | Soi trace Lighthouse mobile cho `brief.html`/`index`/`quy-trinh` trên production; trì hoãn dựng thumbnail ngoài viewport, giảm control hiển thị ban đầu, hoặc dựng sẵn ảnh thu nhỏ cho dự án mẫu; cân nhắc `font-display: optional` cho weight phụ — cần test kỹ, không đánh đổi chức năng. Chi tiết `docs/optimization-report.md` mục 6 |
| 2 | **Chưa chạy ghi thật lên Kho bằng fine-grained PAT** — đường ghi mới kiểm bằng mock API (K9–K13 + trình duyệt thật với route chặn) | Cần chủ repo tự tạo token; `gh` keyring là OAuth `gho_…` bị từ chối có chủ đích | Người dùng tự tạo fine-grained PAT (Only select repositories: `kimquan2005-a11y/kimquan2005-a11y.github.io`; Contents: Read and write), mở `/studio.html` → xuất tệp → “Kết nối kho…” → dán token → “Kiểm tra & lưu token” → “Đưa lên kho (công khai)”; nếu lỗi, UI hiển thị thông báo cụ thể và gợi ý thay token. Đường đọc + CORS preflight đã đối chiếu GitHub API thật (200/204) |
| 3 | **Tệp trong Kho là công khai vĩnh viễn** (repo công khai + lịch sử Git nhánh `gh-pages`/`main`); gỡ khỏi manifest không xóa được lịch sử | Bản chất kho tĩnh trên repo công khai | Không đưa tài liệu nội bộ/bí mật; UI cảnh báo “mọi tệp trong kho là công khai” ở panel, nút, hộp thoại, ghi chú; nếu lỡ đưa tệp nhạy cảm: xóa khỏi manifest + `kho/files/`, cân nhắc viết lại lịch sử repo (thao tác không thể hoàn tác — cần người dùng quyết định) và thu hồi token |
| 4 | **Token fine-grained PAT lưu trong `localStorage`** (`ags.kho.token.v1`) | Không có backend để giữ token server-side; thiết kế thuần client | Chỉ dùng trên máy cá nhân; bấm “Ngắt kết nối” để xóa khỏi trình duyệt; thu hồi/xoay token trong GitHub Settings bất cứ lúc nào; website không nhúng script bên thứ ba nên rủi ro XSS/bên thứ ba thấp nhưng không bằng 0; nếu cần chặt hơn, chuyển sang OAuth device flow/app backend (phát sinh hạ tầng) |
| 5 | **Giới hạn kỹ thuật của upload:** manifest đọc qua Contents API giới hạn **1 MB** (hiện 3.756 byte); ghi đồng thời bởi 2 người → retry tối đa 2 lần rồi báo non-fast-forward; lỗi một nhánh (ví dụ `main`) sau khi `gh-pages` đã ghi → báo lỗi một phần kèm link live + entry, không tự rollback | GitHub Git Data API không có giao dịch 2 nhánh; token chỉ có quyền Contents | Dùng cho kho mẫu vài chục tệp (mỗi tệp vài MB là thoải mái); nếu manifest phình > 1 MB cần chuyển sang đọc raw URL hoặc chia manifest; tránh 2 người cùng đưa tệp một lúc; khi gặp lỗi một phần, chạy lại thao tác (hàm gộp manifest theo `id`, không nhân đôi) |
| 6 | Chưa có thông tin liên hệ thật; không có form gửi email | Người dùng chưa cung cấp | Brief Builder cho phép sao chép/tải `.txt` để tự gửi; cập nhật khi có thông tin thật |
| 7 | Chỉ kiểm chứng trên Chrome 159.0.8154.108 / Windows 11 | Môi trường chỉ có Chrome | Chạy thử Firefox/Safari/Edge và thiết bị di động thật; responsive đã kiểm tự động 320–1440 px |
| 8 | PPTX chưa mở thử trong Microsoft PowerPoint / LibreOffice / WPS | Máy không cài các phần mềm này | Đã kiểm cấu trúc ZIP/OPC/XML bằng `scripts/validate-pptx.mjs` (PPTX mẫu Kho: 17 check, 16 pass, 1 cảnh báo Override mồ côi `slideMaster2..5` do PptxGenJS 4.0.1, 0 lỗi; `ok: true`) và bộ công cụ animation OOXML (14/14 test); chưa có vòng Canva MCP trực tiếp, chưa phát animation trong PowerPoint desktop/LibreOffice. Nên mở thử trên máy có PowerPoint. Font thay thế Georgia/Arial/Consolas |
| 9 | PDF là ảnh raster JPEG (chất lượng 0.92), không phải vector/CMYK | Thiết kế jsPDF trong trình duyệt | Phù hợp xuất nhanh; nếu cần in offset CMYK phải dùng quy trình chuyên nghiệp |
| 10 | Dự án Xưởng thiết kế chỉ lưu trong `localStorage` trình duyệt (tối đa 40 dự án) | Không có backend | Không đồng bộ thiết bị; xóa dữ liệu trình duyệt sẽ mất dự án; nhắc người dùng xuất tệp để lưu (hoặc đưa lên Kho để tải lại từ thiết bị khác) |
| 11 | Bộ ảnh bằng chứng chưa có breakpoint tablet 768/1024; chưa có ảnh riêng cho hộp thoại kết nối GitHub / trạng thái lỗi Kho | Ảnh chụp local 1440/390 + Xưởng thiết kế; production 3 ảnh 1440 (gồm `production-kho-1440.png`) | Các trạng thái này đã kiểm tự động (K5, K12, axe); bổ sung ảnh nếu cần hồ sơ thiết kế đầy đủ |
| 12 | 401 node axe “cần xem tay” (không phải vi phạm) | Ký tự mũi tên `aria-hidden`, nền ảnh/hover, ảnh xem trước Kho, canvas preview studio (axe không phân tích pixel), 14 `link-in-text-block`, video không âm thanh/không caption (đã có mô tả văn bản) | Xem `docs/test-report.md`; axe chưa chạy lại trên URL production (Lighthouse Accessibility production 100 cả 12 lượt) |
| 13 | Chưa có analytics/đo người dùng thật (RUM) | Chủ ý không thu thập dữ liệu | Số hiệu năng là Lighthouse local + production, không phải RUM |
| 14 | Không có CSP tùy chỉnh trên GitHub Pages; cache asset `max-age=600` (không immutable) | Giới hạn GitHub Pages (không đặt được header tùy ý) | Nếu cần siết CSP/cache lâu dài: chuyển sang Cloudflare Pages hoặc dùng thẻ `<meta http-equiv="Content-Security-Policy">` (cần rà JSON-LD/inline script và cho phép `connect-src https://api.github.com` nếu giữ upload) |
| 15 | `dist/` không nằm trên `main` (bị `.gitignore`) — bản deploy nằm trên nhánh `gh-pages` và phải đồng bộ tay khi `src/` đổi | Tránh phình repo / lệch nguồn | Quy trình deploy đã ghi ở mục 8; `gh-pages` là build từ `main` với `SITE_URL` thật (hiện commit `11dc106`, 82 tệp theo dõi) |

## 10. Chi phí & tài nguyên

- **Chi phí phát sinh trong dự án:** **0 ₫** — chỉ dùng công cụ mã nguồn mở/miễn phí đã cài và GitHub Pages miễn phí; không mua tên miền, không dùng dịch vụ/API trả phí, không gọi API ngoài khi chạy website (trừ khi người dùng chủ động bấm đưa tệp lên Kho → gọi `api.github.com` bằng token của chính họ).
- **Tài khoản/dịch vụ đã dùng:** tài khoản GitHub của người dùng (`kimquan2005-a11y`) sau khi người dùng tự xác thực thiết bị; `gh` CLI portable tại thư mục tạm; không tạo thêm tài khoản/hosting nào khác. Không có secret/API key nào trong repo hay tài liệu. Token upload (nếu người dùng dùng) do chính người dùng tạo trong tài khoản GitHub của họ, không lưu ở đâu khác ngoài `localStorage` trình duyệt họ.
- **Tài nguyên chạy:** website tĩnh trên GitHub Pages (gzip + CDN); `dist/` local **80 tệp / 11.648.444 byte** khi không đặt `SITE_URL` (lớn nhất là video MP4 5,61 MB chỉ tải khi mở dialog; font 12 WOFF2 / 233.980 byte); bản deploy **81 tệp / 11.650.815 byte** (thêm `sitemap.xml` 947 byte); trong đó Kho chiếm 3.756 B manifest + 1.715.329 B 7 tệp + 267.297 B 3 ảnh xem trước; worktree `gh-pages` **82 tệp** theo dõi (81 tệp + `.nojekyll`). Không cần server/DB.

## 11. Checklist bàn giao

- [x] Website chạy thực tế **trên Internet**: https://kimquan2005-a11y.github.io/ (Kho: `/kho.html`, Xưởng thiết kế: `/studio.html`; local `http://127.0.0.1:4173/`)
- [x] Source code đầy đủ trong `projects/ai-graphic-studio/` + GitHub repo công khai (commit chốt 2026-12-21 trên `main`, tiếp sau `f6de764`; deploy `11dc106` trên `gh-pages`)
- [x] Responsive desktop/tablet/mobile có bằng chứng (320/375/768/1024/1440 px, tự động + ảnh chụp + production 1440/390, gồm trang Kho)
- [x] Chức năng trong phạm vi đã kiểm thử thật (**104/104**, **14/14** E2E, **40/40** axe, **14/14** test công cụ PPTX; production **59/59** gồm Kho + xuất PNG/PDF/PPTX thật); luồng **ghi** lên Kho kiểm bằng mock API — chờ người dùng chạy thử với PAT của chính họ
- [x] Không có nút/form/chức năng giả (A9, A10, E2E; nút upload/ kết nối hoạt động thật với API giả lập và API đọc thật)
- [x] Không có lỗi console nghiêm trọng (local: A4, C8, F10, E2E; production: 0 lỗi)
- [x] README: cài đặt, chạy, build, test, deploy, Kho + PAT, danh sách công nghệ, hạn chế
- [x] Báo cáo kiểm thử + danh sách hạn chế (`docs/test-report.md`, mục 9 tệp này)
- [x] Không có secret trong source/báo cáo/repo (K6 quét 29 tệp)
- [x] GitHub URL + URL deploy thật + trạng thái build/test sau deploy: repo `kimquan2005-a11y/kimquan2005-a11y.github.io`, site `https://kimquan2005-a11y.github.io/`, Pages nhánh `gh-pages` HTTPS bắt buộc, kiểm tra production **59/59**, Lighthouse production **12/12** (mobile TB 91, desktop TB 100; A11y/BP/SEO 100 cả 24 lượt local + production)
