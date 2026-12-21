# Báo cáo kiểm thử — Website AI Graphic Studio

- **Ngày thực hiện:** 2026-12-19 (bộ kiểm thử gốc) · **chạy lại toàn bộ 2026-12-21** sau khi **tối ưu font còn 12 WOFF2**, **sửa CLS `studio.html`** và bổ sung **bộ công cụ PPTX** (validator cấu trúc + hậu xử lý animation OOXML); **kiểm tra production + Lighthouse production 2026-12-21** trên URL công khai (giờ lưu bằng chứng: UTC; máy chạy UTC+7).
- **Môi trường:** Windows 11, Node.js v26.15.1, npm 11.21.3, Google Chrome 159.0.8154.108 (Playwright dùng `channel: 'chrome'`), Lighthouse 13.9.1.
- **Đối tượng kiểm thử:** bản build tĩnh `dist/` — build local không đặt `SITE_URL`: **80 tệp, 11.648.444 byte** (không có canonical/`sitemap.xml`); bản deploy build với `SITE_URL=https://kimquan2005-a11y.github.io`: **81 tệp, 11.650.815 byte** (gồm `sitemap.xml` 6 URL, 947 byte); cả hai phục vụ bởi `scripts/serve.mjs` (Node `http` thuần, zero-dependency) — và **bản deploy công khai** tại `https://kimquan2005-a11y.github.io/` (GitHub Pages, nhánh `gh-pages`, commit `11dc106`, 82 tệp theo dõi gồm `.nojekyll`, HTTPS bắt buộc).
- **Nguyên tắc:** mọi kết quả dưới đây là kết quả chạy thật, lưu trong `docs/evidence/`; không có kết quả suy đoán.

## 1. Tổng hợp kết quả

| Bộ kiểm thử | Lệnh | Kết quả | Thời gian | Bằng chứng |
|---|---|---|---|---|
| Kiểm thử chức năng/SEO/a11y/studio/kho | `node tests/run-tests.mjs --dir dist` (hoặc `npm.cmd test`) | **104/104 đạt · 0 lỗi** | 294,9 giây | `docs/evidence/test-results.json` (`executedAt 2026-12-21T09:47:42.928Z`) |
| Playwright Test (E2E) | `npm.cmd run test:e2e` | **14/14 passed** · 0 failed · 0 skipped · 0 flaky | 34,8 giây | `docs/evidence/e2e-results.json` (`startTime 2026-12-21T09:48:24.020Z`) |
| axe-core accessibility | `node tests/a11y-check.mjs` (hoặc `npm.cmd run test:a11y`) | **40/40 lượt 0 vi phạm** · 1.722 pass · 0 lỗi chạy · 401 node incomplete | 165,0 giây | `docs/evidence/a11y-results.json` (`executedAt 2026-12-21T09:51:49.817Z`) |
| Lighthouse local (6 trang × mobile/desktop) | `node scripts/lighthouse.mjs` (hoặc `npm.cmd run lighthouse`) | 12/12 lượt đo thành công (127,8 giây) — desktop Perf TB **100**, mobile Perf TB **97** | xem `lighthouse-summary.json` | `docs/evidence/lighthouse-summary.json` (`2026-12-21T10:04:26.149Z`) + `docs/evidence/lighthouse/` |
| **Bộ công cụ PPTX — unit/CLI** | `npm.cmd run test:pptx` | **14/14 pass · 0 fail · 0 skip** (validator, round-trip animation, âm tính, CLI) | — | `docs/evidence/pptx-tools-test.log` |
| **Validator PPTX trên tệp mẫu Kho** | `npm.cmd run validate:pptx -- src/kho/files/tra-may-bai-trinh-bay-5-slide.pptx --json --out docs/evidence/pptx-validation-kho.json` | **17 check: 16 pass, 1 cảnh báo, 0 lỗi** · `ok: true` · 55 part, 5 slide, 0 timing/transition/effect, 117.462 B | — | `docs/evidence/pptx-validation-kho.json` (`generated_at 2026-12-21T09:52:02.293Z`) |
| npm audit | `npm audit --json` | 0 lỗ hổng trên 152 dependency dev | — | `docs/evidence/npm-audit-summary.json` (`2026-12-21T10:15:13.069Z`) |
| Kiểm tra production (URL công khai) | Playwright chạy trên `https://kimquan2005-a11y.github.io` | **59/59 đạt · 0 lỗi** (6 trang + 404 + `/kho/…` + tải tệp từ Kho + sitemap/robots/OG + video Range + studio xuất PNG/PDF/PPTX + Brief `.txt` + mobile 390) | — | `docs/evidence/production-check.json` (`executedAt 2026-12-21T10:07:01.562Z`) |
| Lighthouse production (6 trang × mobile/desktop) | Lighthouse 13.9.1 + Chrome headless trên URL công khai | 12/12 lượt thành công (146,0 giây) — desktop Perf TB **100**, mobile Perf TB **91**; A11y/BP/SEO 100 cả 12 lượt | xem `lighthouse-production-summary.json` | `docs/evidence/lighthouse-production-summary.json` (`2026-12-21T10:10:02.769Z`) + `docs/evidence/lighthouse-production/` |
| **Lighthouse production — `studio.html` mobile chạy lại 3 lượt** | Lighthouse 13.9.1 + Chrome headless, cùng URL | **90 / 90 / 90** · TBT 412 / 390 / 418 ms · CLS 0 / 0 / 0 · 24 request · 10 font (191,5–191,7 KB) | 3 lượt | `docs/evidence/lighthouse-production-studio-recheck.json` (`capturedAt 2026-12-21T10:10:54.615Z`) |

