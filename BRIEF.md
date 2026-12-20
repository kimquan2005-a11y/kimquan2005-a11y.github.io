# BRIEF — Website AI Graphic Studio

| Trường | Giá trị |
|---|---|
| Slug dự án | `ai-graphic-studio` |
| Tên website / thương hiệu | AI Graphic Studio — Xưởng thiết kế & trình bày |
| Ngày tạo / cập nhật | 2026-12-19 (tạo) · 2026-12-20 (cập nhật bằng chứng kiểm thử + deploy production cuối) |
| Người yêu cầu | Chủ dự án `D:\khởi nghiệp` (yêu cầu qua OpenCode) |
| Trạng thái brief | `APPROVED` (người dùng yêu cầu rõ: “làm xong thì xây web luôn nhé, không cần tôi duyệt”) |

## 1. Yêu cầu & mục tiêu kinh doanh

- **Bối cảnh:** `AI-GRAPHIC-STUDIO` đã hoàn tất GĐ0–GĐ4: xưởng thiết kế đồ hoạ & trình bày chạy cục bộ trên Windows, xuất tệp thật (PNG, PDF, PPTX biên tập được có animation OOXML, SVG, catalogue, MP4 1080p) và kiểm định bằng Visual QA. Dự án mẫu `tra-may-campaign` + `tra-may-motion` (thương hiệu hư cấu Trà Mây, ảnh CC0) đã có bằng chứng kiểm thử thật.
- **Website này là gì:** website giới thiệu năng lực của AI Graphic Studio, trưng bày hồ sơ mẫu thật (có ghi rõ là dự án mẫu), công bố quy trình + giới hạn kỹ thuật trung thực, cung cấp công cụ lập brief chạy hoàn toàn trong trình duyệt, và **Xưởng thiết kế** — ứng dụng client-side tạo poster, infographic, bài trình bày rồi xuất PNG/PDF/PPTX thật.
- **Mục tiêu chính:** giúp khách hàng/đối tác hiểu rõ xưởng làm được gì, bằng chứng nào, giới hạn nào; tạo brief rõ ràng để bắt đầu trao đổi.
- **CTA chính:** “Tạo brief cho dự án” → `brief.html` (hoạt động thật, không gửi dữ liệu đi đâu).
- **CTA phụ:** “Xem hồ sơ mẫu” → `mau.html`; “Mở Xưởng thiết kế” → `studio.html` (ứng dụng tạo và xuất tệp thật trong trình duyệt).
- **Không có trong phạm vi:** form gửi email/backend, thanh toán, đăng nhập, CMS, số liệu khách hàng/traffic giả, testimonial giả, giá bán giả, thông tin liên hệ giả.

## 2. Đối tượng & nội dung

- **Khách hàng mục tiêu:** chủ doanh nghiệp nhỏ/vừa, đội marketing/sự kiện, nhà sáng lập cần bộ ấn phẩm chiến dịch và bài trình bày đồng bộ, coi trọng bằng chứng kỹ thuật và sự minh bạch.
- **Ngôn ngữ:** tiếng Việt đủ dấu (giữ thuật ngữ kỹ thuật khi cần).
- **Tone:** điềm tĩnh, chuyên môn, thẳng thắn, có cá tính biên tập; không cường điệu, không hứa hẹn.
- **Nội dung thật:** số liệu QA lấy từ `projects/tra-may-campaign/qa/qa-report.json` (31 kiểm tra: 30 đạt, 1 cảnh báo, 0 lỗi — 2026-12-19 11:19:32) và `projects/tra-may-motion/qa/qa-report.json` (17 kiểm tra: 16 đạt, 1 cảnh báo, 0 lỗi — 2026-12-19 11:19:09); ảnh/font/video lấy từ đầu ra thật của `AI-GRAPHIC-STUDIO`.
- **Dữ liệu mẫu:** thương hiệu Trà Mây, sản phẩm, giá, nhân vật và số liệu thị trường là **hư cấu**; ảnh minh hoạ CC0 (Bacthai20/Wikimedia Commons, rawpixel) — luôn ghi rõ trong gallery và chân trang.
- **Liên hệ:** chưa có thông tin liên hệ thật do người dùng chưa cung cấp → không bịa email/số điện thoại; brief builder cho phép sao chép/tải tệp để người dùng tự gửi qua kênh của mình.

