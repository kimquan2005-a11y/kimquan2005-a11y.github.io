# HANDOFF — Website AI Graphic Studio

| Trường | Giá trị |
|---|---|
| Dự án / slug | Website AI Graphic Studio — `/` (`ai-graphic-studio`) |
| Ngày bàn giao | `2026-12-20` |
| Người thực hiện | Autonomous Web Development Studio (`web-director`, phối hợp các vai trò kiến trúc / UI-UX / frontend / QA / security / DevOps / SEO theo mô hình trong `AGENTS.md`) |
| Trạng thái tổng | `PARTIAL` — **local hoàn tất, đã kiểm thử thật**; **deploy `BLOCKED`** ở bước đăng nhập GitHub/hosting (chủ trương deploy miễn phí đã được người dùng duyệt) |
| Thư mục source | `D:\khởi nghiệp\web-studio\projects\ai-graphic-studio\` |
| Website local | `http://127.0.0.1:4173/` — Xưởng thiết kế: `http://127.0.0.1:4173/studio.html` (`npm.cmd run preview` sau khi build, hoặc `npm.cmd run dev`) |
| Website deploy | **Chưa deploy — chưa có URL công khai** |
| GitHub repo | **Chưa có remote/push** — repo git cục bộ đã khởi tạo trên nhánh `main` (xem mục 8) |

## 1. Tóm tắt bàn giao

- **Đã làm được:** website tĩnh 5 trang nội dung + 404 (+ `robots.txt`), tiếng Việt đủ dấu, nhận diện “toà soạn in ấn gặp bản vẽ kỹ thuật” (giấy ấm / mực xanh rêu / đất nung / vàng son; Playfair Display + Be Vietnam Pro self-host WOFF2). Trưng bày 12 mẫu thật từ dự án mẫu Trà Mây (luôn dán nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”), trang Quy trình công bố số liệu QA thật + giới hạn, **Brief Builder** chạy hoàn toàn client-side, và **Xưởng thiết kế** (`studio.html`) — ứng dụng web client-side thực sự: quản lý dự án trong `localStorage`, trình biên tập Poster 1080×1350 / Infographic 1080×1620 / Bài trình bày 16:9 (5 bố cục slide, ghi chú diễn giả, 4 theme), **xuất tệp thật PNG / PDF / PPTX** ngay trong trình duyệt (PptxGenJS 4.0.1 + jsPDF 4.2.1 vendored, nạp lazy).
- **Chất lượng đã đo thật:** bộ kiểm thử `npm test` **91/91 đạt** (240,2 giây, `executedAt 2026-12-20T10:41:56.468Z`, sau khi sửa lỗi chữ “null” trong trình quản lý slide + thêm kiểm tra hồi quy); Playwright Test E2E **14/14 passed** (26,8 giây, bắt đầu `2026-12-20T10:42:09.603Z`); axe-core **38/38 lượt 0 vi phạm / 1.632 pass / 0 lỗi chạy** (127,7 giây, `executedAt 2026-12-20T10:44:54.932Z`); Lighthouse 10 lượt (5 trang × mobile/desktop): **desktop Performance 100 cả 5 trang**, **mobile trung bình 92**, Accessibility/Best Practices/SEO **100 cả 10 lượt**; `npm audit` **0 lỗ hổng** trên 152 dependency dev (đã ghim `image-size` lên 2.4.0 bằng `overrides`).
- **Chưa làm / hạn chế chính:** **chưa deploy, chưa có URL công khai, chưa tạo repo GitHub** (do chưa xác thực tài khoản GitHub/hosting). `studio.html` mobile Lighthouse Perf **78** (TBT 937 ms) do chi phí layout lần đầu + nạp module/font/canvas trên CPU throttle 4× — đã điều tra, ghi rõ, chưa sửa sâu (logic ứng dụng khi máy ấm chỉ ~40,5 ms). Chưa có thông tin liên hệ thật nên không có form gửi mail. PPTX mới kiểm cấu trúc OOXML/zip, chưa mở trong Microsoft PowerPoint/LibreOffice/WPS (máy không cài). Chỉ kiểm chứng trên Chrome 159 / Windows 11. PDF là raster JPEG.
- **Việc cần người dùng quyết định / làm:** **đăng nhập GitHub một lần** (ví dụ `gh auth login --web --hostname github.com --git-protocol https` bằng `gh` portable tại `C:\Users\Kimqu\AppData\Local\Temp\opencode\gh-cli\bin\gh.exe`), sau đó studio tiếp tục: tạo repo công khai → push `main` → deploy miễn phí tên miền mặc định (đề xuất GitHub Pages với repo `<tài-khoản>.github.io`, hoặc Cloudflare Pages / Vercel nếu người dùng chọn và đăng nhập thêm nền tảng đó) → build với `SITE_URL` → kiểm tra production thật.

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
| Hosting dự kiến | GitHub Pages (ưu tiên: dùng chung tài khoản GitHub) / Cloudflare Pages / Vercel — static `dist/` | Miễn phí 0 ₫, tên miền mặc định; **chưa deploy** |

