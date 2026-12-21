# BRIEF — Website AI Graphic Studio

| Trường | Giá trị |
|---|---|
| Slug dự án | `ai-graphic-studio` |
| Tên website / thương hiệu | AI Graphic Studio — Xưởng thiết kế & trình bày |
| Ngày tạo / cập nhật | 2026-12-19 (tạo) · 2026-12-21 (tối ưu font còn 12 WOFF2 + sửa CLS `studio.html` + bộ công cụ PPTX + chạy lại toàn bộ kiểm thử/Lighthouse local & production, deploy `11dc106`) |
| Người yêu cầu | Chủ dự án `D:\khởi nghiệp` (yêu cầu qua OpenCode) |
| Trạng thái brief | `APPROVED` (người dùng yêu cầu rõ: “làm xong thì xây web luôn nhé, không cần tôi duyệt”) |

## 1. Yêu cầu & mục tiêu kinh doanh

- **Bối cảnh:** `AI-GRAPHIC-STUDIO` đã hoàn tất GĐ0–GĐ4: xưởng thiết kế đồ hoạ & trình bày chạy cục bộ trên Windows, xuất tệp thật (PNG, PDF, PPTX biên tập được có animation OOXML, SVG, catalogue, MP4 1080p) và kiểm định bằng Visual QA. Dự án mẫu `tra-may-campaign` + `tra-may-motion` (thương hiệu hư cấu Trà Mây, ảnh CC0) đã có bằng chứng kiểm thử thật.
- **Website này là gì:** website giới thiệu năng lực của AI Graphic Studio, trưng bày hồ sơ mẫu thật (có ghi rõ là dự án mẫu), công bố quy trình + giới hạn kỹ thuật trung thực, cung cấp công cụ lập brief chạy hoàn toàn trong trình duyệt, **Xưởng thiết kế** — ứng dụng client-side tạo poster, infographic, bài trình bày rồi xuất PNG/PDF/PPTX thật, và **Kho sản phẩm** công khai để tải 7 tệp mẫu thật + 3 ảnh xem trước, kèm tính năng **đưa tệp đã xuất từ Xưởng thiết kế lên kho** qua GitHub của chính người dùng (đã được duyệt bổ sung: cả trang Kho công khai và luồng đưa tệp lên kho).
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
| 5 | `studio.html` — Xưởng thiết kế (ứng dụng web client-side) | ☑ | Quản lý dự án (mẫu Trà Mây + tạo mới/đổi tên/nhân bản/xóa/lọc, tối đa 40 dự án), trình biên tập Poster 1080×1350 / Infographic 1080×1620 / Bài trình bày 16:9 (5 bố cục slide, ghi chú diễn giả, 4 theme), xuất PNG / PDF / PPTX thật ngay trong trình duyệt, lưu `localStorage`; panel “Kho sản phẩm” + hộp thoại kết nối GitHub để đưa tệp đã xuất lên kho công khai (tùy chọn, cần fine-grained PAT của chính người dùng) |
| 6 | `kho.html` — Kho sản phẩm (công khai) | ☑ | Đọc `kho/manifest.json` tĩnh, 7 tệp mẫu thật (poster PNG+PDF, infographic PNG+PDF, bài trình bày PNG+PDF+PPTX) + 3 ảnh xem trước JPEG 560px, 4 bộ lọc, tải trực tiếp, trạng thái lỗi + thử lại; ghi rõ **mọi tệp trong kho là công khai** và đều là dự án mẫu/hư cấu/CC0 |
| 7 | `404.html` | ☑ | Trang lỗi tĩnh 3 lối thoát; server trả HTTP 404 |
| 8 | Menu mobile, skip link, focus states, `prefers-reduced-motion` | ☑ | Kiểm thử bàn phím + axe |
| 9 | Backend / database / auth | ☐ | Không cần cho phạm vi tĩnh; Brief Builder và Xưởng thiết kế chạy hoàn toàn client-side. Luồng đưa tệp lên kho gọi trực tiếp GitHub REST API từ trình duyệt bằng token của người dùng (không có backend/trung gian) |
| 10 | GitHub repo + deploy công khai (miễn phí, tên miền mặc định) | ☑ đã duyệt — ✅ hoàn tất | Người dùng đã đồng ý tạo repo, push và deploy miễn phí; đã xác thực GitHub (`kimquan2005-a11y`), tạo repo công khai **https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io**, push `main`, deploy nhánh `gh-pages` qua GitHub Pages — website công khai **https://kimquan2005-a11y.github.io/** (HTTPS bắt buộc), gồm `/kho.html` và `/kho/…` |