## 3. Phạm vi trang & tính năng

| # | Trang / tính năng | Trong phạm vi? | Ghi chú & trạng thái |
|---:|---|---|---|
| 1 | `index.html` — Trang chủ | ☑ | Hero, dải định dạng, khám phá 7 đầu ra (tab), mẫu nổi bật, case study Trà Mây, quy trình, FAQ minh bạch, CTA |
| 2 | `mau.html` — Hồ sơ mẫu | ☑ | Bộ lọc danh mục, 12 thẻ mẫu thật, modal chi tiết (dialog), video motion 1080p, ghi công CC0 |
| 3 | `quy-trinh.html` — Quy trình & kiểm chứng | ☑ | 6 chặng, ma trận đầu ra, số liệu QA thật, giới hạn đã biết, công nghệ |
| 4 | `brief.html` — Công cụ lập brief | ☑ | Form có validation, xem trước trực tiếp, đếm mức hoàn chỉnh, lưu nháp localStorage, sao chép, tải `.txt`, xóa form, ví dụ mẫu |
| 5 | `studio.html` — Xưởng thiết kế (ứng dụng web client-side) | ☑ | Quản lý dự án (mẫu Trà Mây + tạo mới/đổi tên/nhân bản/xóa/lọc, tối đa 40 dự án), trình biên tập Poster 1080×1350 / Infographic 1080×1620 / Bài trình bày 16:9 (5 bố cục slide, ghi chú diễn giả, 4 theme), xuất PNG / PDF / PPTX thật ngay trong trình duyệt, lưu `localStorage` |
| 6 | `404.html` | ☑ | Trang lỗi tĩnh 3 lối thoát; server trả HTTP 404 |
| 7 | Menu mobile, skip link, focus states, `prefers-reduced-motion` | ☑ | Kiểm thử bàn phím + axe |
| 8 | Backend / database / auth | ☐ | Không cần cho phạm vi tĩnh; Brief Builder và Xưởng thiết kế chạy hoàn toàn client-side |
| 9 | GitHub repo + deploy công khai (miễn phí, tên miền mặc định) | ☑ đã duyệt — ✅ hoàn tất | Người dùng đã đồng ý tạo repo, push và deploy miễn phí; đã xác thực GitHub (`kimquan2005-a11y`), tạo repo công khai **https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io**, push `main`, deploy nhánh `gh-pages` qua GitHub Pages — website công khai **https://kimquan2005-a11y.github.io/** (HTTPS bắt buộc) |

- **Trạng thái bắt buộc:** loading video (poster + preload metadata), empty (bộ lọc không có kết quả — có thông báo; preview brief chưa điền), error (validation form + thông báo lỗi cụ thể), 404, trạng thái sao chép thành công/thất bại.
- **Backend/database/auth:** không cần thiết.

## 4. Yêu cầu thiết kế

- **Hướng:** “Toà soạn in ấn gặp bản vẽ kỹ thuật” — nền giấy ấm, mực xanh rêu sâu, nhấn đất nung & vàng son; đường kẻ mảnh, dấu crop/registration, số thứ tự biên tập; không gradient tím, không glassmorphism, không glow, không card bo tròn đồng loạt.
- **Typography:** Playfair Display (display, tương phản cao, có italic) + Be Vietnam Pro (nội dung/UI), nhãn kỹ thuật dùng monospace hệ thống. Tối đa 2 họ font tải về, self-host WOFF2 OFL (21 tệp, 376.456 byte).
- **Bố cục:** lưới 12 cột, bất đối xứng, khoảng trắng rộng, đường kẻ 1px, số thứ tự lớn; mobile xếp lại có chủ đích, không chỉ thu nhỏ.
- **Motion:** fade-up nhẹ khi cuộn, underline mượt, marquee dải định dạng có nút pause (hover/focus) và dừng khi `prefers-reduced-motion`.
- **Tránh:** hero căn giữa + 3 card giống nhau, bóng đổ nặng, icon trang trí vô nghĩa, màu không đạt tương phản, chữ tràn.

