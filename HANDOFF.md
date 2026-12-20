# HANDOFF — Website AI Graphic Studio

| Trường | Giá trị |
|---|---|
| Dự án / slug | Website AI Graphic Studio — `/` (`ai-graphic-studio`) |
| Ngày bàn giao | `2026-12-20` |
| Người thực hiện | Autonomous Web Development Studio (`web-director`, phối hợp các vai trò kiến trúc / UI-UX / frontend / QA / security / DevOps / SEO theo mô hình trong `AGENTS.md`) |
| Trạng thái tổng | `COMPLETE` — **đã deploy công khai**, đã kiểm thử thật cả local và production |
| Thư mục source | `D:\khởi nghiệp\web-studio\projects\ai-graphic-studio\` |
| Website công khai | **https://kimquan2005-a11y.github.io/** — Xưởng thiết kế: **https://kimquan2005-a11y.github.io/studio.html** |
| GitHub repo | **https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io** (công khai) |
| Website local | `http://127.0.0.1:4173/` — Xưởng thiết kế: `http://127.0.0.1:4173/studio.html` (`npm.cmd run preview` sau khi build, hoặc `npm.cmd run dev`) |
| Nhánh / deploy | `main` = source + tài liệu + bằng chứng; `gh-pages` = bản build tĩnh của `dist/` (GitHub Pages, HTTPS bắt buộc) |

## 1. Tóm tắt bàn giao

- **Đã làm được:** website tĩnh 5 trang nội dung + 404 (+ `robots.txt`, `sitemap.xml`), tiếng Việt đủ dấu, nhận diện “toà soạn in ấn gặp bản vẽ kỹ thuật” (giấy ấm / mực xanh rêu / đất nung / vàng son; Playfair Display + Be Vietnam Pro self-host WOFF2). Trưng bày 12 mẫu thật từ dự án mẫu Trà Mây (luôn dán nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”), trang Quy trình công bố số liệu QA thật + giới hạn, **Brief Builder** chạy hoàn toàn client-side, và **Xưởng thiết kế** (`studio.html`) — ứng dụng web client-side thực sự: quản lý dự án trong `localStorage`, trình biên tập Poster 1080×1350 / Infographic 1080×1620 / Bài trình bày 16:9 (5 bố cục slide, ghi chú diễn giả, 4 theme), **xuất tệp thật PNG / PDF / PPTX** ngay trong trình duyệt (PptxGenJS 4.0.1 + jsPDF 4.2.1 vendored, nạp lazy).
- **Chất lượng đã đo thật (local):** bộ kiểm thử `npm test` **91/91 đạt** (240,2 giây, `executedAt 2026-12-20T10:41:56.468Z`, sau khi sửa lỗi chữ “null” trong trình quản lý slide + thêm kiểm tra hồi quy); Playwright Test E2E **14/14 passed** (26,8 giây, bắt đầu `2026-12-20T10:42:09.603Z`); axe-core **38/38 lượt 0 vi phạm / 1.632 pass / 0 lỗi chạy** (127,7 giây, `executedAt 2026-12-20T10:44:54.932Z`); Lighthouse local 10 lượt (5 trang × mobile/desktop): **desktop Performance 100 cả 5 trang**, **mobile trung bình 92**, Accessibility/Best Practices/SEO **100 cả 10 lượt**; `npm audit` **0 lỗ hổng** trên 152 dependency dev (đã ghim `image-size` lên 2.4.0 bằng `overrides`).
- **Đã deploy & kiểm chứng production thật:** repo công khai + push `main` + nhánh `gh-pages` + GitHub Pages bật HTTPS bắt buộc (build Pages hoàn tất `2026-12-20T11:23:13Z`). Build với `SITE_URL=https://kimquan2005-a11y.github.io` sinh `canonical`, `og:url`, `og:image` tuyệt đối, `sitemap.xml` 5 URL, `robots.txt` có dòng `Sitemap:`. **Kiểm tra production 45/45 đạt, 0 lỗi** (`docs/evidence/production-check.json`, `executedAt 2026-12-20T11:25:05.325Z`): 5 trang HTTP 200 + meta/canonical/font/0 tràn ngang/0 lỗi console, 404 đúng HTTP 404, sitemap/robots/OG, video Range 206, Xưởng thiết kế mở đủ 3 dự án mẫu + sửa tiêu đề + xuất PNG/PDF/PPTX thật đọc lại đúng cấu trúc, Brief Builder tải `.txt` thật, mobile 390 không tràn ngang/0 lỗi. **Lighthouse production 10/10 lượt** (`docs/evidence/lighthouse-production-summary.json`, `executedAt 2026-12-20T11:27:58.179Z`): desktop Performance **100** (trung bình, 4/5 trang 100, `index` 99), mobile trung bình **89** (`index` 90, `mau` 88, `quy-trinh` 96, `brief` 98, `studio` 73), Accessibility/Best Practices/SEO **100 cả 10 lượt**.
- **Hạn chế chính:** `studio.html` mobile Lighthouse Perf **73 trên production** (local 78; TBT 1620 ms) do chi phí layout lần đầu + nạp module/font/canvas trên CPU throttle 4× (khi máy ấm logic ứng dụng chỉ ~40,5 ms) — đã điều tra, chưa sửa sâu. Chưa có thông tin liên hệ thật nên không có form gửi mail. PPTX mới kiểm cấu trúc OOXML/zip, chưa mở trong Microsoft PowerPoint/LibreOffice/WPS (máy không cài). Chỉ kiểm chứng trên Chrome 159 / Windows 11. PDF là raster JPEG. Dữ liệu dự án/brief chỉ nằm trong `localStorage` trình duyệt.
- **Việc còn lại của người dùng:** không bắt buộc để dùng website. Nếu muốn cập nhật nội dung: sửa `src/` (hoặc `docs/`), chạy lại test, build với `SITE_URL`, cập nhật nhánh `gh-pages` (xem mục 8). Muốn dùng tên miền riêng: mua tên miền và cấu hình Custom domain trên GitHub Pages (phát sinh chi phí — chưa làm).