- **Trạng thái bắt buộc:** loading video (poster + preload metadata), empty (bộ lọc không có kết quả — có thông báo; preview brief chưa điền), error (validation form + thông báo lỗi cụ thể), 404, trạng thái sao chép thành công/thất bại.
- **Backend/database/auth:** không cần thiết.

## 4. Yêu cầu thiết kế

- **Hướng:** “Toà soạn in ấn gặp bản vẽ kỹ thuật” — nền giấy ấm, mực xanh rêu sâu, nhấn đất nung & vàng son; đường kẻ mảnh, dấu crop/registration, số thứ tự biên tập; không gradient tím, không glassmorphism, không glow, không card bo tròn đồng loạt.
- **Typography:** Playfair Display (display, tương phản cao, có italic) + Be Vietnam Pro (nội dung/UI), nhãn kỹ thuật dùng monospace hệ thống. Tối đa 2 họ font tải về, self-host WOFF2 OFL (**12 tệp, 233.980 byte** — chỉ giữ Be Vietnam Pro 400/600 normal + Playfair Display variable normal/italic; trước tối ưu 21 tệp / 376.456 byte).
- **Bố cục:** lưới 12 cột, bất đối xứng, khoảng trắng rộng, đường kẻ 1px, số thứ tự lớn; mobile xếp lại có chủ đích, không chỉ thu nhỏ.
- **Motion:** fade-up nhẹ khi cuộn, underline mượt, marquee dải định dạng có nút pause (hover/focus) và dừng khi `prefers-reduced-motion`.
- **Tránh:** hero căn giữa + 3 card giống nhau, bóng đổ nặng, icon trang trí vô nghĩa, màu không đạt tương phản, chữ tràn.

## 5. Kỹ thuật & triển khai

- **Stack:** HTML5 + CSS hiện đại (custom properties, grid, clamp) + JavaScript thuần (không framework; ES module cho Xưởng thiết kế) → build bằng script Node nội bộ (copy `src/` → `dist/`, kiểm tra asset nội bộ, tùy chọn chèn canonical/sitemap khi có `SITE_URL`). Không phụ thuộc runtime. Xưởng thiết kế dùng chung một scene graph (rect/line/circle/text) để vẽ canvas (preview/PNG/PDF) và ánh xạ sang shape/text gốc cho PPTX.
- **Dev tooling:** Node 26.15.1; `@playwright/test` + `@axe-core/playwright` (kiểm thử E2E/a11y trên Chrome hệ thống), `lighthouse` (đo thật), `sharp` (tối ưu ảnh), `pptxgenjs` + `jspdf` (nguồn sinh bundle vendor). Tất cả devDependency, không gửi lên production.
- **Thư viện xuất tệp:** PptxGenJS 4.0.1 (`pptxgen.bundle.js`, 450,1 KB) + jsPDF 4.2.1 (`jspdf.umd.min.js`, 410,3 KB) vendored trong `src/assets/vendor/`, nạp lazy khi bấm xuất, không gọi mạng.
- **Dữ liệu:** nội dung tĩnh trong HTML; Brief Builder lưu nháp `localStorage` khóa `ags.brief.v1`; Xưởng thiết kế lưu dự án `localStorage` khóa `ags.studio.v1` trên máy người dùng. Kho sản phẩm là dữ liệu tĩnh công khai `src/kho/` (`manifest.json`, 7 tệp, 3 ảnh xem trước) copy sang `dist/kho/`. Token fine-grained PAT (nếu người dùng chọn kết nối) chỉ lưu `localStorage` khóa `ags.kho.token.v1`; cảnh báo rõ **mọi tệp trong kho là công khai**.
- **Hosting đã dùng:** GitHub Pages (static, nhánh `gh-pages`, HTTPS bắt buộc, gzip + CDN) tại **https://kimquan2005-a11y.github.io/**; chi phí 0 ₫, tên miền mặc định. Build bản deploy với `SITE_URL=https://kimquan2005-a11y.github.io` sinh canonical/`og:url`/`og:image` tuyệt đối/`sitemap.xml` (6 URL)/`robots.txt`. Kho: `https://kimquan2005-a11y.github.io/kho.html` + `/kho/manifest.json`; đưa tệp lên kho ghi 2 nhánh `gh-pages` (`kho/…`) và `main` (`src/kho/…`) qua GitHub Git Data API, commit không force.
- **Biến môi trường (chỉ tên biến):** `SITE_URL` (tùy chọn khi build để sinh canonical/sitemap; để trống nếu chưa có tên miền).
- **Cấu trúc:** `src/{*.html,assets/{css,js,img,fonts,video,vendor},kho/{manifest.json,files,thumbs}}` → `dist/`; `scripts/`; `tests/`; `docs/`.