## 3. Cấu trúc thư mục & tệp quan trọng

```text
projects/ai-graphic-studio/
├─ README.md                      # Giới thiệu, công nghệ, cài đặt, chạy, test, deploy, hạn chế
├─ BRIEF.md                       # Brief, phạm vi, tiêu chí R1–R12, phê duyệt Bước 5 + bổ sung
├─ HANDOFF.md                     # Báo cáo bàn giao (tệp này)
├─ package.json / package-lock.json
├─ playwright.config.mjs
├─ docs/
│  ├─ architecture.md             # Kiến trúc, luồng dữ liệu, scene graph, bảo mật, deploy
│  ├─ design-plan.md              # Hướng thiết kế, token, component, trạng thái, studio
│  ├─ test-report.md              # Báo cáo kiểm thử thật + bằng chứng
│  ├─ optimization-report.md      # Lighthouse 10 lượt, axe, SEO, hiệu năng, cơ hội tối ưu
│  ├─ design-review.md            # Rà soát thiết kế, tương phản, responsive, visual QA
│  ├─ security-review.md          # Rà soát bảo mật, quyền riêng tư, dependency
│  └─ evidence/                   # test-results.json, e2e-results.json, a11y-results.json,
│                                 # lighthouse-summary.json + lighthouse/*.json, npm-audit-summary.json,
│                                 # image-optimization.json, screens/ (24 ảnh)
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
├─ dist/                          # Build tĩnh 74 tệp, 9.864.816 byte (không commit — .gitignore)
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
npm.cmd test             # tự build + 91 kiểm tra chức năng/SEO/a11y/studio (~4,4 phút)
npm.cmd run test:e2e     # tự build + 14 Playwright Test (~30–70 giây)
npm.cmd run test:a11y    # tự build + 38 lượt axe-core (~2,3 phút)
npm.cmd run lighthouse   # 10 lượt Lighthouse local (~2 phút)
node scripts/capture-evidence.mjs   # chụp 24 ảnh bằng chứng (cần dist/ đã build)
```

- **Biến môi trường (chỉ tên biến + mục đích):** `SITE_URL` (không bắt buộc — URL gốc thật; khi có sẽ sinh `canonical`, `og:url`, `og:image` tuyệt đối, `sitemap.xml` 5 URL, dòng `Sitemap:` trong `robots.txt`; **hiện chưa đặt** vì chưa có URL công khai); `CHROME_PATH` (không bắt buộc — đường dẫn `chrome.exe`). Không có biến bí mật, không cần `.env`.
- **Lệnh deploy / nền tảng đề xuất:** sau khi đăng nhập GitHub — tạo repo công khai, push `main`, bật GitHub Pages (Actions hoặc nhánh `gh-pages`) với `SITE_URL` là URL Pages thật; hoặc Cloudflare Pages / Vercel (build command `npm run build`, output `dist`, đặt `SITE_URL`). Chi tiết từng bước trong `README.md` mục 6.

## 5. Tính năng theo phạm vi đã duyệt