## 2. Công nghệ sử dụng

| Thành phần | Công nghệ / phiên bản | Lý do chọn |
|---|---|---|
| Frontend | HTML5, CSS hiện đại (custom properties, grid, `clamp()`), JavaScript thuần (IIFE cho trang tĩnh, 7 ES module cho `studio/`), không framework | Nhẹ, không phụ thuộc runtime, dễ bảo trì, hosting tĩnh 0 ₫ |
| Xưởng thiết kế | Scene graph dùng chung (`rect`/`line`/`circle`/`text`, đo chữ bằng `canvas.measureText`) → canvas 2D (preview/PNG/PDF) + ánh xạ shape/text gốc cho PPTX | Một nguồn dựng hình duy nhất, đảm bảo preview = tệp xuất; PPTX biên tập được |
| Thư viện xuất tệp | PptxGenJS 4.0.1 (`pptxgen.bundle.js`, 450,1 KB) + jsPDF 4.2.1 (`jspdf.umd.min.js`, 410,3 KB), vendored trong `src/assets/vendor/` | Nạp lazy khi bấm xuất, không gọi mạng, không phụ thuộc CDN |
| Backend / API | **Không có** | Brief và dự án lưu `localStorage` (`ags.brief.v1`, `ags.studio.v1`); dữ liệu không rời máy người dùng |
| Database | **Không có** | Không cần cho phạm vi |
| Font / ảnh / video | Playfair Display + Be Vietnam Pro self-host **21 WOFF2** (376.456 byte) + 2 OFL; 23 biến thể WebP responsive (2.386.548 byte) + `og-cover.jpg` 1200×630; MP4 H.264 1080p 33,3 giây chỉ tải khi mở dialog | Nhẹ, không request bên thứ ba |
| Build | `node scripts/build.mjs` (copy `src → dist`, kiểm tra link/asset, chèn SEO tùy chọn khi có `SITE_URL`) | Build tĩnh zero-dependency, ~1–2 giây |
| Dev/preview server | `node scripts/serve.mjs` (Node `http` thuần, Range request cho video, 404 thật, header bảo mật cơ bản) | Chỉ dùng local, bind `127.0.0.1` |
| Test / đo | `@playwright/test` 1.66.1 (Chrome hệ thống), `@axe-core/playwright` 4.14.1 (axe-core 4.14.1), `lighthouse` 13.9.1, `sharp` | Đo thật, lưu bằng chứng JSON/ảnh trong `docs/evidence/` |
| Hosting | **GitHub Pages** — nhánh `gh-pages`, HTTPS bắt buộc, gzip + CDN GitHub (`Server: GitHub.com`, `Cache-Control: max-age=600`, HSTS `max-age=31556952`) | Miễn phí 0 ₫, tên miền mặc định `kimquan2005-a11y.github.io`, đã deploy |

