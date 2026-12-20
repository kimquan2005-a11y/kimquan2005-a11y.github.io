# Báo cáo kiểm thử — Website AI Graphic Studio

- **Ngày thực hiện:** 2026-12-19 (bộ kiểm thử gốc) · **chạy lại toàn bộ 2026-12-20** sau khi sửa lỗi chữ “null” trong trình quản lý slide; **kiểm tra production + Lighthouse production 2026-12-20** trên URL công khai (giờ lưu bằng chứng: UTC; máy chạy UTC+7).
- **Môi trường:** Windows 11, Node.js v26.15.1, npm 11.21.3, Google Chrome 159.0.8154.108 (Playwright dùng `channel: 'chrome'`).
- **Đối tượng kiểm thử:** bản build tĩnh `dist/` (74 tệp, 9.864.816 byte khi không đặt `SITE_URL`), phục vụ bởi `scripts/serve.mjs` (Node `http` thuần, zero-dependency) — và **bản deploy công khai** tại `https://kimquan2005-a11y.github.io/` (GitHub Pages, nhánh `gh-pages`, build với `SITE_URL=https://kimquan2005-a11y.github.io`).
- **Nguyên tắc:** mọi kết quả dưới đây là kết quả chạy thật, lưu trong `docs/evidence/`; không có kết quả suy đoán.

## 1. Tổng hợp kết quả

| Bộ kiểm thử | Lệnh | Kết quả | Thời gian | Bằng chứng |
|---|---|---|---|---|
| Kiểm thử chức năng/SEO/a11y/studio | `node tests/run-tests.mjs --dir dist` (hoặc `npm.cmd test`) | **91/91 đạt · 0 lỗi** | 240,2 giây | `docs/evidence/test-results.json` |
| Playwright Test (E2E) | `npm.cmd run test:e2e` | **14/14 passed** · 0 failed · 0 skipped · 0 flaky | 26,8 giây | `docs/evidence/e2e-results.json` |
| axe-core accessibility | `node tests/a11y-check.mjs` (hoặc `npm.cmd run test:a11y`) | **38/38 lượt 0 vi phạm** · 1.632 pass · 0 lỗi chạy | 127,7 giây | `docs/evidence/a11y-results.json` |
| Lighthouse (5 trang × mobile/desktop) | `node scripts/lighthouse.mjs` (hoặc `npm.cmd run lighthouse`) | 10/10 lượt đo thành công (117,4 giây) | xem `lighthouse-summary.json` | `docs/evidence/lighthouse-summary.json` + `docs/evidence/lighthouse/` |
| npm audit | `npm audit --json` | 0 lỗ hổng trên 152 dependency dev | — | `docs/evidence/npm-audit-summary.json` |
| Kiểm tra production (URL công khai) | Playwright chạy trên `https://kimquan2005-a11y.github.io` | **45/45 đạt · 0 lỗi** (5 trang + 404 + sitemap/robots/OG + video Range + studio xuất PNG/PDF/PPTX + Brief `.txt` + mobile 390) | — | `docs/evidence/production-check.json` |
| Lighthouse production (5 trang × mobile/desktop) | Lighthouse 13.9.1 + Chrome headless trên URL công khai | 10/10 lượt thành công (126,6 giây) — desktop TB **100** (`index` 99), mobile TB **89** (`studio` 73); A11y/BP/SEO 100 cả 10 lượt | xem `lighthouse-production-summary.json` | `docs/evidence/lighthouse-production-summary.json` + `docs/evidence/lighthouse-production/` |

Thời điểm ghi bằng chứng (UTC):

- `test-results.json`: `2026-12-20T10:41:56.468Z`
- `e2e-results.json`: bắt đầu `2026-12-20T10:42:09.603Z`
- `a11y-results.json`: `2026-12-20T10:44:54.932Z`
- `npm-audit-summary.json`: `2026-12-20T10:47:52.364Z` (npm 11.21.3; lần trước `2026-12-19T11:28:07.031Z`, cùng 0 lỗ hổng)
- `lighthouse-summary.json`: `2026-12-19T11:40:52.144Z` (10 lượt local, 117,4 giây)
- `production-check.json`: `2026-12-20T11:25:05.325Z` (45/45 đạt, 0 lỗi; URL `https://kimquan2005-a11y.github.io`)
- `lighthouse-production-summary.json`: `2026-12-20T11:27:58.179Z` (10/10 lượt, 126,6 giây)