| Mã | Yêu cầu / tính năng | Trạng thái | Cách kiểm chứng / bằng chứng |
|---|---|---|---|
| R1 | 5 trang nội dung + 404 mở được, điều hướng nội bộ đúng, không link gãy | ✅ | I1 (4 lần điều hướng đúng trang/`h1`), I2 (anchor sâu `#kiem-chung`), A8 (17 URL nội bộ kể cả fragment tồn tại), A13 (404 HTTP 404 + `noindex` + 3 lối thoát), E2E #13 |
| R2 | Không lỗi console/runtime/network trên mọi trang | ✅ | A4 (5/5 trang tĩnh sạch sau khi cuộn hết, trừ console 404 dự kiến của trang lỗi), C8, F10; E2E `collectErrors` ở tất cả luồng chính kể cả Xưởng thiết kế |
| R3 | Responsive 320/375/768/1024/1440 không tràn ngang, ảnh không vỡ | ✅ | B1–B6 (5 breakpoint × 5 trang), B7 (62 vùng chạm ≥ 44×44 px @375), J12 (Xưởng thiết kế 320–1440: 0 tràn ngang, 0 vùng chạm < 44 px @375), E2E #12, #14 |
| R4 | Tab năng lực đổi nội dung bằng chuột + bàn phím | ✅ | C1–C6 (7 tab ARIA, click, mũi tên/Home/End, vòng), E2E #1 |
| R5 | Gallery lọc theo danh mục, mở/đóng modal, phục hồi focus | ✅ | E1–E15, E2E #5, #6 (video 1080p lazy) |
| R6 | Brief Builder: validation, preview, đếm hoàn chỉnh, lưu nháp, khôi phục, sao chép, tải `.txt`, xóa | ✅ | F1–F18, E2E #7 |
| R7 | Mobile menu mở/đóng, Esc, focus trả về, khóa cuộn | ✅ | D1–D6, E2E #4 |
| R8 | Accessibility: axe không vi phạm; keyboard đi hết luồng chính | ✅ | axe **38/38 lượt 0 vi phạm**, 1.632 pass, 0 lỗi chạy (`a11y-results.json`, `executedAt 2026-12-20T10:44:54.932Z`); còn 346 node “cần xem tay” (345 `color-contrast` + 1 `video-caption`), không phải vi phạm |
| R9 | Lighthouse mobile đạt ngưỡng mục tiêu (hoặc ghi rõ điểm thật + lý do) | ⚠️ có điều kiện | Desktop **100 cả 5 trang**; mobile trung bình **92**, A11y/BP/SEO 100 cả 10 lượt; 4/5 trang mobile Perf 92–100, riêng `studio.html` **78** (TBT 937 ms) — điều tra trace + ghi rõ trong `docs/optimization-report.md` mục 1.2 |
| R10 | Không có nút/chức năng giả; dữ liệu mẫu được dán nhãn | ✅ | A9, A10, E13–E15, F11, J1 (nhãn “Dự án mẫu · Hư cấu” + ghi chú hư cấu/CC0) |
| R11 | Build `dist/` chạy được, kiểm tra asset nội bộ | ✅ | G1–G3: 74 tệp, 9.864.816 byte, 0 lỗi liên kết, không canonical/sitemap khi thiếu `SITE_URL`, từ chối URL sai; mọi test chạy trên `dist/` |
| R12 | Xưởng thiết kế: quản lý dự án, trình biên tập, xuất PNG/PDF/PPTX thật, lưu trữ, lỗi | ✅ | J1–J15 (15/15, gồm J6–J8 đọc lại tệp xuất thật: PNG đúng kích thước, PDF đúng trang/MediaBox, PPTX 5 slide native + 5 notes + 0 ảnh nhúng; J9–J11 storage hỏng/đầy/bị chặn; J14 thư viện xuất lỗi tải có phục hồi; J15 giới hạn 40 dự án), E2E #8–#12 |
| R13 | GitHub repo + deploy miễn phí tên miền mặc định (bổ sung theo yêu cầu người dùng) | ⛔ `BLOCKED` | Chủ trương đã được người dùng duyệt; repo cục bộ sẵn sàng trên `main`; **chưa thể tạo remote/push/deploy do chưa đăng nhập GitHub** — xem mục 8 |

## 6. Kết quả kiểm thử