## 3. Cấu trúc thư mục & tệp quan trọng

```text
projects/ai-graphic-studio/
├─ README.md                      # Giới thiệu, công nghệ, cài đặt, chạy, test, deploy, hạn chế
├─ BRIEF.md                       # Brief, phạm vi, tiêu chí R1–R13, phê duyệt Bước 5 + bổ sung
├─ HANDOFF.md                     # Báo cáo bàn giao (tệp này)
├─ package.json / package-lock.json
├─ playwright.config.mjs
├─ docs/
│  ├─ architecture.md             # Kiến trúc, luồng dữ liệu, scene graph, bảo mật, deploy
│  ├─ design-plan.md              # Hướng thiết kế, token, component, trạng thái, studio
│  ├─ test-report.md              # Báo cáo kiểm thử thật + bằng chứng
│  ├─ optimization-report.md      # Lighthouse local + production, axe, SEO, hiệu năng, cơ hội
│  ├─ design-review.md            # Rà soát thiết kế, tương phản, responsive, visual QA
│  ├─ security-review.md          # Rà soát bảo mật, quyền riêng tư, dependency
│  └─ evidence/                   # test-results.json, e2e-results.json, a11y-results.json,
│                                 # lighthouse-summary.json + lighthouse/*.json (local),
│                                 # lighthouse-production-summary.json + lighthouse-production/*.json,
│                                 # production-check.json, npm-audit-summary.json,
│                                 # image-optimization.json, screens/ (24 ảnh local + 2 ảnh production)
├─ scripts/                       # build.mjs, serve.mjs, lighthouse.mjs, capture-evidence.mjs,
│                                 # optimize-images.mjs, make-og.mjs, og-template.html
├─ src/
│  ├─ index.html, mau.html, quy-trinh.html, brief.html, studio.html, 404.html, robots.txt
│  └─ assets/{css/{styles.css,studio.css}, js/{main.js,gallery.js,brief.js,studio/*}, vendor/, fonts/, img/, video/, icons...}
├─ tests/
│  ├─ run-tests.mjs               # 91 kiểm tra (G, A–I, J1–J15)
│  ├─ a11y-check.mjs              # 38 lượt axe-core
│  ├─ helpers.mjs
│  └─ e2e/studio.spec.mjs         # 14 Playwright Test
├─ dist/                          # Build tĩnh (không commit — .gitignore); bản deploy nằm trên nhánh gh-pages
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
npm.cmd test             # tự build + 91 kiểm tra chức năng/SEO/a11y/studio (~4 phút)
npm.cmd run test:e2e     # tự build + 14 Playwright Test (~30–70 giây)
npm.cmd run test:a11y    # tự build + 38 lượt axe-core (~2,2 phút)
npm.cmd run lighthouse   # 10 lượt Lighthouse local (~2 phút)
node scripts/capture-evidence.mjs   # chụp 24 ảnh bằng chứng (cần dist/ đã build)
```

- **Biến môi trường (chỉ tên biến + mục đích):** `SITE_URL` (không bắt buộc — URL gốc thật; khi có sẽ sinh `canonical`, `og:url`, `og:image` tuyệt đối, `sitemap.xml` 5 URL, dòng `Sitemap:` trong `robots.txt`; bản deploy đã build với `https://kimquan2005-a11y.github.io`); `CHROME_PATH` (không bắt buộc — đường dẫn `chrome.exe`). Không có biến bí mật, không cần `.env`.
- **Lệnh build bản deploy:** `$env:SITE_URL = "https://kimquan2005-a11y.github.io"; npm.cmd run build` (khi xong có thể `Remove-Item Env:SITE_URL`). Build local không đặt `SITE_URL` sẽ không có canonical/sitemap — đúng thiết kế.

## 5. Tính năng theo phạm vi đã duyệt