### 1.1. Kiểm tra production chi tiết (`production-check.json`, 45/45 đạt)

- **5 trang nội dung** (`/`, `/mau.html`, `/quy-trinh.html`, `/brief.html`, `/studio.html`): HTTP 200; `title` > 5 ký tự + chứa “AI Graphic Studio”; đúng 1 `h1`; meta description > 30 ký tự; font tải xong (`document.fonts.status === 'loaded'`); `link[rel=canonical]` và `meta[property=og:url]` đúng URL tuyệt đối của từng trang; 0 tràn ngang ở 1440 px; 0 lỗi console/requestfailed/HTTP ≥ 400.
- **404:** `/khong-co-trang-nay-kiem-thu` trả HTTP 404 thật, có ≥ 3 lối thoát; console chỉ có đúng 1 lỗi 404 dự kiến của trình duyệt.
- **SEO/asset:** `sitemap.xml` HTTP 200, đúng 5 `<loc>` đều bắt đầu bằng `https://kimquan2005-a11y.github.io`; `robots.txt` có `Sitemap: https://kimquan2005-a11y.github.io/sitemap.xml`; `og-cover.jpg` HTTP 200 `image/jpeg`; video `Range: bytes=0-1023` trả HTTP 206 đúng 1024 byte; header: `content-encoding: gzip`, `cache-control: max-age=600`, `server: GitHub.com`.
- **Xưởng thiết kế trên production:** 3 thẻ dự án mẫu; mở “Trà Mây — Poster ra mắt”, sửa tiêu đề thành “Sương núi thức dậy”, tải **PNG** `tra-may-poster-ra-mat-poster.png` (1080×1350, chữ ký PNG đúng) và **PDF** `tra-may-poster-ra-mat.pdf` (1 trang, `/MediaBox [0 0 540. 675.]`, `/Producer (jsPDF 4.2.1)`); mở “Bài trình bày 5 slide”, trình quản lý slide không còn chữ `null`/`undefined`, 5 slide, tải **PNG** slide 1920×1080 và **PPTX** `tra-may-bai-trinh-bay-5-slide.pptx` (đúng các entry `[Content_Types].xml`, `ppt/presentation.xml`, `ppt/slides/slide1.xml`, `slide5.xml`, `ppt/notesSlides/notesSlide1.xml`, `notesSlide5.xml`; 0 tệp trong `ppt/media/`/`ppt/embeddings/`); 0 lỗi console/network.
- **Brief Builder trên production:** bấm “Điền ví dụ mẫu” → preview có “Trà Mây” và ghi chú “hư cấu”; tải tệp `.txt` thật > 400 byte, nội dung có “Trà Mây”; 0 lỗi console.
- **Mobile 390×844 trên production:** `/` và `/studio.html` đều tràn ngang 0; 0 lỗi console.
- Ảnh chụp production: `docs/evidence/screens/production-home-1440.png`, `docs/evidence/screens/production-studio-slides-1440.png`.

## 2. Bộ 91 kiểm tra (`tests/run-tests.mjs`)

Bộ test tự sinh server tĩnh trên cổng riêng, mở Chrome thật qua Playwright, lắng nghe `console`/`pageerror`/`requestfailed`/HTTP ≥ 400 và ghi từng kết quả vào JSON. Các nhóm kiểm tra:

| Nhóm | Số mục | Kết quả | Nội dung chính |
|---|---:|---|---|
| 1. Build & `SITE_URL` (G1–G3) | 3 | 3/3 | Build có `SITE_URL` (chạy trong thư mục tạm): 5 canonical, 5 `og:url`, `og:image` tuyệt đối, sitemap 5 URL (gồm `studio.html`, không gồm 404), robots có `Sitemap:`, 404 giữ `noindex`; URL sai bị từ chối (exit 1); build không `SITE_URL`: đúng 74 tệp, không canonical/sitemap |
| 2. Cấu trúc, SEO, nội dung, tải trang (A1–A14) | 14 | 14/14 | Title/description duy nhất cho 6 trang, `lang=vi`, 1 `h1`/trang; landmarks + skip-link; `aria-current`; 0 lỗi console/runtime/network sau khi cuộn hết trang; ảnh có kích thước/alt; cấp heading hợp lệ; JSON-LD parse được; URL nội bộ kể cả fragment đều tồn tại; không anchor chết/button thiếu type; nhãn trung thực dự án mẫu/hư cấu/CC0, không mailto/tel/placeholder; reveal chạy khi cuộn; năm hiện tại 2026; 404 trả HTTP 404 + `noindex` + 3 lối thoát; `robots.txt` hợp lệ |
| 3. Responsive & vùng chạm (B1–B7) | 7 | 7/7 | Không tràn ngang tại 320, 375, 768, 1024, 1440px cho các trang tĩnh sau khi cuộn hết; 404 ổn định ở 320/1440; các phần tử tương tác chính tại 375px đều ≥ 44×44px |
| 4. Trang chủ: tab, marquee, FAQ, reveal, skip-link (C1–C8) | 8 | 8/8 | 7 tab ARIA khớp 7 panel; click đổi panel; bàn phím ArrowRight/Down/Left/Up, Home, End, vòng; marquee dừng khi hover/focus và nút toggle đổi `aria-pressed`/nhãn; 6 FAQ mở/đóng bằng chuột & Enter; reveal ban đầu ẩn, sau cuộn hiện đủ; skip-link là focus đầu tiên và nhảy tới `#main`; 0 lỗi tích lũy |
| 5. Menu mobile 375px (D1–D6) | 6 | 6/6 | Mặc định ẩn nav; mở menu có `html.nav-open`, khóa cuộn, focus link đầu; bẫy focus vòng; Esc đóng + trả focus + mở khóa cuộn; chọn link điều hướng đúng trang; đổi lên desktop tự đóng |
| 6. Hồ sơ mẫu: lọc, dialog, video, ghi công (E1–E15) | 15 | 15/15 | Số đếm mặc định 12/5/2/2/3; từng bộ lọc đúng số thẻ, `aria-pressed`, `#archive-count`, empty ẩn; mở dialog có `html.dialog-open`, nội dung, khóa cuộn, focus nút đóng; đóng bằng nút X/Esc/click backdrop đều xóa nội dung và trả focus; bẫy focus 12 lần Tab/Shift+Tab vẫn trong dialog; video lazy chỉ tạo khi mở, phát thật 1920×1080, 33,27 giây, đóng thì xóa; 12/12 mẫu mở–đóng–trả focus; 5 nguồn CC0 + link ngoài `noopener`; 12/12 template có nhãn “Dự án mẫu” |
| 7. Brief Builder (F1–F18) | 18 | 18/18 | Trạng thái ban đầu; submit rỗng báo 5 lỗi + summary 5 link + focus ô đầu; link summary nhảy đúng trường; sửa trực tiếp xóa lỗi và mở khóa nút; preview dựng bằng DOM; submit hợp lệ không reload/không request; tải `.txt` đúng tên/nội dung; lưu nháp `ags.brief.v1` và khôi phục sau reload; xóa 2 bước; reload sau xóa không khôi phục; ví dụ mẫu Trà Mây 5/5 có nhãn; sao chép clipboard thật 1.257 ký tự; chống XSS với `<img onerror>`, `<script>`, `<svg onload>` (0 phần tử chèn, chỉ text); nháp độc hại/hỏng/bị chặn localStorage xử lý an toàn; debounce 400ms + flush `pagehide`; giới hạn `maxlength` 80/600/400/500/600/500/80/80 |
| 8. Reduced motion & không JavaScript (H1–H3) | 3 | 3/3 | `prefers-reduced-motion`: marquee dừng, nút pause ẩn/disabled, reveal hiện ngay; tại 320/375/1440 dải định dạng xuống dòng gọn, không tràn ngang, mọi mục trong khung, track trùng bị ẩn; tắt JavaScript: nội dung đọc được, reveal opacity 1, nav ngang hiện, brief hiện `noscript-note`, trên mobile (≤1080px) menu vẫn dùng được nhờ fallback `html:not(.js)` trong CSS |
| 9. Điều hướng chuỗi & anchor sâu (I1–I2) | 2 | 2/2 | Click nav tuần tự đúng trang/`h1`, 0 lỗi; anchor sâu `quy-trinh.html#kiem-chung` cuộn tới đúng mục |
| 10. Xưởng thiết kế `studio.html` (J1–J15) | 15 | 15/15 | Bàn làm việc: 3 dự án mẫu có nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”, tạo mới 3 loại (poster/infographic/bài trình bày có sẵn 3 slide khởi tạo), đổi tên (kể cả tên rỗng → thông báo lỗi), nhân bản (đặt tên `(bản sao)`, `(bản sao) 2`…), xóa xác nhận 2 bước (Hủy giữ dữ liệu), lọc theo loại, lưu `localStorage` khóa `ags.studio.v1` và khôi phục sau reload; thao tác slide: thêm, đổi thứ tự lên/xuống, xóa có xác nhận (Escape hủy), nút icon dùng glyph CSS + `aria-label`; đổi theme (paper/pine/clay/ink) vẽ lại canvas thật và lưu `aria-pressed`; sửa tiêu đề làm thay đổi điểm ảnh canvas; xuất **PNG** đúng kích thước (poster 1080×1350, infographic 1080×1620, slide 1920×1080), **PDF** đúng số trang/MediaBox, **PPTX** (chỉ bài trình bày) có `[Content_Types].xml`, presentation, đủ slide + notes, shape/text gốc, không có tệp media nhúng trong `ppt/media/` hay `ppt/embeddings/`; infographic không có nút PPTX; giới hạn 40 dự án; thông báo trạng thái đúng |