| Hạng mục | Kết quả thật | Lệnh / công cụ | Bằng chứng |
|---|---|---|---|
| Bộ kiểm thử chức năng/SEO/a11y/studio | **91/91 đạt**, 0 lỗi, 240,2 giây | `npm.cmd test` → `node tests/run-tests.mjs --dir dist` | `docs/evidence/test-results.json` (`executedAt 2026-12-20T10:41:56.468Z`) |
| Playwright / E2E | **14/14 passed**, 0 failed/skipped/flaky, 26,8 giây | `npm.cmd run test:e2e` (`tests/e2e/studio.spec.mjs`, Chrome hệ thống) | `docs/evidence/e2e-results.json` (`stats.startTime 2026-12-20T10:42:09.603Z`, `duration 26769.213`) |
| axe-core accessibility | **38/38 lượt 0 vi phạm**, 1.632 pass, 0 lỗi chạy, 127,7 giây | `npm.cmd run test:a11y` (axe-core 4.14.1) | `docs/evidence/a11y-results.json` (`executedAt 2026-12-20T10:44:54.932Z`) |
| Kiểm tra console/runtime | 0 lỗi ngoài dự kiến trên 5 trang tĩnh + toàn bộ luồng Xưởng thiết kế; 404 có đúng 1 console 404 dự kiến | Playwright `console`/`pageerror`/`requestfailed` | A4, C8, F10; E2E `collectErrors` |
| Form & luồng chính | Brief Builder F1–F18 đạt; Xưởng thiết kế J1–J15 đạt; xuất PNG/PDF/PPTX thật được đọc lại và kiểm cấu trúc | Playwright + đọc tệp tải về | `test-results.json`, `e2e-results.json` |
| Responsive (320/375/768/1024/1440) | 0 tràn ngang trên 5 trang nội dung × 5 breakpoint; Xưởng thiết kế 0 tràn ngang 320–1440, 0 vùng chạm < 44 px @375; 404 ổn định 320/1440 | Playwright đo `scrollWidth`/`getBoundingClientRect` | B1–B7, J12, E2E #12, #14 |
| Điều hướng & liên kết | 17 URL nội bộ (kể cả fragment) tồn tại; 0 anchor chết; chuỗi điều hướng nav đúng; anchor sâu cuộn đúng mục | Playwright | A8, A9, I1, I2 |
| npm audit | 0 lỗ hổng (info/low/moderate/high/critical = 0) trên 152 dependency dev | `npm audit --json` (npm 11.21.3) | `docs/evidence/npm-audit-summary.json` (`2026-12-20T10:47:52.364Z`) |

## 7. Tối ưu & chất lượng (chỉ số đã đo thật)

| Hạng mục | Kết quả đo | Công cụ / điều kiện đo | Ghi chú |
|---|---|---|---|
| Performance — Lighthouse desktop | **100 cả 5 trang** (LCP 314–464 ms, TBT 0–60 ms, CLS 0,008–0,016) | Lighthouse 13.9.1, Chrome hệ thống, server localhost không nén/không CDN, `Cache-Control: no-store` | `docs/evidence/lighthouse-summary.json` (`executedAt 2026-12-19T11:40:52.144Z`, 10/10 lượt, 117,4 giây); `studio.html` tăng 85 → 100 nhờ sửa CLS `min-height: 100vh` cho `.studio-shell` |
| Performance — Lighthouse mobile | Trung bình **92**: `index` 98, `mau` 100, `quy-trinh` 92, `brief` 94, **`studio` 78** (TBT 937 ms) | cùng lần đo trên | Điểm dao động giữa các lần đo localhost; ghi đúng số lần chạy cuối. Phân tích TBT studio: layout lần đầu + boot module/font/canvas trên CPU throttle 4×; khi máy ấm logic ứng dụng ~40,5 ms (dom 8,4 / build 14,9 / paint 16,8). Chưa đo trên hosting thật |
| Accessibility | axe **38 lượt 0 vi phạm** (1.632 pass); 346 node incomplete (345 `color-contrast` + 1 `video-caption`); bàn phím đầy đủ; bẫy focus dialog 12 lần Tab | axe-core 4.14.1 (`@axe-core/playwright`) + Playwright | Đã sửa `label-content-name-mismatch` (brand, nút slide), `scrollable-region-focusable` (marquee reduced-motion); canvas preview studio axe không phân tích pixel |
| SEO | 6 trang có title/description riêng, `lang=vi`, 1 `h1`/trang; JSON-LD hợp lệ; 17 URL nội bộ tồn tại; 404 noindex; Lighthouse SEO 100 cả 10/10 lượt | Bộ test A1–A14, G1–G3; Lighthouse | Chưa có canonical/sitemap/`og:url` tuyệt đối vì chưa có `SITE_URL` — sinh tự động khi build với URL thật |
| Security | 0 secret; 0 lỗ hổng dependency (152 dev); không `innerHTML`/`eval` với dữ liệu người dùng (DOM API + `textContent`); dữ liệu chỉ ở `localStorage`, không gọi mạng; thư viện xuất vendored không CDN | Rà soát mã + `npm audit` + test XSS F13/F14, J3, J9 | Chi tiết `docs/security-review.md`; CSP/HSTS/cache/CDN chỉ cấu hình được sau khi deploy |
| Chất lượng dữ liệu / nội dung | 12 mẫu thật có credit CC0; nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0” ở gallery, modal, footer, thẻ dự án mẫu; không liên hệ/khách hàng/giá bán bịa đặt | Test A10, E13–E15, F11, J1 | — |