## 6. Yêu cầu phi chức năng

- **Performance:** ảnh WebP responsive + `width/height`, lazy-load dưới màn hình đầu; JS nhỏ; font self-host WOFF2 `swap` + preload 4 tệp chính; thư viện xuất tệp nạp lazy; mục tiêu Lighthouse mobile Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95 (đo thật, ghi kết quả thật — xem R9).
- **Accessibility (WCAG 2.2 AA):** semantic landmarks, skip link, heading đúng cấp, keyboard đầy đủ, focus visible, modal bẫy focus, form label/error, tương phản ≥ 4.5:1, reduced motion, vùng chạm ≥ 44px.
- **SEO:** title/description duy nhất, Open Graph/Twitter, JSON-LD đúng nội dung (FAQ), heading, ảnh alt, internal link, robots, sitemap khi có `SITE_URL`.
- **Security:** không secret trong repo/mã nguồn; không dùng `innerHTML` với dữ liệu người dùng (chỉ `textContent`); không tự động gửi dữ liệu form/dự án; không tải tài nguyên bên thứ ba; không có form giả. Token GitHub (nếu dùng) chỉ gửi trong header tới `https://api.github.com`, không vào URL/body/log/thông báo lỗi; UI cảnh báo kho công khai.
- **Thiết bị:** 320, 375, 768, 1024, 1440 px; Chrome (chính), kiểm tra thêm Edge/Firefox nếu có.

## 7. Rủi ro & giả định