| Mã | Yêu cầu / tính năng | Trạng thái | Cách kiểm chứng / bằng chứng |
|---|---|---|---|
| R1 | 5 trang nội dung + 404 mở được, điều hướng nội bộ đúng, không link gãy | ✅ | I1 (4 lần điều hướng đúng trang/`h1`), I2 (anchor sâu `#kiem-chung`), A8 (17 URL nội bộ kể cả fragment tồn tại), A13 (404 HTTP 404 + `noindex` + 3 lối thoát), E2E #13; production: 5 trang HTTP 200 + 404 HTTP 404 (`production-check.json`) |
| R2 | Không lỗi console/runtime/network trên mọi trang | ✅ | A4 (5/5 trang tĩnh sạch sau khi cuộn hết, trừ console 404 dự kiến của trang lỗi), C8, F10; E2E `collectErrors`; production: 0 lỗi console trên 5 trang + Xưởng thiết kế + Brief Builder + mobile 390 |
| R3 | Responsive 320/375/768/1024/1440 không tràn ngang, ảnh không vỡ | ✅ | B1–B6 (5 breakpoint × 5 trang), B7 (62 vùng chạm ≥ 44×44 px @375), J12 (Xưởng thiết kế 320–1440), E2E #12, #14; production 1440 + mobile 390 tràn ngang 0 |
| R4 | Tab năng lực đổi nội dung bằng chuột + bàn phím | ✅ | C1–C6 (7 tab ARIA, click, mũi tên/Home/End, vòng), E2E #1 |
| R5 | Gallery lọc theo danh mục, mở/đóng modal, phục hồi focus | ✅ | E1–E15, E2E #5, #6 (video 1080p lazy) |
| R6 | Brief Builder: validation, preview, đếm hoàn chỉnh, lưu nháp, khôi phục, sao chép, tải `.txt`, xóa | ✅ | F1–F18, E2E #7; production: điền ví dụ + tải `.txt` thật đọc lại có “Trà Mây” |
| R7 | Mobile menu mở/đóng, Esc, focus trả về, khóa cuộn | ✅ | D1–D6, E2E #4 |
| R8 | Accessibility: axe không vi phạm; keyboard đi hết luồng chính | ✅ | axe **38/38 lượt 0 vi phạm**, 1.632 pass, 0 lỗi chạy (`a11y-results.json`, `executedAt 2026-12-20T10:44:54.932Z`); còn 346 node “cần xem tay” (345 `color-contrast` + 1 `video-caption`), không phải vi phạm; Lighthouse Accessibility production 100 cả 10 lượt |
| R9 | Lighthouse mobile đạt ngưỡng mục tiêu (hoặc ghi rõ điểm thật + lý do) | ⚠️ ghi rõ điểm thật | Local: desktop **100 cả 5 trang**, mobile TB **92** (`studio` 78). Production: desktop TB **100** (`index` 99), mobile TB **89** (`index` 90, `mau` 88, `quy-trinh` 96, `brief` 98, `studio` **73** — TBT 1620 ms); A11y/BP/SEO 100 cả 10 lượt. Nguyên nhân `studio` mobile + hướng xử lý: `docs/optimization-report.md` |
| R10 | Không có nút/chức năng giả; dữ liệu mẫu được dán nhãn | ✅ | A9, A10, E13–E15, F11, J1 (nhãn “Dự án mẫu · Hư cấu” + ghi chú hư cấu/CC0) |
| R11 | Build `dist/` chạy được, kiểm tra asset nội bộ | ✅ | G1–G3: 74 tệp/9.864.816 byte khi không `SITE_URL`, 0 lỗi liên kết, từ chối URL sai; bản có `SITE_URL` (77 tệp trong worktree deploy, gồm `sitemap.xml`, `.nojekyll`) đã lên GitHub Pages và kiểm tra production |
| R12 | Xưởng thiết kế: quản lý dự án, trình biên tập, xuất PNG/PDF/PPTX thật, lưu trữ, lỗi | ✅ | J1–J15 (15/15, gồm J6–J8 đọc lại tệp xuất thật; J9–J11 storage hỏng/đầy/bị chặn; J14 thư viện xuất lỗi tải có phục hồi; J15 giới hạn 40 dự án), E2E #8–#12; production: sửa tiêu đề + xuất PNG 1080×1350, PDF 1 trang MediaBox 540×675, slide PNG 1920×1080, PPTX 5 slide + 5 notes + 0 media nhúng, đọc lại từ tệp tải về thật |
| R13 | GitHub repo + deploy miễn phí tên miền mặc định | ✅ | Repo công khai `kimquan2005-a11y/kimquan2005-a11y.github.io`; website **https://kimquan2005-a11y.github.io/** (GitHub Pages nhánh `gh-pages`, HTTPS bắt buộc); kiểm chứng production 45/45 (`production-check.json`), Lighthouse production 10/10 (`lighthouse-production-summary.json`) |