**Ghi chú kỹ thuật của bộ test:**

- Trang 404 cố ý trả HTTP 404 nên Chrome ghi một console error `Failed to load resource: ... 404`; bộ test cho phép đúng mẫu lỗi này khi kiểm tra trang 404, còn các trang khác yêu cầu 0 lỗi.
- Ảnh nằm trong tab ẩn của trang chủ không được trình duyệt tải cho tới khi mở tab; A5 chỉ kiểm ảnh đang hiển thị, C2 kiểm ảnh trong tab khi mở, và mọi ảnh vẫn được kiểm `width`/`height`/`alt` trong DOM.
- Kiểm tra PPTX đọc **danh sách entry trong central directory của zip** thay vì tìm chuỗi byte: PptxGenJS luôn ghi một entry thư mục rỗng `ppt/media/` (đã mở gói thật để xác nhận: không có tệp media nào bên trong, `[Content_Types].xml` không khai báo media), nên tiêu chí đúng là “không có entry không phải thư mục dưới `ppt/media/` hoặc `ppt/embeddings/`”.
- Canvas preview/export được đọc điểm ảnh qua một canvas phụ `{ willReadFrequently: true }` trong test (không sửa mã ứng dụng) để tránh cảnh báo đọc canvas tần suất cao của Chrome.
- Một số kiểm tra dùng `page.evaluate` đo trực tiếp DOM/canvas và đọc tệp tải về bằng Playwright `download` event; các tệp xuất được kiểm thêm thủ công bằng Python (`PIL`, `pypdf`, `python-pptx`) và `tar.exe` trong quá trình phát triển.

## 3. Playwright Test (`tests/e2e/studio.spec.mjs`)