## 5. Kỹ thuật & triển khai

- **Stack:** HTML5 + CSS hiện đại (custom properties, grid, clamp) + JavaScript thuần (không framework; ES module cho Xưởng thiết kế) → build bằng script Node nội bộ (copy `src/` → `dist/`, kiểm tra asset nội bộ, tùy chọn chèn canonical/sitemap khi có `SITE_URL`). Không phụ thuộc runtime. Xưởng thiết kế dùng chung một scene graph (rect/line/circle/text) để vẽ canvas (preview/PNG/PDF) và ánh xạ sang shape/text gốc cho PPTX.
- **Dev tooling:** Node 26.15.1; `@playwright/test` + `@axe-core/playwright` (kiểm thử E2E/a11y trên Chrome hệ thống), `lighthouse` (đo thật), `sharp` (tối ưu ảnh), `pptxgenjs` + `jspdf` (nguồn sinh bundle vendor). Tất cả devDependency, không gửi lên production.
- **Thư viện xuất tệp:** PptxGenJS 4.0.1 (`pptxgen.bundle.js`, 450,1 KB) + jsPDF 4.2.1 (`jspdf.umd.min.js`, 410,3 KB) vendored trong `src/assets/vendor/`, nạp lazy khi bấm xuất, không gọi mạng.
- **Dữ liệu:** nội dung tĩnh trong HTML; Brief Builder lưu nháp `localStorage` khóa `ags.brief.v1`; Xưởng thiết kế lưu dự án `localStorage` khóa `ags.studio.v1` trên máy người dùng.
- **Hosting đã dùng:** GitHub Pages (static, nhánh `gh-pages`, HTTPS bắt buộc, gzip + CDN) tại **https://kimquan2005-a11y.github.io/**; chi phí 0 ₫, tên miền mặc định. Build bản deploy với `SITE_URL=https://kimquan2005-a11y.github.io` sinh canonical/`og:url`/`og:image` tuyệt đối/`sitemap.xml`/`robots.txt`.
- **Biến môi trường (chỉ tên biến):** `SITE_URL` (tùy chọn khi build để sinh canonical/sitemap; để trống nếu chưa có tên miền).
- **Cấu trúc:** `src/{*.html,assets/{css,js,img,fonts,video}}` → `dist/`; `scripts/`; `tests/`; `docs/`.

## 6. Yêu cầu phi chức năng

- **Performance:** ảnh WebP responsive + `width/height`, lazy-load dưới màn hình đầu; JS nhỏ; font self-host WOFF2 `swap` + preload 4 tệp chính; thư viện xuất tệp nạp lazy; mục tiêu Lighthouse mobile Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95 (đo thật, ghi kết quả thật — xem R9).
- **Accessibility (WCAG 2.2 AA):** semantic landmarks, skip link, heading đúng cấp, keyboard đầy đủ, focus visible, modal bẫy focus, form label/error, tương phản ≥ 4.5:1, reduced motion, vùng chạm ≥ 44px.
- **SEO:** title/description duy nhất, Open Graph/Twitter, JSON-LD đúng nội dung (FAQ), heading, ảnh alt, internal link, robots, sitemap khi có `SITE_URL`.
- **Security:** không secret; không dùng `innerHTML` với dữ liệu người dùng (chỉ `textContent`); không gửi dữ liệu form; không tải tài nguyên bên thứ ba; không có form giả.
- **Thiết bị:** 320, 375, 768, 1024, 1440 px; Chrome (chính), kiểm tra thêm Edge/Firefox nếu có.

## 7. Rủi ro & giả định