## 6. Kết quả kiểm thử

| Hạng mục | Kết quả thật | Lệnh / công cụ | Bằng chứng |
|---|---|---|---|
| Bộ kiểm thử chức năng/SEO/a11y/studio | **91/91 đạt**, 0 lỗi, 240,2 giây | `npm.cmd test` → `node tests/run-tests.mjs --dir dist` | `docs/evidence/test-results.json` (`executedAt 2026-12-20T10:41:56.468Z`) |
| Playwright / E2E | **14/14 passed**, 0 failed/skipped/flaky, 26,8 giây | `npm.cmd run test:e2e` (`tests/e2e/studio.spec.mjs`, Chrome hệ thống) | `docs/evidence/e2e-results.json` (`stats.startTime 2026-12-20T10:42:09.603Z`, `duration 26769.213`) |
| axe-core accessibility | **38/38 lượt 0 vi phạm**, 1.632 pass, 0 lỗi chạy, 127,7 giây | `npm.cmd run test:a11y` (axe-core 4.14.1) | `docs/evidence/a11y-results.json` (`executedAt 2026-12-20T10:44:54.932Z`) |
| Kiểm tra console/runtime (local) | 0 lỗi ngoài dự kiến trên 5 trang tĩnh + toàn bộ luồng Xưởng thiết kế; 404 có đúng 1 console 404 dự kiến | Playwright `console`/`pageerror`/`requestfailed` | A4, C8, F10; E2E `collectErrors` |
| Form & luồng chính | Brief Builder F1–F18 đạt; Xưởng thiết kế J1–J15 đạt; xuất PNG/PDF/PPTX thật được đọc lại và kiểm cấu trúc | Playwright + đọc tệp tải về | `test-results.json`, `e2e-results.json` |
| Responsive (320/375/768/1024/1440) | 0 tràn ngang trên 5 trang nội dung × 5 breakpoint; Xưởng thiết kế 0 tràn ngang 320–1440, 0 vùng chạm < 44 px @375; 404 ổn định 320/1440 | Playwright đo `scrollWidth`/`getBoundingClientRect` | B1–B7, J12, E2E #12, #14 |
| Điều hướng & liên kết | 17 URL nội bộ (kể cả fragment) tồn tại; 0 anchor chết; chuỗi điều hướng nav đúng; anchor sâu cuộn đúng mục | Playwright | A8, A9, I1, I2 |
| npm audit | 0 lỗ hổng (info/low/moderate/high/critical = 0) trên 152 dependency dev | `npm audit --json` (npm 11.21.3) | `docs/evidence/npm-audit-summary.json` (`2026-12-20T10:47:52.364Z`) |
| **Kiểm tra production (URL công khai)** | **45/45 đạt, 0 lỗi** — 5 trang HTTP 200 + title/description/1 `h1`/canonical/`og:url`/font/0 tràn ngang/0 lỗi console; 404 → HTTP 404; sitemap 5 URL; robots có Sitemap; `og-cover.jpg` 200; video Range → 206 đúng 1024 byte; studio 3 dự án mẫu, sửa poster + PNG 1080×1350 + PDF 1 trang; slides không có chữ “null”, 5 slide, PNG 1920×1080, PPTX 5 slide + 5 notes + 0 media; Brief ví dụ + tải `.txt`; mobile 390 không tràn ngang | Script Playwright trên `https://kimquan2005-a11y.github.io` | `docs/evidence/production-check.json` (`executedAt 2026-12-20T11:25:05.325Z`), ảnh `screens/production-home-1440.png`, `screens/production-studio-slides-1440.png` |
| **Lighthouse production (URL công khai)** | **10/10 lượt đo thành công**, 126,6 giây — xem bảng mục 7 | Lighthouse 13.9.1 + Chrome headless trên `https://kimquan2005-a11y.github.io` | `docs/evidence/lighthouse-production-summary.json` (`executedAt 2026-12-20T11:27:58.179Z`) + `docs/evidence/lighthouse-production/*.json` |