| Rủi ro / giả định | Ảnh hưởng | Giảm thiểu / cách xác nhận |
|---|---|---|
| Chưa có thông tin liên hệ/domain thật | Không thể gắn CTA gửi mail/canonical tuyệt đối | Không bịa; brief builder tự sao chép/tải tệp; canonical/sitemap sinh khi có `SITE_URL`; ghi rõ trong README/HANDOFF |
| Nội dung mẫu dễ bị hiểu là khách hàng thật | Sai lệch niềm tin | Nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0” ở đầu gallery, từng modal và footer |
| Font đã nén WOFF2 (12 tệp, 233.980 byte; giảm 9 tệp / 142.476 byte) | — (đã xử lý) | Chỉ giữ Be Vietnam Pro 400/600 normal + Playfair Display variable normal/italic; preload 4 tệp chính, `font-display: swap`, subset theo `unicode-range`; kiểm tra render tiếng Việt qua ảnh chụp + test |
| Lighthouse trên local server không nén | Điểm thấp hơn thực tế khi deploy; dao động giữa các lần đo | Đã đo lại trên hosting thật: Lighthouse production 12/12 lượt (`2026-12-21T10:10:02.769Z`) — desktop TB **100** (`studio` 99), mobile TB **91** (`kho` 97, `mau` 92, `brief` 91, `studio` 90, `quy-trinh` 87, `index` 86), A11y/BP/SEO 100 cả 12 lượt; recheck 3 lượt mobile `studio.html` 90/90/90. Lighthouse local 12/12 (`2026-12-21T10:04:26.149Z`) — desktop TB 100, mobile TB 97 (`brief` 88); ghi rõ số thật, không suy diễn |
| Mobile Performance còn 3 trang cá nhân dưới 90 và dao động (local TB 97 còn `brief` 88; production TB 91 còn `index` 86, `quy-trinh` 87) | Trải nghiệm mobile yếu hơn nếu máy chậm | Ghi rõ số thật + nguyên nhân TBT trên CPU throttle 4× (layout lần đầu + nạp module/font/canvas) và dao động giữa các lần đo; trung bình mobile đã ≥ 90; chức năng vẫn hoạt động đủ trên 320–390 px; hướng tối ưu sâu ở `docs/optimization-report.md` mục 6, chưa làm để không đánh đổi chức năng |
| Xác thực GitHub cần tài khoản người dùng | Không thể tự đăng nhập thay | Người dùng đã xác thực thiết bị qua `gh auth login --web`; token lưu OS keyring, không có secret trong repo |
| Đưa tệp lên kho cần token của chính người dùng; tệp trong kho là công khai | Không thể tự động đưa tệp thay người dùng; rủi ro lộ tài liệu nội bộ | Dùng **fine-grained PAT** giới hạn 1 repo + Contents: Read and write, chỉ lưu `localStorage` (`ags.kho.token.v1`), có “Ngắt kết nối”; UI cảnh báo công khai ở panel/hộp thoại/gợi ý; đường ghi kiểm thử bằng mock API (K9–K13), đường đọc + CORS đã đối chiếu GitHub API thật; chưa chạy ghi thật bằng PAT |

## 8. Kế hoạch kiểm thử & tiêu chí nghiệm thu