| Rủi ro / giả định | Ảnh hưởng | Giảm thiểu / cách xác nhận |
|---|---|---|
| Chưa có thông tin liên hệ/domain thật | Không thể gắn CTA gửi mail/canonical tuyệt đối | Không bịa; brief builder tự sao chép/tải tệp; canonical/sitemap sinh khi có `SITE_URL`; ghi rõ trong README/HANDOFF |
| Nội dung mẫu dễ bị hiểu là khách hàng thật | Sai lệch niềm tin | Nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0” ở đầu gallery, từng modal và footer |
| Font đã nén WOFF2 (21 tệp, 376.456 byte) | — (đã xử lý) | Preload 4 tệp chính, `font-display: swap`, subset theo `unicode-range`; kiểm tra render tiếng Việt qua ảnh chụp + test |
| Lighthouse trên local server không nén | Điểm thấp hơn thực tế khi deploy; dao động giữa các lần đo | Đã đo lại trên hosting thật: Lighthouse production 10/10 lượt — desktop TB 100 (`index` 99), mobile TB 89 (`index` 90, `mau` 88, `quy-trinh` 96, `brief` 98, `studio` 73), A11y/BP/SEO 100 cả 10 lượt (`docs/evidence/lighthouse-production-summary.json`); ghi rõ số thật, không suy diễn |
| Mobile Performance `studio.html` thấp (local 78 / production 73) | Trải nghiệm mobile yếu hơn nếu máy chậm | Ghi rõ số thật + điều tra trace (layout lần đầu + boot module/font/canvas trên CPU throttle 4×); chức năng vẫn hoạt động; hướng tối ưu sâu ghi ở `docs/optimization-report.md` mục 6, chưa làm để không đánh đổi chức năng |
| Xác thực GitHub cần tài khoản người dùng | Không thể tự đăng nhập thay | Người dùng đã xác thực thiết bị qua `gh auth login --web`; token lưu OS keyring, không có secret trong repo |

## 8. Kế hoạch kiểm thử & tiêu chí nghiệm thu