## 7. Tối ưu & chất lượng (chỉ số đã đo thật)

### 7.1. Lighthouse local (server tĩnh localhost, không nén)

| Hạng mục | Kết quả đo | Ghi chú |
|---|---|---|
| Performance — desktop | **100 cả 5 trang** (LCP 314–464 ms, TBT 0–60 ms, CLS 0,008–0,016) | `lighthouse-summary.json` (`executedAt 2026-12-19T11:40:52.144Z`, 10/10 lượt, 117,4 giây); `studio.html` tăng 85 → 100 nhờ sửa CLS `min-height: 100vh` cho `.studio-shell` |
| Performance — mobile | Trung bình **92**: `index` 98, `mau` 100, `quy-trinh` 92, `brief` 94, **`studio` 78** (TBT 937 ms) | Cùng lần đo; LCP 1205–1661 ms; TTFB 1–7 ms |
| A11y / Best Practices / SEO | **100 cả 10/10 lượt** | Cùng lần đo |

### 7.2. Lighthouse production (GitHub Pages: gzip, HTTP/2, CDN, HTTPS)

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

- **Trung bình production:** mobile Performance **89**, desktop **100**; Accessibility / Best Practices / SEO **100 cả 10 lượt**.
- **Đọc số liệu trung thực:** mobile production thấp hơn local ở các trang tĩnh (do TTFB mạng thật 50–317 ms so với 1–7 ms local và biến động CPU/mạng khi đo), ngược lại `index` mobile production LCP nhanh hơn (987 ms nhờ nén + CDN). Riêng `studio.html` mobile còn **73** (TBT 1620 ms) — cùng bản chất với local 78: chi phí layout lần đầu + boot module/canvas/font trên CPU throttle 4×, không phải do mạng. Chưa tối ưu sâu trong đợt này (xem mục 9).
- **Bảo mật / header quan sát từ production:** `https` bắt buộc (GitHub Pages `https_enforced: true`), HSTS `max-age=31556952`, `Server: GitHub.com`, gzip, `Cache-Control: max-age=600`. Không có CSP tùy chỉnh (giới hạn của GitHub Pages).
- **npm audit:** 0 lỗ hổng / 152 dependency dev (`npm-audit-summary.json` `2026-12-20T10:47:52.364Z`).
- Chi tiết phân tích: `docs/optimization-report.md`, `docs/test-report.md`, `docs/design-review.md`, `docs/security-review.md`.

## 8. GitHub & deploy (đã thực hiện)

- **Xác thực:** người dùng đồng ý và thực hiện xác thực thiết bị GitHub qua `gh` CLI portable v2.108.0 (đăng nhập tài khoản `kimquan2005-a11y`, token lưu trong OS keyring — **không có token/secret nào trong repo**). Sau đó `gh auth setup-git` cấu hình credential helper cho HTTPS; không còn prompt treo.
- **Repository:** `gh repo create kimquan2005-a11y/kimquan2005-a11y.github.io --public` → **https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io** (public, default branch `main`).
- **Nhánh `main`:** push commit source + tài liệu (commit `f319d46` “feat: website AI Graphic Studio + Xuong thiet ke xuat PNG/PDF/PPTX that”, 138 tệp; các commit tài liệu/bằng chứng production tiếp theo nằm trên `main`). `.gitignore` loại trừ `node_modules/`, `dist/`, `.env*`, log, artifact E2E — không có `node_modules/`/`dist/` trong repo.
- **Deploy (GitHub Pages):**
  1. Build với URL thật: `$env:SITE_URL = "https://kimquan2005-a11y.github.io"; npm.cmd run build` → `dist/` có `canonical`/`og:url`/`og:image` tuyệt đối, `sitemap.xml` 5 URL, `robots.txt` dòng `Sitemap:`.
  2. Tạo nhánh orphan `gh-pages` (worktree tạm), sao chép toàn bộ `dist/` + `.nojekyll`, commit “deploy: build tinh voi SITE_URL=https://kimquan2005-a11y.github.io (2026-12-20)” (`526d604`), push lên `origin gh-pages`.
  3. Bật Pages nguồn nhánh `gh-pages`, thư mục `/` (GitHub Pages mặc định ban đầu trỏ `main`; đã chuyển sang `gh-pages` qua API); build Pages hoàn tất lúc `2026-12-20T11:22:50Z` → `2026-12-20T11:23:13Z`, trạng thái `built`, `https_enforced: true`.
  4. Kiểm tra thực tế URL công khai: xem mục 6 (45/45 đạt) và Lighthouse production mục 7.2.