| Mã | Tiêu chí nghiệm thu | Cách kiểm chứng | Trạng thái |
|---|---|---|---|
| R1 | 6 trang nội dung + 404 mở được, điều hướng nội bộ đúng, không link gãy | Playwright + kiểm tra link tĩnh | ✅ Đạt — I1 (4 lần điều hướng đúng trang/h1), I2 (anchor sâu `#kiem-chung`), A8 (26 URL nội bộ kể cả fragment tồn tại), A13 (404 HTTP 404 + 3 lối thoát), E2E #13 |
| R2 | Không lỗi console/runtime/network trên mọi trang | Playwright lắng nghe `console`/`pageerror`/`requestfailed` | ✅ Đạt — A4: 6/6 trang tĩnh sạch sau khi cuộn hết (trừ console 404 dự kiến của trang lỗi) + C8 (0 lỗi sau chuỗi tương tác trang chủ) + F10 (0 lỗi sau khi xóa nháp & tải lại); E2E `collectErrors` xác nhận 0 lỗi ở các luồng chính (tab/FAQ/nav, menu mobile, gallery/dialog/video, brief, 404, Xưởng thiết kế); production: 0 lỗi console cả 6 trang + Kho + Xưởng thiết kế + Brief Builder + mobile 390 |
| R3 | Responsive 320/375/768/1024/1440 không tràn ngang, ảnh không vỡ | Playwright đo `scrollWidth <= innerWidth` + chụp ảnh | ✅ Đạt — B1–B6: 0 tràn ngang tại 5 breakpoint × 6 trang; J12: Xưởng thiết kế (bàn làm việc + poster/infographic/slides + đổi tên/xác nhận xóa) 0 tràn ngang 320–1440, 0 vùng chạm < 44 px tại 375; E2E #9 @320 và #14 (6 trang @320); B7: 94 phần tử tương tác ≥ 44×44 px @375; ảnh có width/height/alt (A5) |
| R4 | Tab năng lực đổi nội dung bằng chuột + bàn phím | Playwright click + ArrowRight/Home/End | ✅ Đạt — C1–C6 (7 tab ARIA, click, mũi tên/Home/End, vòng); E2E #1 |
| R5 | Gallery lọc theo danh mục, mở/đóng modal, phục hồi focus | Playwright + axe | ✅ Đạt — E1–E15, E2E #5 (lọc, dialog, focus trả về) và #6 (video 1080p lazy) |
| R6 | Brief builder: validation, preview, đếm hoàn chỉnh, lưu nháp, khôi phục, sao chép, tải `.txt`, xóa | Playwright | ✅ Đạt — F1–F18 (18/18, gồm lưu nháp F8, xóa 2 bước F9–F10, ví dụ mẫu F11, sao chép F12, XSS F13–F14, nháp hỏng/bị chặn F15–F16, autosave F17, giới hạn F18), E2E #7 |
| R7 | Mobile menu mở/đóng, Esc, focus trả về, khóa cuộn | Playwright viewport 375 | ✅ Đạt — D1–D6, E2E #4 |
| R8 | Accessibility: axe không vi phạm serious/critical; keyboard đi hết luồng chính | `@axe-core/playwright` + test bàn phím | ✅ Đạt — 40/40 lượt axe 0 vi phạm (critical/serious/moderate/minor = 0), 1.722 pass, 0 lỗi chạy, 165,0 giây (`a11y-results.json`, `executedAt 2026-12-21T09:51:49.817Z`); bẫy focus dialog 12 lần Tab; reduced-motion H1–H2; Xưởng thiết kế 12 trạng thái (8 desktop + 4 mobile 390); trang Kho desktop 1440 + mobile 375. Đã sửa `label-content-name-mismatch` ×7 trên nút tải của Kho (thêm `aria-label` bắt đầu bằng nhãn nhìn thấy). Còn **401 node “cần xem tay” (incomplete, không phải vi phạm)**: `color-contrast` 386 node (ký tự mũi tên `aria-hidden`, nền ảnh/hover, ảnh xem trước Kho, canvas preview studio) + `link-in-text-block` 14 node + `video-caption` 1 node (video không âm thanh, đã có mô tả văn bản) — ghi trong `docs/test-report.md` |
| R9 | Lighthouse mobile đạt ngưỡng mục tiêu (hoặc ghi rõ điểm thật + lý do) | `lighthouse` CLI trên server local + URL production | ⚠️ Trung bình đạt ≥ 90, còn 3 trang cá nhân < 90 — **Local 12/12 lượt** (`executedAt 2026-12-21T10:04:26.149Z`): desktop TB **100** (5/6 trang 100, `studio` 99); mobile TB **97** (`index` 99, `mau` 100, `quy-trinh` 98, `brief` **88**, `kho` 100, `studio` 98). **Production 12/12 lượt** (`executedAt 2026-12-21T10:10:02.769Z`): desktop TB **100** (`studio` 99); mobile TB **91** (`kho` 97, `mau` 92, `brief` 91, `studio` 90, `quy-trinh` **87**, `index` **86**); recheck 3 lượt mobile `studio.html`: **90/90/90**. Accessibility / Best Practices / SEO **100 cả 24/24 lượt**. Nguyên nhân 3 trang < 90: TBT trên CPU throttle 4× (style/layout + nạp module/font/canvas) + dao động CPU/mạng; phân tích `docs/optimization-report.md` |
| R10 | Không có nút/chức năng giả; dữ liệu mẫu được dán nhãn | Rà soát + test nội dung | ✅ Đạt — A9 (không anchor chết/button thiếu type), A10 (cả 6 trang dán nhãn mẫu/hư cấu/CC0, không mailto/tel/placeholder), E13 (12/12 mẫu mở dialog có credit), E14 (5 nguồn CC0, link ngoài `noopener`), E15 (12/12 template có nhãn “Dự án mẫu”), F11 (ví dụ mẫu có nhãn hư cấu), J1 (3 dự án mẫu gắn nhãn “Dự án mẫu · Hư cấu” + ghi chú hư cấu/CC0), K1–K4 (7 tệp kho mẫu có `sample: true` + nhãn) |
| R11 | Build `dist/` chạy được, kiểm tra asset nội bộ | `npm run build` + preview + test trên `dist/` | ✅ Đạt — G1–G3: build không `SITE_URL` = **80 tệp / 11.648.444 B**, 7 HTML, không canonical/sitemap; build có `SITE_URL` = **81 tệp / 11.650.815 B** (gồm `sitemap.xml` 6 URL, 947 byte), 6 canonical + 6 `og:url`, 0 lỗi liên kết, từ chối URL sai; toàn bộ test chạy trên `dist/`; nhánh `gh-pages` 82 tệp theo dõi (81 build + `.nojekyll`), commit `11dc106` |
| R12 | Ứng dụng Xưởng thiết kế: dự án, trình biên tập, xuất tệp thật, lưu trữ, lỗi | Playwright + đọc lại tệp xuất (PNG/PDF/PPTX) | ✅ Đạt — J1–J15 (15/15): tạo/đổi tên/nhân bản/xóa/lọc/lưu sau reload, 40 dự án tối đa, 4 theme, 5 bố cục slide, xuất PNG/PDF/PPTX thật đúng kích thước + PPTX native shapes/text/ghi chú không nhúng ảnh, localStorage hỏng/đầy/bị chặn, thư viện xuất lỗi tải có phục hồi, responsive; E2E #10–#14; production: sửa poster + xuất PNG/PDF, slide PNG/PPTX đọc lại từ tệp tải về thật (`production-check.json`) |
| R13 | GitHub repo công khai + deploy miễn phí tên miền mặc định | Kiểm tra URL công khai + Pages API | ✅ Đạt — repo https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io; site https://kimquan2005-a11y.github.io/ (GitHub Pages nhánh `gh-pages`, HTTPS bắt buộc; commit deploy `11dc106`, 82 tệp theo dõi); production check **59/59 đạt** (`production-check.json`, `executedAt 2026-12-21T10:07:01.562Z`); Lighthouse production 12/12 (`lighthouse-production-summary.json`, `executedAt 2026-12-21T10:10:02.769Z`) + recheck mobile `studio.html` 90/90/90 |
| R14 | Kho sản phẩm công khai + đưa tệp từ Xưởng thiết kế lên kho (tính năng bổ sung đã duyệt) | Playwright local + production; unit/browser với GitHub API giả lập; đối chiếu API thật | ✅ Đạt phần local/production & mock — K1–K5: `kho/manifest.json` 7 mục, 7 tệp + 3 ảnh xem trước đúng byte/chữ ký/MIME, 7 thẻ + lọc + tải thật, lỗi 503/manifest hỏng + thử lại; K6: quét 29 tệp sạch secret, UI công khai/PAT/localStorage; K7–K11: token, 2 nhánh `gh-pages`/`main`, gộp manifest, retry non-fast-forward, lỗi một phần, poll live; K12–K13: luồng trình duyệt thật với API giả lập (hộp thoại, lưu token, upload 2 nhánh, 401 giữa chừng, gợi ý thay token); production: `/kho.html` 7 thẻ + 7 ảnh + lọc + tải tệp thật, `/kho/manifest.json` + 7 tệp + 3 ảnh HTTP 200 đúng byte; API thật: đường đọc + CORS preflight 200/204. **Chưa chạy ghi thật bằng fine-grained PAT** (cần người dùng tự tạo token; xem mục 7) |