Cấu hình `playwright.config.mjs`: `testDir: ./tests/e2e`, 1 worker, không retry, `channel: 'chrome'`, `baseURL: http://127.0.0.1:4311`, webServer tự chạy `node scripts/serve.mjs --dir dist --port 4311 --quiet`, reporter list + JSON (`docs/evidence/e2e-results.json`).

14 test đã đạt (26,8 giây, bắt đầu `2026-12-20T10:42:09.603Z`):

1. Trang chủ tải sạch, đổi tab bằng click + phím mũi tên/End, FAQ mở/đóng bằng Enter, 0 lỗi console/network.
2. Skip-link là điểm dừng Tab đầu tiên và đưa tới `#main`.
3. Dải định dạng: nút toggle đổi `aria-pressed`/nhãn, animation chạy lại sau khi rời chuột/blur.
4. Menu mobile 375px: mở, focus link đầu, Esc đóng trả focus, chọn “Hồ sơ mẫu” điều hướng đúng, 0 lỗi.
5. Hồ sơ mẫu: lọc `identity` còn 3/12, quay lại 12/12, mở dialog poster, kiểm credit, focus nút đóng, Esc đóng + trả focus + xóa nội dung.
6. Video 1080p: chưa mở không có `<video>`, mở mới tải, phát thật (1920×1080, 33–34 giây, `currentTime > 0.1`), đóng thì gỡ video.
7. Brief Builder: chặn submit rỗng (5 link lỗi, focus ô đầu), điền ví dụ, tải `.txt` kiểm nội dung, xóa 2 bước và focus lại ô đầu.
8. Xưởng thiết kế — bàn làm việc: 3 dự án mẫu có nhãn hư cấu, tạo/đổi tên/nhân bản/xóa 2 bước/lọc, lưu sau reload.
9. Xưởng thiết kế — poster: đổi theme + sửa tiêu đề vẽ lại ảnh thật (so hash điểm ảnh canvas), xuất PNG 1080×1350 và PDF 1 trang.
10. Xưởng thiết kế — bài trình bày: thêm/đổi thứ tự/xóa slide (Escape hủy), xuất PPTX native kèm ghi chú (kiểm zip entry, slide, notes, không media nhúng) và PDF nhiều trang.
11. Xưởng thiết kế — infographic: không có nút PPTX, xuất PNG 1080×1620 và PDF 1 trang.
12. Xưởng thiết kế trên mobile 375px: bàn làm việc và trình biên tập không tràn ngang, mở được cả 3 dự án mẫu, vùng chạm ≥ 44px.
13. URL lạ `/khong-co-trang-nay` trả HTTP 404, có tiêu đề 404, 3 lối thoát, `noindex`, click “mẫu thật” sang `/mau.html`.
14. 320px: 5 trang (gồm `studio.html`) không tràn ngang.

## 4. Kiểm toán axe-core (`tests/a11y-check.mjs`)

- **Công cụ:** `@axe-core/playwright` 4.14.1, axe-core 4.14.1.
- **Tags:** `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`.
- **Phạm vi 38 lượt quét:**
  - 6 trang (`index`, `mau`, `quy-trinh`, `brief`, `studio`, `404`) × desktop 1440px + mobile 375px (reduced motion) = 12 lượt.
  - 7 tab năng lực trang chủ @1440px = 7 lượt.
  - `mau.html` lọc `identity`, dialog poster (desktop + mobile), dialog video = 4 lượt.
  - `brief.html` trạng thái lỗi, trạng thái ví dụ mẫu (desktop + mobile) = 3 lượt.
  - `studio.html` 8 trạng thái desktop (bàn làm việc, trình biên tập poster/infographic/bài trình bày, trạng thái đổi theme/đổi tên/lọc/xóa…) + 4 trạng thái mobile 390px = 12 lượt.