| Mã | Tiêu chí nghiệm thu | Cách kiểm chứng | Trạng thái |
|---|---|---|---|
| R1 | 5 trang nội dung + 404 mở được, điều hướng nội bộ đúng, không link gãy | Playwright + kiểm tra link tĩnh | ✅ Đạt — I1 (4 lần điều hướng đúng trang/h1), I2 (anchor sâu `#kiem-chung`), A8 (17 URL nội bộ kể cả fragment tồn tại), A13 (404 HTTP 404 + 3 lối thoát), E2E #13 |
| R2 | Không lỗi console/runtime/network trên mọi trang | Playwright lắng nghe `console`/`pageerror`/`requestfailed` | ✅ Đạt — A4: 5/5 trang tĩnh sạch sau khi cuộn hết (trừ console 404 dự kiến của trang lỗi) + C8 (0 lỗi sau chuỗi tương tác trang chủ) + F10 (0 lỗi sau khi xóa nháp & tải lại); E2E `collectErrors` xác nhận 0 lỗi ở các luồng chính (tab/FAQ/nav, menu mobile, gallery/dialog/video, brief, 404, Xưởng thiết kế) |
| R3 | Responsive 320/375/768/1024/1440 không tràn ngang, ảnh không vỡ | Playwright đo `scrollWidth <= innerWidth` + chụp ảnh | ✅ Đạt — B1–B6: 0 tràn ngang tại 5 breakpoint × 5 trang; J12: Xưởng thiết kế (bàn làm việc + poster/infographic/slides + đổi tên/xác nhận xóa) 0 tràn ngang 320–1440, 0 vùng chạm < 44 px tại 375; E2E #9 @320; B7: 62 vùng chạm ≥ 44×44 px @375; ảnh có width/height/alt (A5) |
| R4 | Tab năng lực đổi nội dung bằng chuột + bàn phím | Playwright click + ArrowRight/Home/End | ✅ Đạt — C1–C6 (7 tab ARIA, click, mũi tên/Home/End, vòng); E2E #1 |
| R5 | Gallery lọc theo danh mục, mở/đóng modal, phục hồi focus | Playwright + axe | ✅ Đạt — E1–E15, E2E #5 (lọc, dialog, focus trả về) và #6 (video 1080p lazy) |
| R6 | Brief builder: validation, preview, đếm hoàn chỉnh, lưu nháp, khôi phục, sao chép, tải `.txt`, xóa | Playwright | ✅ Đạt — F1–F18 (18/18, gồm lưu nháp F8, xóa 2 bước F9–F10, ví dụ mẫu F11, sao chép F12, XSS F13–F14, nháp hỏng/bị chặn F15–F16, autosave F17, giới hạn F18), E2E #7 |
| R7 | Mobile menu mở/đóng, Esc, focus trả về, khóa cuộn | Playwright viewport 375 | ✅ Đạt — D1–D6, E2E #4 |
| R8 | Accessibility: axe không vi phạm serious/critical; keyboard đi hết luồng chính | `@axe-core/playwright` + test bàn phím | ✅ Đạt — 38/38 lượt axe 0 vi phạm (critical/serious/moderate/minor = 0), 1.632 pass, 0 lỗi chạy; bẫy focus dialog 12 lần Tab; reduced-motion H1–H2; Xưởng thiết kế 12 trạng thái (8 desktop + 4 mobile 390). Còn “cần xem tay” (incomplete, không phải vi phạm): 345 node `color-contrast` (chủ yếu ký tự mũi tên `aria-hidden` + canvas preview) + 1 node `video-caption` (video không âm thanh, đã có mô tả văn bản) — ghi trong `docs/test-report.md` |
| R9 | Lighthouse mobile đạt ngưỡng mục tiêu (hoặc ghi rõ điểm thật + lý do) | `lighthouse` CLI trên server local | ⚠️ Đạt có điều kiện — Desktop **100 cả 5/5 trang** (A11y/BP/SEO 100, CLS 0,008–0,016). Mobile trung bình **92** (A11y/BP/SEO 100 cả 10 lượt); 4/5 trang Performance 92–100 (`index` 98, `mau` 100, `quy-trinh` 92, `brief` 94), riêng **`studio.html` 78** (< 90) do TBT 937 ms — chi phí layout lần đầu + nạp module/font/canvas trên CPU throttle 4× (khi máy ấm logic ứng dụng chỉ ~40,5 ms). Đã điều tra bằng trace, ghi rõ số thật + nguyên nhân trong `docs/optimization-report.md` |
| R10 | Không có nút/chức năng giả; dữ liệu mẫu được dán nhãn | Rà soát + test nội dung | ✅ Đạt — A9 (không anchor chết/button thiếu type), A10 (nhãn trung thực dự án mẫu/hư cấu/CC0, không mailto/tel/placeholder), E13 (12/12 mẫu mở dialog có credit), E14 (5 nguồn CC0, link ngoài `noopener`), E15 (12/12 template có nhãn “Dự án mẫu”), F11 (ví dụ mẫu có nhãn hư cấu), J1 (3 dự án mẫu gắn nhãn “Dự án mẫu · Hư cấu” + ghi chú hư cấu/CC0) |
| R11 | Build `dist/` chạy được, kiểm tra asset nội bộ | `npm run build` + preview + test trên `dist/` | ✅ Đạt — G1–G3: 74 tệp (9.864.816 byte), 0 lỗi liên kết, không canonical/sitemap khi thiếu `SITE_URL`, từ chối URL sai; toàn bộ test chạy trên `dist/` |
| R12 | Ứng dụng Xưởng thiết kế: dự án, trình biên tập, xuất tệp thật, lưu trữ, lỗi | Playwright + đọc lại tệp xuất (PNG/PDF/PPTX) | ✅ Đạt — J1–J15 (15/15): tạo/đổi tên/nhân bản/xóa/lọc/lưu sau reload, 40 dự án tối đa, 4 theme, 5 bố cục slide, xuất PNG/PDF/PPTX thật đúng kích thước + PPTX native shapes/text/ghi chú không nhúng ảnh, localStorage hỏng/đầy/bị chặn, thư viện xuất lỗi tải có phục hồi, responsive; E2E #10–#14; production: sửa poster + xuất PNG/PDF, slide PNG/PPTX đọc lại từ tệp tải về thật (`production-check.json`) |
| R13 | GitHub repo công khai + deploy miễn phí tên miền mặc định | Kiểm tra URL công khai + Pages API | ✅ Đạt — repo https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io; site https://kimquan2005-a11y.github.io/ (GitHub Pages nhánh `gh-pages`, HTTPS bắt buộc, build `built` lúc `2026-12-20T11:23:13Z`); production check **45/45 đạt** (`production-check.json`, `executedAt 2026-12-20T11:25:05.325Z`); Lighthouse production 10/10 (`lighthouse-production-summary.json`, `executedAt 2026-12-20T11:27:58.179Z`) |