Thời điểm ghi bằng chứng (UTC):

- `test-results.json`: `2026-12-21T09:47:42.928Z` (104/104, 294.852 ms, Chrome 159.0.8154.108, targetDir `dist`, baseUrl `http://127.0.0.1:4317`)
- `e2e-results.json`: bắt đầu `2026-12-21T09:48:24.020Z` (14 expected, 0 unexpected/skipped/flaky, 34.816,924 ms)
- `a11y-results.json`: `2026-12-21T09:51:49.817Z` (40 lượt, 0 vi phạm, 1.722 pass, 401 incomplete, 165.043 ms)
- `pptx-tools-test.log`: `test:pptx` 14 pass, 0 fail, 0 skip (chạy 2026-12-21)
- `pptx-validation-kho.json`: `generated_at 2026-12-21T09:52:02.293Z` (17 check: 16 pass, 1 cảnh báo, 0 lỗi; `ok: true`; 5 slide; 0 animation; 55 part; 117.462 B)
- `lighthouse-summary.json`: `2026-12-21T10:04:26.149Z` (12 lượt local, 127.751 ms, 12/12 ok)
- `production-check.json`: `2026-12-21T10:07:01.562Z` (59/59 đạt, 0 lỗi; URL `https://kimquan2005-a11y.github.io`)
- `lighthouse-production-summary.json`: `2026-12-21T10:10:02.769Z` (12/12 lượt, 145.985 ms)
- `lighthouse-production-studio-recheck.json`: `capturedAt 2026-12-21T10:10:54.615Z` (3 lượt mobile `studio.html`: 90/90/90)
- `npm-audit-summary.json`: `2026-12-21T10:15:13.069Z` (npm 11.21.3; 152 dependency dev, 0 lỗ hổng)

### 1.1. Kiểm tra production chi tiết (`production-check.json`, 59/59 đạt)

- **6 trang nội dung** (`/`, `/mau.html`, `/quy-trinh.html`, `/brief.html`, `/kho.html`, `/studio.html` — 30 kiểm tra): HTTP 200; `title` > 5 ký tự + chứa “AI Graphic Studio”; đúng 1 `h1`; meta description > 30 ký tự; font tải xong (`document.fonts.status === 'loaded'`); `link[rel=canonical]` và `meta[property=og:url]` đúng URL tuyệt đối của từng trang (gồm `https://kimquan2005-a11y.github.io/kho.html`); 0 tràn ngang ở 1440 px; 0 lỗi console/requestfailed/HTTP ≥ 400.
- **Kho sản phẩm trên production (8 kiểm tra):**
  - `/kho/manifest.json`: HTTP 200, 7 mục.
  - 7 tệp kho: HTTP 200, tổng đúng **1.715.329 byte**, đúng MIME theo manifest, không tệp lỗi.
  - 3 ảnh xem trước: HTTP 200, `image/jpeg`, tải đủ.
  - Trang `/kho.html`: 7 thẻ, bộ đếm “7 tệp trong kho”, bộ đếm từng bộ lọc `all=7, poster=2, infographic=2, slides=3`, 7 nút tải có `download` + `href` bắt đầu `kho/files/`, 7 ảnh xem trước tải thành công, vùng lỗi ẩn, link điều hướng “Kho sản phẩm” hiển thị.
  - Lọc “Poster”: còn đúng 2 thẻ poster, `aria-pressed="true"`, bộ đếm “Hiển thị 2 / 7 tệp”.
  - Tải thật trong trình duyệt: bấm nút đầu tiên nhận tệp `tra-may-poster-ra-mat-poster.png` đủ **202.376 byte**, chữ ký PNG đúng.
  - Console/network của trang Kho: 0 lỗi.