> Ghi chú cập nhật 2026-12-21 (sau tối ưu font còn 12 WOFF2, sửa CLS `studio.html`, thêm bộ công cụ PPTX zero-dependency): các trạng thái lấy từ bằng chứng thật trong `docs/evidence/` (`test-results.json` **104/104**, `e2e-results.json` **14/14**, `a11y-results.json` **40 lượt 0 vi phạm / 1.722 pass**, `lighthouse-summary.json` 12/12 local — desktop Perf TB 100, mobile TB 97, `npm-audit-summary.json` **0 lỗ hổng** / 152 dependency dev, `production-check.json` **59/59**, `lighthouse-production-summary.json` 12/12 — desktop Perf TB 100, mobile TB 91, A11y/BP/SEO 100 cả 24 lượt, `pptx-tools-test.log` **14/14**, `pptx-validation-kho.json` **17 check: 16 pass, 1 cảnh báo, 0 lỗi / `ok: true`**) — số liệu chi tiết và timestamp trong `README.md`, `docs/test-report.md`, `docs/optimization-report.md`, `docs/pptx-tools.md`, `HANDOFF.md`. **Đã deploy công khai** tại https://kimquan2005-a11y.github.io/ (repo https://github.com/kimquan2005-a11y/kimquan2005-a11y.github.io), gồm `/kho.html` + `/kho/…`, bản deploy `11dc106` (82 tệp). Mobile Performance trung bình đã đạt ≥ 90 (local 97, production 91) nhưng còn 3 trang cá nhân dưới 90 (`brief` local 88; `index` production 86; `quy-trinh` production 87); `studio.html` mobile production chạy lại 3 lượt đều 90, CLS 0. Luồng ghi lên kho mới kiểm thử bằng mock API, chưa chạy ghi thật bằng fine-grained PAT; Canva MCP chưa có vòng export trực tiếp, PowerPoint desktop/LibreOffice chưa phát thử animation.