## 8. GitHub & deploy (chưa thực hiện — `BLOCKED`)

- **Repository URL:** chưa có (chưa tạo remote, chưa push).
- **Trạng thái local:** `git init -b main` đã chạy trong `projects/ai-graphic-studio/`; `.gitignore` loại trừ `node_modules/`, `dist/`, `.env*`, log, artifact E2E. **Commit cục bộ mới nhất trên nhánh `main`** (xem `git log -1`; 138 tệp, 0 tệp bị bỏ sót ngoài ignore). Không có secret nào trong repo.
- **Commit/branch đã push:** chưa push — không có remote.
- **Nguyên nhân `BLOCKED`:** `gh` portable v2.108.0 tại `C:\Users\Kimqu\AppData\Local\Temp\opencode\gh-cli\bin\gh.exe` chưa đăng nhập (`gh auth status` → not logged into any GitHub hosts); git credential helper không có credential dùng được ở chế độ không tương tác; máy chưa cài `vercel`/`wrangler`/`cloudflared`. Đăng nhập GitHub cần người dùng xác thực tài khoản (mã thiết bị/2FA) — studio không thể tự làm thay.
- **Nền tảng deploy dự kiến:** GitHub Pages (đề xuất — chỉ cần tài khoản GitHub, 0 ₫; repo `<tài-khoản>.github.io` cho miền gốc `https://<tài-khoản>.github.io/` để đường dẫn gốc trong `dist/404.html` hoạt động không cần sửa base path; hoặc project page cần xử lý base path trước), hoặc Cloudflare Pages / Vercel (cần đăng nhập thêm nền tảng tương ứng).
- **Trạng thái build/deploy:** chưa deploy. Khi có xác thực: tạo repo → push `main` → deploy `dist/` → build lại với `SITE_URL` thật → kiểm tra production.
- **Kiểm tra sau deploy (chưa chạy — không có URL thật):** sẽ kiểm HTTP 200, nội dung, asset, console, video Range request, Brief Builder, Xưởng thiết kế (tạo/sửa/xuất PNG/PDF/PPTX) trên URL công khai, mobile 390, và đo lại Lighthouse production; ghi URL + kết quả vào `HANDOFF.md`/`README.md`.
- **Bằng chứng:** không có URL/lệnh deploy thật nào được ghi ở đây để tránh bịa đặt.

## 9. Hạn chế còn tồn tại & việc làm tiếp