- **Kết quả:** 0 vi phạm ở cả 38 lượt (critical 0, serious 0, moderate 0, minor 0), 1.632 lượt pass, 0 lỗi chạy.
- **Lịch sử sửa lỗi:** trước khi sửa, axe phát hiện 24 vi phạm serious trên 2 loại node: `.brand` (`label-content-name-mismatch` do `aria-label` khác nội dung chữ nhìn thấy — đã bỏ `aria-label`, thêm `<span class="sr-only">— về trang chủ</span>`) và `.marquee` trong chế độ reduced-motion (`scrollable-region-focusable` — đã cho dải định dạng wrap gọn thay vì cuộn ngang). Ở Xưởng thiết kế, 10 node `label-content-name-mismatch` trên nút đổi thứ tự slide (do chữ “Lên”/“Xuống” nhìn thấy khác `aria-label`) đã được sửa bằng cách bỏ chữ khỏi DOM và vẽ glyph bằng CSS `::before` (`↑`/`↓`) trên `.icon-btn[data-action="slide-up"|"slide-down"]`. Sau sửa, chạy lại 38 lượt đạt 0 vi phạm. **Sửa bổ sung 2026-12-20 (phát hiện khi rà ảnh bằng chứng):** trình quản lý slide từng hiện chữ “null” dưới nút “Thêm slide” do gọi DOM `append()` trực tiếp với giá trị `null` (chỉ xảy ra khi chưa đạt 8 slide); đã chuyển sang `appendChildren()` (bỏ qua `null`) trong `views.js` và thêm kiểm tra hồi quy J5 xác nhận `.slide-manager` không chứa chữ `null`/`undefined`; chạy lại toàn bộ bộ kiểm thử sau sửa.
- **Node “cần xem tay” (incomplete, không phải vi phạm):**
  - `color-contrast` (345 node trên toàn bộ lượt quét): chủ yếu là ký tự mũi tên `→`/`↓`/`↑` trong `<span aria-hidden="true">` (axe bỏ qua nội dung chỉ có ký tự không phải chữ), một số node trên nền ảnh/trạng thái hover, và **canvas preview của Xưởng thiết kế** (axe không phân tích pixel canvas; màu chữ trên canvas do ứng dụng chọn theo bảng màu có kiểm tương phản, xem `docs/design-review.md`).
  - `video-caption` (1 node): video motion không có caption; video không có âm thanh (chỉ 1 luồng hình ảnh H.264 theo `ffprobe`), đã bổ sung đoạn mô tả văn bản trong dialog cho trình đọc màn hình. Đây là hạn chế được ghi nhận, không phải lỗi che giấu.

## 5. Kiểm tra bàn phím & trợ năng thủ công (có bằng chứng tự động)