> Ghi chú cập nhật 2026-12-20 (lần cuối): các trạng thái lấy từ bằng chứng thật trong `docs/evidence/` (`test-results.json` **91/91**, `e2e-results.json` **14/14**, `a11y-results.json` **38 lượt 0 vi phạm / 1.632 pass**, `lighthouse-summary.json` 10/10 local — mobile Perf TB 92, desktop 100, `npm-audit-summary.json` **0 lỗ hổng** / 152 dependency dev, `production-check.json` **45/45**, `lighthouse-production-summary.json` 10/10 — mobile TB 89, desktop TB 100, A11y/BP/SEO 100) — số liệu chi tiết và timestamp trong `README.md`, `docs/test-report.md`, `docs/optimization-report.md`, `HANDOFF.md`. **Đã deploy công khai** tại https://kimquan2005-a11y.github.io/ (repo https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io); mobile Performance `studio.html` còn thấp (local 78 / production 73) đã ghi rõ nguyên nhân và hướng xử lý.

## 9. Phương án thiết kế đã trình (Bước 4)

- **Phương án chính:** “Toà soạn in ấn gặp bản vẽ kỹ thuật” (giấy ấm + xanh rêu + đất nung + vàng son; Playfair Display + Be Vietnam Pro; bố cục biên tập bất đối xứng; chi tiết crop mark/số thứ tự). Lý do: phù hợp xưởng thiết kế in ấn/trình bày, tôn được ảnh mẫu thật, khác biệt với landing page SaaS đại trà, hỗ trợ tiếng Việt tốt.
- **Phương án thay thế:** (1) tối giản trắng-đen kiểu studio Thụy Sĩ; (2) tối (dark) kiểu phòng chiếu motion. Đã chọn phương án chính vì cân bằng giữa ấn phẩm in và chuyển động, đồng thời giữ khả năng đọc tốt.

## 10. Phê duyệt Bước 5

| Hạng mục | Giá trị |
|---|---|
| Người duyệt | Chủ dự án (ủy quyền trực tiếp trong hội thoại) |
| Ngày duyệt | 2026-12-19 |
| Quyết định | `APPROVED` — người dùng yêu cầu “làm xong thì xây web luôn nhé ko cần tôi duyệt” |
| Phạm vi được duyệt (tóm tắt) | Website tĩnh giới thiệu AI Graphic Studio 5 trang nội dung + 404, dùng dữ liệu/ảnh mẫu thật có dán nhãn, Brief Builder client-side; **bổ sung sau (người dùng yêu cầu trực tiếp)**: ứng dụng Xưởng thiết kế client-side (poster, infographic, bài trình bày, xuất PNG/PDF/PPTX thật) |
| Điều kiện kèm theo | Không bịa liên hệ/khách hàng/số liệu; không sửa dự án cũ; chỉ báo cáo kết quả đã chạy thật |
| Bổ sung phê duyệt deploy | Người dùng đã đồng ý tạo repo GitHub, commit/push và deploy miễn phí lên nền tảng hosting với tên miền mặc định (chi phí 0 ₫). Trạng thái: **đã hoàn tất** — repo công khai `kimquan2005-a11y/kimquan2005-a11y.github.io`, website https://kimquan2005-a11y.github.io/ (GitHub Pages `gh-pages`, HTTPS bắt buộc), đã kiểm tra production 45/45 và Lighthouse production 10/10 |