## 9. Phương án thiết kế đã trình (Bước 4)

- **Phương án chính:** “Toà soạn in ấn gặp bản vẽ kỹ thuật” (giấy ấm + xanh rêu + đất nung + vàng son; Playfair Display + Be Vietnam Pro; bố cục biên tập bất đối xứng; chi tiết crop mark/số thứ tự). Lý do: phù hợp xưởng thiết kế in ấn/trình bày, tôn được ảnh mẫu thật, khác biệt với landing page SaaS đại trà, hỗ trợ tiếng Việt tốt.
- **Phương án thay thế:** (1) tối giản trắng-đen kiểu studio Thụy Sĩ; (2) tối (dark) kiểu phòng chiếu motion. Đã chọn phương án chính vì cân bằng giữa ấn phẩm in và chuyển động, đồng thời giữ khả năng đọc tốt.

## 10. Phê duyệt Bước 5

| Hạng mục | Giá trị |
|---|---|
| Người duyệt | Chủ dự án (ủy quyền trực tiếp trong hội thoại) |
| Ngày duyệt | 2026-12-19 |
| Quyết định | `APPROVED` — người dùng yêu cầu “làm xong thì xây web luôn nhé ko cần tôi duyệt” |
| Phạm vi được duyệt (tóm tắt) | Website tĩnh giới thiệu AI Graphic Studio 6 trang nội dung + 404, dùng dữ liệu/ảnh mẫu thật có dán nhãn, Brief Builder client-side; **bổ sung sau (người dùng yêu cầu trực tiếp)**: ứng dụng Xưởng thiết kế client-side (poster, infographic, bài trình bày, xuất PNG/PDF/PPTX thật); **bổ sung sau (người dùng chốt “cả 2”)**: trang **Kho sản phẩm** công khai + luồng **đưa tệp đã xuất từ Xưởng thiết kế lên kho** qua GitHub API bằng PAT của chính người dùng (kho công khai) |
| Điều kiện kèm theo | Không bịa liên hệ/khách hàng/số liệu; không sửa dự án cũ; chỉ báo cáo kết quả đã chạy thật; không có token/secret trong repo; cảnh báo rõ kho là công khai |
| Bổ sung phê duyệt deploy | Người dùng đã đồng ý tạo repo GitHub, commit/push và deploy miễn phí lên nền tảng hosting với tên miền mặc định (chi phí 0 ₫). Trạng thái: **đã hoàn tất** — repo công khai `kimquan2005-a11y/kimquan2005-a11y.github.io`, website https://kimquan2005-a11y.github.io/ (GitHub Pages `gh-pages`, HTTPS bắt buộc; commit deploy `11dc106`, 82 tệp), đã kiểm tra production 59/59, Lighthouse production 12/12 và recheck mobile `studio.html` 90/90/90 |