- **404:** `/khong-co-trang-nay-kiem-thu` trả HTTP 404 thật, có 3 lối thoát; ghi nhận đúng 2 entry lỗi 404 dự kiến của Chrome (resource + console).
- **SEO/asset/header:** `sitemap.xml` HTTP 200, đúng 6 `<loc>` đều bắt đầu bằng `https://kimquan2005-a11y.github.io` và gồm `/`, `/mau.html`, `/quy-trinh.html`, `/brief.html`, `/kho.html`, `/studio.html`; `robots.txt` có `Sitemap: https://kimquan2005-a11y.github.io/sitemap.xml`; `og-cover.jpg` HTTP 200 `image/jpeg`; video `Range: bytes=0-1023` trả HTTP 206 đúng 1024 byte; header: `content-encoding: gzip`, `cache-control: max-age=600`, `server: GitHub.com`.
- **Xưởng thiết kế trên production:** 3 thẻ dự án mẫu; mở “Trà Mây — Poster ra mắt”, sửa tiêu đề thành “Sương núi thức dậy”, tải **PNG** `tra-may-poster-ra-mat-poster.png` (209.311 byte, 1080×1350) và **PDF** `tra-may-poster-ra-mat.pdf` (157.394 byte); mở “Bài trình bày 5 slide”, trình quản lý slide không còn chữ `null`/`undefined`, 5 slide, tải **PNG** slide (200.711 byte, 1920×1080) và **PPTX** `tra-may-bai-trinh-bay-5-slide.pptx` (117.462 byte, 55 entry, đúng các entry `[Content_Types].xml`, `ppt/presentation.xml`, `ppt/slides/slide1.xml`, `slide5.xml`, `ppt/notesSlides/notesSlide1.xml`, `notesSlide5.xml`; 0 tệp trong `ppt/media/`/`ppt/embeddings/`); 0 lỗi console/network.
- **Brief Builder trên production:** bấm “Điền ví dụ mẫu” → preview có “Trà Mây” và ghi chú “hư cấu”; tải tệp `.txt` thật `brief-tra-may-ra-mat-bo-suu-tap-2026-vi-du-mau-20261221.txt` 1.608 byte có “Trà Mây”; 0 lỗi console.
- **Mobile 390×844 trên production:** `/` và `/studio.html` đều tràn ngang 0; 0 lỗi console.
- Ảnh chụp production (cập nhật 2026-12-21): `docs/evidence/screens/production-home-1440.png`, `docs/evidence/screens/production-kho-1440.png`, `docs/evidence/screens/production-studio-slides-1440.png`.

## 2. Bộ 104 kiểm tra (`tests/run-tests.mjs`)

Bộ test tự sinh server tĩnh trên cổng riêng, mở Chrome thật qua Playwright, lắng nghe `console`/`pageerror`/`requestfailed`/HTTP ≥ 400 và ghi từng kết quả vào JSON. Các nhóm kiểm tra:

| Nhóm | Số mục | Kết quả | Nội dung chính |
|---|---:|---|---|
| 1. Build & `SITE_URL` (G1–G3) | 3 | 3/3 | Build có `SITE_URL` (chạy trong thư mục tạm): 6 canonical, 6 `og:url`, `og:image` tuyệt đối, sitemap 6 URL (gồm `kho.html`, không gồm 404), robots có `Sitemap:`, 404 giữ `noindex`; URL sai bị từ chối (exit 1); build không `SITE_URL`: 80 tệp, 7 HTML, có `kho/manifest.json` + tệp mẫu, không canonical/sitemap |
| 2. Cấu trúc, SEO, nội dung, tải trang (A1–A14) | 14 | 14/14 | Title/description duy nhất cho 6 trang nội dung, `lang=vi`, 1 `h1`/trang; landmarks + skip-link; `aria-current`; 0 lỗi console/runtime/network sau khi cuộn hết 6/6 trang; ảnh có kích thước/alt; cấp heading hợp lệ; JSON-LD parse được; 26 URL nội bộ kể cả fragment đều tồn tại; không anchor chết/button thiếu type; cả 6 trang dán nhãn trung thực dự án mẫu/hư cấu/CC0, không mailto/tel/placeholder; reveal chạy khi cuộn; năm hiện tại 2026; 404 trả HTTP 404 + `noindex` + 3 lối thoát; `robots.txt` hợp lệ |
| 3. Responsive & vùng chạm (B1–B7) | 7 | 7/7 | Không tràn ngang tại 320, 375, 768, 1024, 1440px cho 6/6 trang tĩnh sau khi cuộn hết; 404 ổn định ở 320/1440; 94 phần tử tương tác chính tại 375px đều ≥ 44×44px |
| 4. Trang chủ: tab, marquee, FAQ, reveal, skip-link (C1–C8) | 8 | 8/8 | 7 tab ARIA khớp 7 panel; click đổi panel; bàn phím ArrowRight/Down/Left/Up, Home, End, vòng; marquee dừng khi hover/focus và nút toggle đổi `aria-pressed`/nhãn; 6 FAQ mở/đóng bằng chuột & Enter; reveal ban đầu ẩn, sau cuộn hiện đủ; skip-link là focus đầu tiên và nhảy tới `#main`; 0 lỗi tích lũy |
| 5. Menu mobile 375px (D1–D6) | 6 | 6/6 | Mặc định ẩn nav; mở menu có `html.nav-open`, khóa cuộn, focus link đầu; bẫy focus vòng; Esc đóng + trả focus + mở khóa cuộn; chọn link điều hướng đúng trang; đổi lên desktop tự đóng |
| 6. Hồ sơ mẫu: lọc, dialog, video, ghi công (E1–E15) | 15 | 15/15 | Số đếm mặc định 12/5/2/2/3; từng bộ lọc đúng số thẻ, `aria-pressed`, `#archive-count`, empty ẩn; mở dialog có `html.dialog-open`, nội dung, khóa cuộn, focus nút đóng; đóng bằng nút X/Esc/click backdrop đều xóa nội dung và trả focus; bẫy focus 12 lần Tab/Shift+Tab vẫn trong dialog; video lazy chỉ tạo khi mở, phát thật 1920×1080, 33,27 giây, đóng thì xóa; 12/12 mẫu mở–đóng–trả focus; 5 nguồn CC0 + link ngoài `noopener`; 12/12 template có nhãn “Dự án mẫu” |
| 7. Brief Builder (F1–F18) | 18 | 18/18 | Trạng thái ban đầu; submit rỗng báo 5 lỗi + summary 5 link + focus ô đầu; link summary nhảy đúng trường; sửa trực tiếp xóa lỗi và mở khóa nút; preview dựng bằng DOM; submit hợp lệ không reload/không request; tải `.txt` đúng tên/nội dung; lưu nháp `ags.brief.v1` và khôi phục sau reload; xóa 2 bước; reload sau xóa không khôi phục; ví dụ mẫu Trà Mây 5/5 có nhãn; sao chép clipboard thật 1.257 ký tự; chống XSS với `<img onerror>`, `<script>`, `<svg onload>` (0 phần tử chèn, chỉ text); nháp độc hại/hỏng/bị chặn localStorage xử lý an toàn; debounce 400ms + flush `pagehide`; giới hạn `maxlength` 80/600/400/500/600/500/80/80 |
| 8. Reduced motion & không JavaScript (H1–H3) | 3 | 3/3 | `prefers-reduced-motion`: marquee dừng, nút pause ẩn/disabled, reveal hiện ngay; tại 320/375/1440 dải định dạng xuống dòng gọn, không tràn ngang, mọi mục trong khung, track trùng bị ẩn; tắt JavaScript: nội dung đọc được, reveal opacity 1, nav ngang hiện, brief hiện `noscript-note`, trên mobile (≤1080px) menu vẫn dùng được nhờ fallback `html:not(.js)` trong CSS |
| 9. Điều hướng chuỗi & anchor sâu (I1–I2) | 2 | 2/2 | Click nav tuần tự đúng trang/`h1`, 0 lỗi; anchor sâu `quy-trinh.html#kiem-chung` cuộn tới đúng mục |
| 10. Xưởng thiết kế `studio.html` (J1–J15) | 15 | 15/15 | Bàn làm việc: 3 dự án mẫu có nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0”, tạo mới 3 loại (poster/infographic/bài trình bày có sẵn 3 slide khởi tạo), đổi tên (kể cả tên rỗng → thông báo lỗi), nhân bản (đặt tên `(bản sao)`, `(bản sao) 2`…), xóa xác nhận 2 bước (Hủy giữ dữ liệu), lọc theo loại, lưu `localStorage` khóa `ags.studio.v1` và khôi phục sau reload; thao tác slide: thêm, đổi thứ tự lên/xuống, xóa có xác nhận (Escape hủy), nút icon dùng glyph CSS + `aria-label`, trình quản lý slide không chứa chữ `null`/`undefined`; đổi theme (paper/pine/clay/ink) vẽ lại canvas thật và lưu `aria-pressed`; sửa tiêu đề làm thay đổi điểm ảnh canvas; xuất **PNG** đúng kích thước (poster 1080×1350, infographic 1080×1620, slide 1920×1080), **PDF** đúng số trang/MediaBox, **PPTX** (chỉ bài trình bày) có `[Content_Types].xml`, presentation, đủ slide + notes, shape/text gốc, không có tệp media nhúng trong `ppt/media/` hay `ppt/embeddings/`; infographic không có nút PPTX; giới hạn 40 dự án; thông báo trạng thái đúng |
| 11. Kho sản phẩm & đưa tệp lên kho (K1–K13) | 13 | 13/13 | **K1** manifest 7 mục (poster 2, infographic 2, slides 3), 7 tệp + 3 ảnh xem trước đúng byte & chữ ký PNG/PDF/JPEG/PPTX. **K2** `kho/manifest.json` + 7 tệp (1.675 KiB) + 3 ảnh: HTTP 200, đúng MIME, khớp byte. **K3** 7 thẻ + 7 ảnh xem trước + 7 nút tải ≥ 44px; bấm tải nhận đủ 202.376 B; 0 lỗi runtime. **K4** lọc `slides:3 → poster:2 → infographic:2 → all:7`, `aria-pressed` & bộ đếm khớp. **K5** lỗi 503 → thông báo rõ + nút thử lại 44px; JSON sai → báo sai cấu trúc; thử lại → 7 thẻ, ẩn lỗi. **K6** quét 29 tệp sạch secret; `kho.html`/`studio.html` đủ lời giải thích công khai + PAT + localStorage; `kho.js` trang không dùng `innerHTML`; client thuần logic. **K7** kiểm token (fine-grained `github_pat_…`/classic `ghp_…`, không lộ token trong lỗi), storage lỗi/không có, manifest, 11 tên tệp xấu bị chặn, entry + merge không nhân đôi/không sửa input, base64 40KB + tiếng Việt, 10 mã lỗi GitHub. **K8** `checkToken` push=true OK (2 call, header chuẩn, token không vào URL); push=false/401/403/404/429/5xx/network/token sai phân loại đúng, không lộ token; `/user` lỗi 500 không chặn khi đã có quyền ghi. **K9** 2 nhánh × 3 blob → 2 tree (`base_tree` đúng) → 2 commit → 2 PATCH `force:false`; manifest `gh-pages` 2 mục (thay bản cũ cùng id, giữ mẫu), `main` 1 mục; live HEAD 200; 13 phase; token chỉ ở header. **K10** thử lại 1 lần khi non-fast-forward (9 blob, 3 tree, 3 commit, 3 PATCH, manifest không nhân đôi); hết lượt sau 3 PATCH → báo non-fast-forward, không đổi nhánh; `main` lỗi 500 → lỗi một phần (`partial`: 1 commit `gh-pages`, link live + entry), không chờ live. **K11** poll live 404×2→200 (3 HEAD) · hết lượt (3) · mất mạng (0) · tắt chờ (0 HEAD, không ảnh xem trước → 2 blob/nhánh) · manifest pretty + `\n` · 8 validate không gọi mạng · 5 kiểu manifest hỏng dừng trước blob · 6 lỗi API + network đúng mã. **K12** (trình duyệt thật, GitHub API giả lập) PNG 202.376 B → hộp thoại (rỗng/sai định dạng không gọi API; ẩn-hiện; 375px vừa màn hình, nút ≥ 44px) → kết nối `@kimquan2005-a11y` (2 call) → lưu `localStorage` → upload 6 blob thật (tệp trùng byte PNG xuất, ảnh xem trước JPEG), 2 tree, 2 commit, 2 PATCH `force:false`, manifest gộp giữ mục cũ, HEAD live 200 → link công khai; reload giữ token; ngắt kết nối xóa sạch; token không lọt DOM. **K13** (trình duyệt thật, giả lập) PATCH 401 → dừng ở nhánh `gh-pages` (3 blob, 1 tree, 1 commit, 1 PATCH, 0 HEAD); thông báo lỗi đúng + gợi ý thay token; nút bật lại; token vẫn lưu nhưng không lọt DOM; 0 lỗi console |