| # | Hạn chế | Lý do | Hướng xử lý / việc cần người dùng |
|---:|---|---|---|
| 1 | Chưa deploy, chưa có repo GitHub/URL công khai | Chưa đăng nhập được GitHub/hosting | Người dùng chạy `gh auth login --web --hostname github.com --git-protocol https` (hoặc đồng ý để studio khởi chạy lệnh lấy device code) → studio tạo repo, push, deploy, kiểm tra production |
| 2 | `studio.html` mobile Lighthouse Perf 78 (TBT 937 ms) | Chi phí layout lần đầu + nạp module/font/canvas trên CPU throttle 4×; logic ứng dụng ấm chỉ ~40,5 ms | Đo lại trên hosting thật có nén/CDN; nếu vẫn thấp: trì hoãn dựng thumbnail ngoài viewport hoặc giảm control hiển thị ban đầu — cần test kỹ, không đánh đổi chức năng |
| 3 | Chưa có thông tin liên hệ thật; không có form gửi email | Người dùng chưa cung cấp | Brief Builder cho phép sao chép/tải `.txt` để tự gửi; cập nhật khi có thông tin thật |
| 4 | Chưa có domain thật → bản build hiện tại không có canonical, `og:url` tuyệt đối, `sitemap.xml` | Chưa deploy | Build lại với `SITE_URL` sau khi có URL; submit sitemap nếu muốn |
| 5 | Chỉ kiểm chứng trên Chrome 159 / Windows 11 | Môi trường chỉ có Chrome | Chạy thử Firefox/Safari/Edge và thiết bị di động thật; responsive đã kiểm tự động 320–1440 px |
| 6 | PPTX chưa mở thử trong Microsoft PowerPoint / LibreOffice / WPS | Máy không cài các phần mềm này | Mới kiểm cấu trúc zip/OOXML: 5 slide, shape/text gốc, 5 notes, 0 ảnh nhúng, tiếng Việt; nên mở thử trên máy có PowerPoint. Font thay thế Georgia/Arial/Consolas |
| 7 | PDF là ảnh raster JPEG (chất lượng 0.92), không phải vector/CMYK | Thiết kế jsPDF trong trình duyệt | Phù hợp xuất nhanh; nếu cần in offset CMYK phải dùng quy trình chuyên nghiệp |
| 8 | Dự án Xưởng thiết kế chỉ lưu trong `localStorage` trình duyệt (tối đa 40 dự án) | Không có backend | Không đồng bộ thiết bị; xóa dữ liệu trình duyệt sẽ mất dự án; nhắc người dùng xuất tệp để lưu |
| 9 | Bộ ảnh bằng chứng chưa có breakpoint tablet 768/1024 | Ảnh chụp bằng chứng chỉ 1440/390 px | Các breakpoint này đã kiểm tự động (không tràn ngang, vùng chạm); bổ sung ảnh nếu cần hồ sơ thiết kế đầy đủ |
| 10 | 346 node axe “cần xem tay” (không phải vi phạm) | Ký tự mũi tên `aria-hidden`, nền ảnh/hover, canvas preview studio axe không phân tích pixel, video không có caption (video không âm thanh, đã có mô tả văn bản) | Xem `docs/test-report.md`; nếu thêm âm thanh cho video phải bổ sung caption/transcript |
| 11 | Chưa có analytics/đo người dùng thật | Không thu thập dữ liệu | Chủ ý; mọi số hiệu năng hiện là Lighthouse localhost |

## 10. Chi phí & tài nguyên

- **Chi phí phát sinh trong dự án:** **0 ₫** — chỉ dùng công cụ mã nguồn mở/miễn phí đã cài; không mua tên miền, không dùng dịch vụ/API trả phí, không gọi API ngoài khi chạy website.
- **Dịch vụ/tài khoản đã dùng:** không đăng nhập/kết nối tài khoản GitHub hay hosting nào; `gh` CLI portable tải về thư mục tạm nhưng chưa đăng nhập; không có secret/API key nào được tạo hay lưu.
- **Tài nguyên chạy:** website tĩnh `dist/` 74 tệp / 9.864.816 byte (lớn nhất là video MP4 5,35 MB chỉ tải khi mở dialog); không cần server/DB.

## 11. Checklist bàn giao

- [x] Website chạy thực tế và đã kiểm tra (local `http://127.0.0.1:4173/` — **chưa có URL công khai**)
- [x] Source code đầy đủ trong `projects/ai-graphic-studio/`
- [x] Responsive desktop/tablet/mobile có bằng chứng (320/375/768/1024/1440 px, tự động + ảnh chụp)
- [x] Chức năng trong phạm vi đã kiểm thử thật (91/91, 14/14 E2E, 38/38 axe)
- [x] Không có nút/form/chức năng giả (A9, A10, E2E)
- [x] Không có lỗi console nghiêm trọng (A4, C8, F10, E2E)
- [x] README: cài đặt, chạy, build, test, deploy, danh sách công nghệ
- [x] Báo cáo kiểm thử + danh sách hạn chế (`docs/test-report.md`, mục 9)
- [x] Không có secret trong source/báo cáo
- [ ] (Nếu deploy) GitHub URL + URL deploy thật + trạng thái build/test thật — **`BLOCKED`**: chờ người dùng đăng nhập GitHub; chưa có URL nào được tạo