- **Ai chạy khi cần deploy/cập nhật lại:**
  ```powershell
  cd "D:\khởi nghiệp\web-studio\projects\ai-graphic-studio"
  $gh = "C:\Users\Kimqu\AppData\Local\Temp\opencode\gh-cli\bin\gh.exe"
  npm.cmd test; npm.cmd run test:e2e; npm.cmd run test:a11y   # kiểm thử lại
  $env:SITE_URL = "https://kimquan2005-a11y.github.io"; npm.cmd run build; Remove-Item Env:SITE_URL
  # cập nhật nhánh gh-pages (orphan worktree tạm) rồi push:
  #   git worktree add --orphan -b gh-pages <thư-mục-tạm> ; copy dist/* + .nojekyll ; commit ; push -u origin gh-pages
  # nếu chỉ sửa docs/tests: git add -A; git commit -m "..."; git push origin main
  ```
  Nếu phiên khác không có `gh`/keyring: đăng nhập lại bằng `gh auth login --web --hostname github.com --git-protocol https` (cần người dùng xác thực trên trình duyệt) — khi đó `git push` tự dùng credential helper đã cấu hình. Có thể xóa worktree tạm sau khi push (`git worktree remove <thư-mục-tạm>`) — **lưu ý:** worktree `C:\Users\Kimqu\AppData\Local\Temp\opencode\pages-deploy` chứa nhánh `gh-pages` đang được giữ; chỉ xóa khi không cần dùng lại.
- **Rollback:** sửa nội dung nhánh `gh-pages` về commit `526d604` (hoặc commit tốt gần nhất) rồi push lại, hoặc đổi nguồn Pages trong Settings. Lịch sử `main` giữ nguyên để đối chiếu.
- **Chi phí deploy:** 0 ₫ (GitHub repo công khai + GitHub Pages miễn phí, tên miền mặc định `*.github.io`). Không dùng thẻ thanh toán, không mua tên miền, không dùng API trả phí.

## 9. Hạn chế còn tồn tại & việc làm tiếp

| # | Hạn chế | Lý do | Hướng xử lý / việc cần người dùng |
|---:|---|---|---|
| 1 | `studio.html` mobile Lighthouse Perf **73** trên production (local 78; TBT 1620 ms / 937 ms) | Chi phí layout lần đầu + nạp module/font/canvas trên CPU throttle 4×; logic ứng dụng khi máy ấm chỉ ~40,5 ms; không phải do mạng | Đo trace production nếu muốn tối ưu sâu: trì hoãn dựng thumbnail ngoài viewport, giảm control hiển thị ban đầu, hoặc dựng sẵn ảnh thu nhỏ cho dự án mẫu — cần test kỹ, không đánh đổi chức năng |
| 2 | Chưa có thông tin liên hệ thật; không có form gửi email | Người dùng chưa cung cấp | Brief Builder cho phép sao chép/tải `.txt` để tự gửi; cập nhật khi có thông tin thật |
| 3 | Chỉ kiểm chứng trên Chrome 159 / Windows 11 | Môi trường chỉ có Chrome | Chạy thử Firefox/Safari/Edge và thiết bị di động thật; responsive đã kiểm tự động 320–1440 px |
| 4 | PPTX chưa mở thử trong Microsoft PowerPoint / LibreOffice / WPS | Máy không cài các phần mềm này | Mới kiểm cấu trúc zip/OOXML (kể cả trên tệp tải từ production): 5 slide, shape/text gốc, 5 notes, 0 ảnh nhúng, tiếng Việt; nên mở thử trên máy có PowerPoint. Font thay thế Georgia/Arial/Consolas |
| 5 | PDF là ảnh raster JPEG (chất lượng 0.92), không phải vector/CMYK | Thiết kế jsPDF trong trình duyệt | Phù hợp xuất nhanh; nếu cần in offset CMYK phải dùng quy trình chuyên nghiệp |
| 6 | Dự án Xưởng thiết kế chỉ lưu trong `localStorage` trình duyệt (tối đa 40 dự án) | Không có backend | Không đồng bộ thiết bị; xóa dữ liệu trình duyệt sẽ mất dự án; nhắc người dùng xuất tệp để lưu |
| 7 | Bộ ảnh bằng chứng local chưa có breakpoint tablet 768/1024 | Ảnh chụp local chỉ 1440/390 px (thêm 2 ảnh production 1440) | Các breakpoint này đã kiểm tự động (không tràn ngang, vùng chạm); bổ sung ảnh nếu cần hồ sơ thiết kế đầy đủ |
| 8 | 346 node axe “cần xem tay” local (không phải vi phạm) | Ký tự mũi tên `aria-hidden`, nền ảnh/hover, canvas preview studio axe không phân tích pixel, video không có caption (video không âm thanh, đã có mô tả văn bản) | Xem `docs/test-report.md`; axe chưa chạy lại trên URL production (Lighthouse Accessibility production 100 cả 10 lượt) |
| 9 | Chưa có analytics/đo người dùng thật | Không thu thập dữ liệu | Chủ ý; số hiệu năng là Lighthouse local + production, không phải RUM |
| 10 | Không có CSP tùy chỉnh trên GitHub Pages; cache asset `max-age=600` (không immutable) | Giới hạn GitHub Pages (không đặt được header tùy ý) | Nếu cần siết CSP/cache lâu dài: chuyển sang Cloudflare Pages/Vercel (cần tài khoản thêm, 0 ₫ ở gói miễn phí) |
| 11 | `dist/` không nằm trên `main` (bị `.gitignore`) — bản deploy nằm trên nhánh `gh-pages` | Tránh phình repo / lệch nguồn | Quy trình deploy đã ghi ở mục 8; bản `gh-pages` là build từ `main` với `SITE_URL` thật |