**Ghi chú kỹ thuật của bộ test:**

- Trang 404 cố ý trả HTTP 404 nên Chrome ghi một console error `Failed to load resource: ... 404`; bộ test cho phép đúng mẫu lỗi này khi kiểm tra trang 404, còn các trang khác yêu cầu 0 lỗi.
- Ảnh nằm trong tab ẩn của trang chủ không được trình duyệt tải cho tới khi mở tab; A5 chỉ kiểm ảnh đang hiển thị, C2 kiểm ảnh trong tab khi mở, và mọi ảnh vẫn được kiểm `width`/`height`/`alt` trong DOM.
- Kiểm tra PPTX đọc **danh sách entry trong central directory của zip** thay vì tìm chuỗi byte: PptxGenJS luôn ghi một entry thư mục rỗng `ppt/media/` (đã mở gói thật để xác nhận: không có tệp media nào bên trong, `[Content_Types].xml` không khai báo media), nên tiêu chí đúng là “không có entry không phải thư mục dưới `ppt/media/` hoặc `ppt/embeddings/`”.
- Canvas preview/export được đọc điểm ảnh qua một canvas phụ `{ willReadFrequently: true }` trong test (không sửa mã ứng dụng) để tránh cảnh báo đọc canvas tần suất cao của Chrome.
- Một số kiểm tra dùng `page.evaluate` đo trực tiếp DOM/canvas và đọc tệp tải về bằng Playwright `download` event; các tệp xuất được kiểm thêm thủ công bằng Python (`PIL`, `pypdf`, `python-pptx`) và `tar.exe` trong quá trình phát triển.
- **K7–K11** gọi trực tiếp các hàm của `src/assets/js/studio/kho.js` trong Node với `fetchImpl` giả lập GitHub API; **K12–K13** chạy trong trình duyệt thật, chặn route `api.github.com` bằng Playwright và trả dữ liệu giả lập. Không có request nào tới GitHub thật và không có token thật nào được dùng trong các test này.

## 3. Playwright Test (`tests/e2e/studio.spec.mjs`)

Cấu hình `playwright.config.mjs`: `testDir: ./tests/e2e`, 1 worker, không retry, `channel: 'chrome'`, `baseURL: http://127.0.0.1:4311`, webServer tự chạy `node scripts/serve.mjs --dir dist --port 4311 --quiet`, reporter list + JSON (`docs/evidence/e2e-results.json`).

14 test đã đạt (34,8 giây, bắt đầu `2026-12-21T09:48:24.020Z`):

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
14. 320px: 6 trang nội dung (gồm `kho.html`) không tràn ngang.