- Skip-link là focus đầu tiên (C7, E2E #2).
- Tab năng lực: điều hướng đầy đủ bằng mũi tên/Home/End (C3, E2E #1).
- Menu mobile: bẫy focus, Esc trả focus, khóa cuộn (D1–D6, E2E #4).
- Dialog mẫu: bẫy focus 12 lần Tab/Shift+Tab, đóng bằng Esc/nút/backdrop, trả focus về thẻ (E7–E11, E2E #5).
- Brief Builder: lỗi có `role=alert`, `aria-invalid`, `aria-describedby`, focus lỗi đầu tiên, link summary nhảy đúng trường (F2–F4, E2E #7).
- Xưởng thiết kế: nút đổi thứ tự slide có `aria-label` khớp glyph CSS; nút xóa có xác nhận 2 bước và Escape hủy; vùng chạm ≥ 44px trên mobile 375px (J-section, E2E #10, #12).
- Vùng chạm ≥ 44×44px tại 375px cho các phần tử tương tác chính (B7) và trong Xưởng thiết kế (E2E #12).
- `prefers-reduced-motion`: tắt marquee/reveal, dải định dạng wrap không tràn ngang ở 320/375/1440 (H1, H2).
- Không JavaScript: nội dung vẫn đọc được, không bị ẩn bởi reveal, có ghi chú noscript ở Brief Builder (H3); menu mobile vẫn mở được nhờ fallback CSS `html:not(.js)`.

## 6. Bằng chứng ảnh chụp

24 ảnh trong `docs/evidence/screens/` (chụp bằng Playwright + Chrome hệ thống, `scripts/capture-evidence.mjs`):

- Trang tĩnh đầy đủ @1440px: `index-1440.png`, `mau-1440.png`, `quy-trinh-1440.png`, `brief-1440.png`, `404-1440.png`.
- Trang tĩnh đầy đủ @390px: `index-390.png`, `mau-390.png`, `quy-trinh-390.png`, `brief-390.png`.
- Trạng thái tương tác: `state-mau-dialog-poster-1440.png`, `state-mau-dialog-video-1440.png`, `state-brief-errors-1440.png`, `state-brief-example-1440.png`, `state-menu-mobile-390.png`, `state-index-reduced-motion-1440.png`.
- Xưởng thiết kế @1440px (6 ảnh): bàn làm việc, trình biên tập poster, trình biên tập infographic, trình biên tập bài trình bày, trạng thái đổi theme/tạo dự án, trạng thái xuất tệp.
- Xưởng thiết kế @390px (3 ảnh): bàn làm việc mobile, trình biên tập mobile, trạng thái/lọc mobile.

Ảnh chụp là bằng chứng thị giác; kiểm tra tự động (tràn ngang, kích thước, vị trí focus, console) mới là bằng chứng máy kiểm chứng.

Ảnh production (chụp trên `https://kimquan2005-a11y.github.io`, 2026-12-20): `production-home-1440.png`, `production-studio-slides-1440.png` — tổng cộng 26 ảnh trong `docs/evidence/screens/`.

## 7. Cách chạy lại

```powershell
cd "D:\khởi nghiệp\web-studio\projects\ai-graphic-studio"
npm.cmd install
npm.cmd test          # tự build + 91 kiểm tra
npm.cmd run test:e2e  # tự build + 14 Playwright Test
npm.cmd run test:a11y # tự build + 38 lượt axe
npm.cmd run lighthouse
```

Các lệnh trên chạy local, không gửi dữ liệu ra ngoài, không cần tài khoản. Kiểm tra production (2026-12-20) chạy Playwright + Lighthouse trực tiếp trên `https://kimquan2005-a11y.github.io` bằng script tạm (không đưa vào repo vì cần mạng); kết quả lưu ở `docs/evidence/production-check.json`, `docs/evidence/lighthouse-production-summary.json` và `docs/evidence/lighthouse-production/`.

## 8. Hạn chế của kiểm thử

- Chỉ chạy trên Chrome 159 / Windows 11; chưa chạy Firefox, WebKit/Safari, Edge thật hoặc thiết bị di động vật lý.
- Không có backend nên không có kiểm thử API/DB/auth; phạm vi bảo mật tập trung vào client-side (xem `docs/security-review.md`).
- Lighthouse local đo trên localhost không nén/không CDN (chỉ để đối chiếu); Lighthouse production (10 lượt, `lighthouse-production-summary.json`) đo trên GitHub Pages thật — mobile TB 89 (`studio.html` 73, TBT 1620 ms), desktop TB 100. Mobile `studio.html` vẫn dưới ngưỡng 90 và chỉ đo 1 lần trên production, chưa đo RUM/thực tế nhiều thiết bị.
- `tests/run-tests.mjs` chạy tuần tự và mất ~4,3 phút; chưa có test song song hóa.
- Video không có caption vì không có lời thoại/âm thanh; đã có mô tả văn bản thay thế. Nếu sau này thêm âm thanh, cần bổ sung caption/transcript đạt WCAG.
- Tệp PPTX chưa được mở trong Microsoft PowerPoint / LibreOffice / WPS (máy không cài); mới kiểm cấu trúc gói OOXML, số slide, shape/text gốc, ghi chú và việc không nhúng ảnh. PDF là raster JPEG, không kiểm tra ngữ nghĩa vector/CMYK.
- Canvas preview của Xưởng thiết kế không được axe phân tích tương phản điểm ảnh; kiểm tra bằng mắt trên ảnh chụp và bảng màu có kiểm tương phản.