## 10. Chi phí & tài nguyên

- **Chi phí phát sinh trong dự án:** **0 ₫** — chỉ dùng công cụ mã nguồn mở/miễn phí đã cài và GitHub Pages miễn phí; không mua tên miền, không dùng dịch vụ/API trả phí, không gọi API ngoài khi chạy website.
- **Tài khoản/dịch vụ đã dùng:** tài khoản GitHub của người dùng (`kimquan2005-a11y`) sau khi người dùng tự xác thực thiết bị; `gh` CLI portable tại thư mục tạm; không tạo thêm tài khoản/hosting nào khác. Không có secret/API key nào trong repo hay tài liệu.
- **Tài nguyên chạy:** website tĩnh trên GitHub Pages (gzip + CDN); `dist/` local 74 tệp / 9.864.816 byte khi không đặt `SITE_URL` (lớn nhất là video MP4 5,35 MB chỉ tải khi mở dialog); worktree `gh-pages` 77 tệp gồm `sitemap.xml`, `.nojekyll`. Không cần server/DB.

## 11. Checklist bàn giao

- [x] Website chạy thực tế **trên Internet**: https://kimquan2005-a11y.github.io/ (và local `http://127.0.0.1:4173/`)
- [x] Source code đầy đủ trong `projects/ai-graphic-studio/` + GitHub repo công khai
- [x] Responsive desktop/tablet/mobile có bằng chứng (320/375/768/1024/1440 px, tự động + ảnh chụp + production 1440/390)
- [x] Chức năng trong phạm vi đã kiểm thử thật (91/91, 14/14 E2E, 38/38 axe; production 45/45 gồm xuất PNG/PDF/PPTX thật)
- [x] Không có nút/form/chức năng giả (A9, A10, E2E)
- [x] Không có lỗi console nghiêm trọng (local: A4, C8, F10, E2E; production: 0 lỗi)
- [x] README: cài đặt, chạy, build, test, deploy, danh sách công nghệ
- [x] Báo cáo kiểm thử + danh sách hạn chế (`docs/test-report.md`, mục 9)
- [x] Không có secret trong source/báo cáo
- [x] GitHub URL + URL deploy thật + trạng thái build/test sau deploy: repo `kimquan2005-a11y/kimquan2005-a11y.github.io`, site `https://kimquan2005-a11y.github.io/`, Pages build `built` lúc `2026-12-20T11:23:13Z`, kiểm tra production 45/45, Lighthouse production 10/10