> Ghi chú: lần chạy ghi bằng chứng `e2e-results.json` ngày 2026-12-21 dùng trực tiếp `playwright.config.mjs` chuẩn (cổng 4311), không cần cấu hình tạm.

## 4. Kiểm toán axe-core (`tests/a11y-check.mjs`)

- **Công cụ:** `@axe-core/playwright` 4.14.1, axe-core 4.14.1.
- **Tags:** `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`.
- **Phạm vi 40 lượt quét:**
  - 7 trang (`index`, `mau`, `quy-trinh`, `brief`, `kho`, `studio`, `404`) × desktop 1440px + mobile 375px (reduced motion) = 14 lượt.
  - 7 tab năng lực trang chủ @1440px = 7 lượt.
  - `mau.html` lọc `identity`, dialog poster (desktop + mobile), dialog video = 4 lượt.
  - `brief.html` trạng thái lỗi, trạng thái ví dụ mẫu (desktop + mobile) = 3 lượt.
  - `studio.html` 8 trạng thái desktop (bàn làm việc, trình biên tập poster/infographic/bài trình bày, lọc, đổi tên, xác nhận xóa slide, xác nhận xóa dự án) + 4 trạng thái mobile 390px = 12 lượt.
- **Kết quả:** 0 vi phạm ở cả 40 lượt (critical 0, serious 0, moderate 0, minor 0), 1.722 lượt pass, 0 lỗi chạy (`executedAt 2026-12-21T09:51:49.817Z`, 165,0 giây).
- **Lịch sử sửa lỗi:** trước khi sửa, axe phát hiện 24 vi phạm serious trên 2 loại node: `.brand` (`label-content-name-mismatch` do `aria-label` khác nội dung chữ nhìn thấy — đã bỏ `aria-label`, thêm `<span class="sr-only">— về trang chủ</span>`) và `.marquee` trong chế độ reduced-motion (`scrollable-region-focusable` — đã cho dải định dạng wrap gọn thay vì cuộn ngang). Ở Xưởng thiết kế, 10 node `label-content-name-mismatch` trên nút đổi thứ tự slide (do chữ “Lên”/“Xuống” nhìn thấy khác `aria-label`) đã được sửa bằng cách bỏ chữ khỏi DOM và vẽ glyph bằng CSS `::before` (`↑`/`↓`) trên `.icon-btn[data-action="slide-up"|"slide-down"]`. Sau sửa, chạy lại đạt 0 vi phạm. **Sửa bổ sung 2026-12-20:** (a) trình quản lý slide từng hiện chữ “null” dưới nút “Thêm slide” do gọi DOM `append()` trực tiếp với giá trị `null` (chỉ xảy ra khi chưa đạt 8 slide) — đã chuyển sang `appendChildren()` (bỏ qua `null`) trong `views.js` và thêm kiểm tra hồi quy J5; (b) trang Kho mới có 7 vi phạm `label-content-name-mismatch` trên `a.kho-download` (desktop 1440 + mobile 375) do `aria-label` (“Tải tệp …”) không bắt đầu bằng nhãn nhìn thấy (“Tải PNG · 198 KB”) — đã đổi `aria-label` thành `<nhãn nhìn thấy> — <tên tệp>` (ví dụ “Tải PNG · 198 KB — tra-may-poster-ra-mat-poster.png”), chạy lại 40 lượt đạt 0 vi phạm.
- **Node “cần xem tay” (incomplete, không phải vi phạm) — 401 node trên toàn bộ 40 lượt quét:**
  - `color-contrast` — **386 node** (gồm 13 node ở `kho.html` desktop + 8 node ở `kho.html` mobile): chủ yếu là ký tự mũi tên `→`/`↓`/`↑` trong `<span aria-hidden="true">` (axe bỏ qua nội dung chỉ có ký tự không phải chữ), một số node trên nền ảnh/trạng thái hover, **ảnh xem trước trong thẻ Kho** và **canvas preview của Xưởng thiết kế** (axe không phân tích pixel ảnh/canvas; màu chữ trên canvas do ứng dụng chọn theo bảng màu có kiểm tương phản, xem `docs/design-review.md`).
  - `link-in-text-block` — **14 node**: liên kết nằm trong đoạn văn chỉ phân biệt bằng màu (axe để “cần xem tay”, không kết luận vi phạm); đã kiểm bằng mắt trên ảnh chụp.
  - `video-caption` — **1 node**: video motion không có caption; video không có âm thanh (chỉ 1 luồng hình ảnh H.264 theo `ffprobe`), đã bổ sung đoạn mô tả văn bản trong dialog cho trình đọc màn hình. Đây là hạn chế được ghi nhận, không phải lỗi che giấu.

## 5. Kiểm tra bàn phím & trợ năng thủ công (có bằng chứng tự động)

- Skip-link là focus đầu tiên (C7, E2E #2).
- Tab năng lực: điều hướng đầy đủ bằng mũi tên/Home/End (C3, E2E #1).
- Menu mobile: bẫy focus, Esc trả focus, khóa cuộn (D1–D6, E2E #4).
- Dialog mẫu: bẫy focus 12 lần Tab/Shift+Tab, đóng bằng Esc/nút/backdrop, trả focus về thẻ (E7–E11, E2E #5).
- Brief Builder: lỗi có `role=alert`, `aria-invalid`, `aria-describedby`, focus lỗi đầu tiên, link summary nhảy đúng trường (F2–F4, E2E #7).
- Kho sản phẩm: bộ lọc là nút có `aria-pressed` + bộ đếm cập nhật; nút tải là liên kết `<a download>` có tên đọc khớp nhãn nhìn thấy; vùng lỗi có thông báo rõ + nút “Thử tải lại” (K3–K5, axe 2 trạng thái trang Kho).
- Xưởng thiết kế: nút đổi thứ tự slide có `aria-label` khớp glyph CSS; nút xóa có xác nhận 2 bước và Escape hủy; hộp thoại kết nối GitHub có nhãn trường, nút hiện/ẩn token, nút ≥ 44px ở 375px (K12); vùng chạm ≥ 44px trên mobile 375px (J-section, E2E #10, #12).
- Vùng chạm ≥ 44×44px tại 375px cho 94 phần tử tương tác chính (B7) và trong Xưởng thiết kế (E2E #12).
- `prefers-reduced-motion`: tắt marquee/reveal, dải định dạng wrap không tràn ngang ở 320/375/1440 (H1, H2).
- Không JavaScript: nội dung vẫn đọc được, không bị ẩn bởi reveal, có ghi chú noscript ở Brief Builder (H3); menu mobile vẫn mở được nhờ fallback CSS `html:not(.js)`; Xưởng thiết kế hiện thông báo cần JavaScript + link thay thế (J13).

## 6. Bằng chứng ảnh chụp

**26 ảnh local** trong `docs/evidence/screens/` (chụp lại bằng Playwright + Chrome hệ thống, `node scripts/capture-evidence.mjs` ngày 2026-12-21):

- Trang tĩnh đầy đủ @1440px: `index-1440.png`, `mau-1440.png`, `quy-trinh-1440.png`, `brief-1440.png`, `kho-1440.png`, `404-1440.png`.
- Trang tĩnh đầy đủ @390px: `index-390.png`, `mau-390.png`, `quy-trinh-390.png`, `brief-390.png`, `kho-390.png`.
- Trạng thái tương tác: `state-mau-dialog-poster-1440.png`, `state-mau-dialog-video-1440.png`, `state-brief-errors-1440.png`, `state-brief-example-1440.png`, `state-menu-mobile-390.png`, `state-index-reduced-motion-1440.png`.
- Xưởng thiết kế @1440px (6 ảnh): `studio-dashboard-1440.png`, `studio-poster-1440.png`, `studio-infographic-1440.png`, `studio-slides-1440.png`, `state-studio-rename-1440.png`, `state-studio-delete-confirm-1440.png`.
- Xưởng thiết kế @390px (3 ảnh): `studio-dashboard-390.png`, `studio-slides-390.png`, `state-studio-delete-confirm-390.png`.

Ảnh chụp là bằng chứng thị giác; kiểm tra tự động (tràn ngang, kích thước, vị trí focus, console) mới là bằng chứng máy kiểm chứng.

**3 ảnh production** (chụp trên `https://kimquan2005-a11y.github.io`, cập nhật 2026-12-21): `production-home-1440.png`, `production-kho-1440.png`, `production-studio-slides-1440.png` — tổng cộng **29 ảnh** trong `docs/evidence/screens/`.

## 7. Cách chạy lại

```powershell
cd "D:\khởi nghiệp\web-studio\projects\ai-graphic-studio"
npm.cmd install
npm.cmd test          # tự build + 104 kiểm tra
npm.cmd run test:e2e  # tự build + 14 Playwright Test
npm.cmd run test:a11y # tự build + 40 lượt axe
npm.cmd run lighthouse
npm.cmd run test:pptx # 14 test công cụ PPTX (zero-dependency)
npm.cmd run validate:pptx -- src/kho/files/tra-may-bai-trinh-bay-5-slide.pptx --json
npm.cmd run pptx:postprocess -- inspect src/kho/files/tra-may-bai-trinh-bay-5-slide.pptx --json
```

Các lệnh trên chạy local, không gửi dữ liệu ra ngoài, không cần tài khoản. Hướng dẫn chi tiết công cụ PPTX (validator, hậu xử lý animation OOXML, phân định tự động vs kiểm tay) ở `docs/pptx-tools.md`. Kiểm tra production (2026-12-21) chạy Playwright + Lighthouse trực tiếp trên `https://kimquan2005-a11y.github.io` bằng script tạm (không đưa vào repo vì cần mạng); kết quả lưu ở `docs/evidence/production-check.json`, `docs/evidence/lighthouse-production-summary.json`, `docs/evidence/lighthouse-production/` và `docs/evidence/lighthouse-production-studio-recheck.json`.

Đối chiếu GitHub API thật (đường đọc + CORS preflight) được chạy thủ công bằng script tạm với token OAuth trong keyring `gh` (token không in ra, không lưu vào repo): `GET /repos/…` → 200 `permissions.push: true`, `GET /user` → 200 `kimquan2005-a11y`, `GET git/ref` + `git/commits` + `contents/{kho,src/kho}/manifest.json?ref={gh-pages,main}` → 200 (7 items), token sai → 401 `Bad credentials`; `OPTIONS` preflight cho `PATCH` kèm `Authorization, Content-Type, X-GitHub-Api-Version` → 204 `Access-Control-Allow-Origin: *`. **Đường ghi thật (`POST blob/tree/commit`, `PATCH ref`) chưa được chạy trên GitHub thật** vì cần fine-grained PAT do chủ repo tự tạo.

## 8. Hạn chế của kiểm thử

- Chỉ chạy trên Chrome 159 / Windows 11; chưa chạy Firefox, WebKit/Safari, Edge thật hoặc thiết bị di động vật lý.
- Không có backend của website nên không có kiểm thử API/DB/auth phía server; phạm vi bảo mật tập trung vào client-side + luồng GitHub API tùy chọn (xem `docs/security-review.md`).
- **Luồng đưa tệp lên kho:** đường ghi mới được kiểm thử với GitHub API giả lập (K9–K13); đường đọc, xác thực và CORS preflight đã đối chiếu GitHub API thật; **chưa có lần ghi thật nào bằng fine-grained PAT** — cần chủ repo tự tạo token và bấm thử. Token nằm trong `localStorage` (rủi ro nếu nhúng script bên thứ ba — nguyên tắc là không nhúng); tệp đưa lên kho là công khai trong lịch sử Git.
- **Lighthouse local** đo trên localhost không nén/không CDN (chỉ để đối chiếu): desktop Perf TB **100** (5/6 trang 100, `studio` 99), mobile Perf TB **97** (`index` 99, `mau` 100, `quy-trinh` 98, `brief` **88**, `kho` 100, `studio` 98). **Lighthouse production** 12 lượt trên GitHub Pages thật: desktop Perf TB **100** (`studio` 99), mobile Perf TB **91** (`kho` 97, `mau` 92, `brief` 91, `studio` 90, `quy-trinh` **87**, `index` **86**); A11y/BP/SEO 100 cả 24 lượt. Trung bình mobile đạt ngưỡng 90 nhưng còn 3 trang cá nhân dưới 90 do TBT trên CPU throttle 4× + dao động giữa các lần đo; mỗi trang × preset đo 1 lần (riêng `studio.html` mobile production chạy lại 3 lượt: 90/90/90), chưa đo RUM/nhiều thiết bị. Số **73** và số **85** cũ không còn là kết quả hiện tại (xem `docs/optimization-report.md`).
- `tests/run-tests.mjs` chạy tuần tự và mất ~4,9 phút (294,9 giây); chưa có test song song hóa.
- Video không có caption vì không có lời thoại/âm thanh; đã có mô tả văn bản thay thế. Nếu sau này thêm âm thanh, cần bổ sung caption/transcript đạt WCAG.
- **PPTX & animation OOXML:**
  - Tệp PPTX chưa được mở trong Microsoft PowerPoint / LibreOffice / WPS (máy không cài); mới kiểm cấu trúc gói OOXML, số slide, shape/text gốc, ghi chú, không nhúng ảnh bằng test và validator. PDF là raster JPEG, không kiểm tra ngữ nghĩa vector/CMYK.
  - `scripts/validate-pptx.mjs` tự động xác minh ZIP/CRC, OPC, content types, relationships, XML well-formed, shape id, thứ tự schema, timing/transition/bldLst; báo cáo tách `verified_automatically` và `requires_manual_desktop_check`. Trên PPTX mẫu trong Kho: **17 check — 16 pass, 1 cảnh báo, 0 lỗi**, `ok: true`; cảnh báo là 4 Override mồ côi `slideMaster2..5` do PptxGenJS 4.0.1 (`--strict` sẽ fail). Cấu trúc hợp lệ **không** bảo đảm hiển thị đúng font thay thế, vị trí/crop ảnh, phát animation thực tế, transition/audio/video trên máy đích.
  - `scripts/pptx-animation-postprocess.mjs` mới được kiểm bằng 14 test round-trip/âm tính/CLI trên deck mẫu/Canva export có sẵn; **chưa có vòng export mới trực tiếp qua Canva MCP** trong môi trường này (không có công cụ Canva MCP khả dụng) và **chưa phát thử animation trong PowerPoint desktop/LibreOffice** — xem `docs/pptx-tools.md`.
- Canvas preview của Xưởng thiết kế và ảnh xem trước trong Kho không được axe phân tích tương phản điểm ảnh; kiểm tra bằng mắt trên ảnh chụp và bảng màu có kiểm tương phản.
- `npm audit` là ảnh chụp tại `2026-12-21T10:15:13.069Z` (0 lỗ hổng / 152 dependency dev); không thêm dependency nào cho bộ công cụ PPTX (dùng Node built-in), nhưng mỗi lần đổi dependency cần chạy lại audit.
