# Rà soát bảo mật & quyền riêng tư — Website AI Graphic Studio

- **Ngày rà soát:** 2026-12-19 · **cập nhật sau deploy:** 2026-12-20.
- **Phạm vi:** toàn bộ mã nguồn trong `src/`, `scripts/`, `tests/`, tài liệu `docs/` và thư mục build `dist/` (74 tệp, 9.864.816 byte khi không đặt `SITE_URL`), cùng bản deploy công khai trên GitHub Pages `https://kimquan2005-a11y.github.io/` (nhánh `gh-pages`).
- **Trạng thái:** website tĩnh + ứng dụng client-side **đã deploy công khai** trên GitHub Pages (repo công khai `kimquan2005-a11y/kimquan2005-a11y.github.io`, HTTPS bắt buộc); chưa có backend, database hay đăng nhập.
- **Nguyên tắc:** chỉ ghi nhận những gì đã kiểm tra thật; không có secret trong source/tài liệu/bằng chứng.

## 1. Mô hình mối đe dọa (gọn)

| Thành phần | Bề mặt tấn công | Đánh giá |
|---|---|---|
| Nội dung tĩnh (`*.html`, CSS, JS, ảnh, font, video) | Sửa nội dung khi chưa có quyền ghi hosting; không có đầu vào phía server | Rủi ro thấp khi triển khai trên hosting tĩnh có HTTPS |
| Brief Builder (client-side) | Dữ liệu người dùng nhập vào form, lưu `localStorage`, hiển thị preview, sao chép/tải `.txt` | Đã chống XSS bằng DOM API + `textContent`; dữ liệu không rời máy người dùng |
| Xưởng thiết kế `studio.html` (client-side) | Tên dự án, nội dung chữ/slide/ghi chú nhập vào editor, lưu `localStorage` (`ags.studio.v1`), vẽ canvas, xuất PNG/PDF/PPTX | Editor dựng bằng DOM API + `textContent`/`value` (không `innerHTML` với dữ liệu người dùng); dữ liệu được chuẩn hoá/giới hạn trước khi dùng; file xuất sinh cục bộ bằng Blob, không upload |
| Thư viện xuất tệp (vendored) | `pptxgen.bundle.js` 4.0.1, `jspdf.umd.min.js` 4.2.1 chạy trong trình duyệt | Bản sao cố định trong `src/assets/vendor/`, nạp lazy khi bấm xuất, không gọi mạng; không nhận mã từ bên ngoài |
| Server dev/preview `scripts/serve.mjs` | Chỉ dùng local cho dev/preview, bind mặc định `127.0.0.1`, không dùng production | Đã rà soát path traversal, method, header; không có auth/upload |
| Dependency phát triển (`devDependencies`) | Cài qua npm khi build/test | `npm audit` 0 lỗ hổng; không nằm trong `dist/` |
| Liên kết ra ngoài | 6 liên kết `https://` trong `mau.html` (nguồn ảnh CC0 + giấy phép CC0) | Người dùng tự bấm; `target="_blank"` đều có `rel="noopener noreferrer"` |

**Không tồn tại trong hệ thống:** API, endpoint nhận form, database, phiên đăng nhập, cookie, analytics, script bên thứ ba, iframe, WebSocket, service worker, tải tệp lên.

## 2. Kiểm soát đã áp dụng trong mã nguồn

### 2.1. Chống XSS và xử lý dữ liệu người dùng

- `src/assets/js/brief.js` dựng preview và văn bản brief **chỉ bằng DOM API** (`createElement`, `textContent`, `appendChild`); không dùng `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`eval`/`new Function` với dữ liệu người dùng. Quét toàn bộ `src/` không tìm thấy các API này trong mã thực thi.
- `src/assets/js/studio/views.js` và `app.js` dựng thẻ dự án, trình biên tập, danh sách slide, thông báo trạng thái bằng DOM API (`h()` → `createElement`/`textContent`/`value`); tên dự án và nội dung chữ do người dùng nhập không bao giờ được gán vào `innerHTML`. Dữ liệu đọc từ `localStorage` được `normalizeProject` chuẩn hoá kiểu, cắt độ dài (tên ≤ 60 ký tự, tối đa 40 dự án, số slide/trường theo giới hạn) và bọc `try/catch`; dữ liệu hỏng hoặc storage bị chặn không làm sập ứng dụng (có thông báo trạng thái lưu lỗi).
- Nội dung tải về tạo bằng `Blob` (`text/plain;charset=utf-8` cho brief; PNG/PDF/PPTX từ canvas/thư viện) + `URL.createObjectURL`, không chèn HTML; URL được thu hồi sau khi dùng.
- Dữ liệu nháp trong `localStorage` được đọc qua `JSON.parse` có `try/catch`, sau đó kiểm tra kiểu/độ dài trước khi dùng; nháp hỏng hoặc `localStorage` bị chặn không làm hỏng trang.
- Đã kiểm thử thật (F13–F16): nhập `<img src=x onerror=...>`, `<script>`, `<svg onload=...>` vào các trường — preview chỉ hiện chuỗi văn bản, **0 phần tử chèn thêm**; nháp độc hại trong `localStorage` được khôi phục an toàn (chỉ `textContent`), nháp hỏng bị bỏ qua êm, và trường hợp `localStorage` bị chặn vẫn chạy với thông báo “Không lưu được nháp”. Bằng chứng: `docs/evidence/test-results.json`.

### 2.2. Giới hạn đầu vào (phía client, cho chất lượng dữ liệu)

- `maxlength` trên các trường: 80/600/400/500/600/500/80/80 theo thiết kế; validation bắt buộc 5 mục (tên dự án, ≥ 1 đầu ra, mục tiêu, khách hàng mục tiêu, thông điệp chính) và hiển thị lỗi bằng chữ + `role="alert"` + `aria-invalid`.
- Đây là kiểm soát UX, **không phải** ranh giới bảo mật phía server vì không có server nhận dữ liệu.

### 2.3. Quyền riêng tư

- Brief chỉ nằm trong trình duyệt người dùng (bộ nhớ trang + `localStorage` khóa `ags.brief.v1`), không có request mạng nào mang dữ liệu brief: F6 xác nhận submit không reload và không phát sinh request non-GET; rà soát mã `brief.js` không có `fetch`/`XMLHttpRequest`/`sendBeacon`; báo cáo Lighthouse ghi nhận mọi request của `brief.html` đều tới máy chủ tĩnh local (không có domain bên thứ ba).
- Nút “Xóa toàn bộ” xác nhận 2 bước, xóa form + nháp `localStorage`; kiểm F9–F10 (Hủy giữ dữ liệu, Xác nhận xóa cả form và nháp, reload không khôi phục, 0 lỗi).
- Không cookie, không analytics, không fingerprinting, không lưu IP trong ứng dụng. Trên production, GitHub Pages (nhà cung cấp hosting) có thể ghi access log phía hạ tầng theo chính sách của GitHub — website không kiểm soát và không truy cập các log này; không có mã theo dõi nào được nhúng.
- Lưu ý riêng tư: nháp trong `localStorage` đọc được bởi bất kỳ script nào chạy cùng origin; vì vậy khi deploy phải giữ nguyên nguyên tắc **không nhúng script bên thứ ba** (analytics, chat widget, quảng cáo). Trên máy dùng chung, người khác dùng cùng hồ sơ trình duyệt có thể đọc được nháp — không nên nhập thông tin bí mật/nhạy cảm vào brief.
- **Xưởng thiết kế:** dự án lưu trong `localStorage` khóa `ags.studio.v1` trên trình duyệt người dùng; không có `fetch`/`XMLHttpRequest`/`sendBeacon` trong các mô-đun `src/assets/js/studio/` (đã quét mã nguồn). Việc xuất PNG/PDF/PPTX diễn ra hoàn toàn cục bộ (canvas + thư viện vendor self-host), tệp được tải xuống qua `Blob` + `URL.createObjectURL`. Cùng lưu ý như brief: không nhúng script bên thứ ba và không lưu thông tin nhạy cảm trong dự án vì `localStorage` cùng origin đọc được bởi mọi script trên origin; xóa dữ liệu trình duyệt sẽ mất dự án (không có bản sao trên máy chủ).

### 2.4. Liên kết ngoài

- Toàn bộ liên kết ngoài (6 URL `https://`) nằm trong phần ghi công ảnh CC0 ở `mau.html` (5 nguồn ảnh + giấy phép Creative Commons Zero); không tải tài nguyên từ các domain này (không `<img src>`, `<script>`, `<link>`, `@import` ra ngoài).
- Mọi liên kết mở tab mới đều có `rel="noopener noreferrer"` (kiểm E14).

### 2.5. Build & phạm vi phát hành

- `scripts/build.mjs` chỉ copy `src/` → `dist/` và kiểm tra liên kết/asset nội bộ; không copy `node_modules/`, `tests/`, `scripts/`, `docs/`, `BRIEF.md`, `README.md`.
- `dist/` không chứa mã nguồn phía máy chủ; 6 trang HTML + asset tĩnh, trong đó 2 thư viện vendor (`pptxgen.bundle.js`, `jspdf.umd.min.js`) được sao chép nguyên trạng từ `src/assets/vendor/` và không gọi mạng.
- Không có source map, không secret, không tệp `.env` trong project. Không dùng biến bí mật; biến duy nhất là `SITE_URL` (không bí mật) và `CHROME_PATH` (đường dẫn công cụ đo).
- Build từ chối `SITE_URL` sai định dạng hoặc có query/hash (G2) — tránh sinh canonical/sitemap sai.

### 2.6. Server local `scripts/serve.mjs` (chỉ dev/preview)

| Kiểm soát | Cách làm | Ghi chú |
|---|---|---|
| Bind mặc định | `127.0.0.1`, cổng 4173 | Không phơi ra mạng LAN nếu không truyền `--host 0.0.0.0` |
| Path traversal | `path.resolve(ROOT, rel)` + kiểm tra `candidate === ROOT` hoặc bắt đầu bằng `ROOT + path.sep` | Request thoát khỏi thư mục phục vụ bị trả 404 |
| Ký tự NUL / URL hỏng | `decodeURIComponent` có `try/catch` (400), chặn `\0` (400) | — |
| Phương thức | Chỉ `GET`/`HEAD`; còn lại `405` kèm `Allow: GET, HEAD` | — |
| Range request | Parse `bytes=start-end`, trả `206`/`416` hợp lệ | Cần cho tua video MP4 |
| Header bảo mật | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` | Chưa có CSP, HSTS, COEP/CORP — xem mục 4 |
| Cache | `Cache-Control: no-store` | Phù hợp dev/preview, không phải cấu hình production |
| 404 | Trả HTTP 404 thật với `404.html` (có `meta robots noindex`) | Kiểm A13, E2E #13 |
| Lỗi | Bắt exception, trả 500 gọn, không lộ stack ra client | — |

**Không dùng `serve.mjs` làm server production.** Khi deploy chỉ phục vụ `dist/` tĩnh qua hosting/CDN có HTTPS.

### 2.7. Thư viện xuất tệp & kiểm thử/E2E

- **Vendored:** `pptxgen.bundle.js` (PptxGenJS 4.0.1, 450,1 KB) và `jspdf.umd.min.js` (jsPDF 4.2.1, 410,3 KB) là bản sao cố định trong `src/assets/vendor/`, không cài từ CDN, không gọi mạng khi chạy; chỉ được nạp động (`import()`/`<script>` chèn lúc bấm xuất) nên không nằm trong đường tải ban đầu của trang. Không có cơ chế nhận mã/tệp từ xa.
- Playwright chạy Chrome hệ thống (`channel: 'chrome'`), không dùng dịch vụ cloud, không upload báo cáo ra ngoài.
- Toàn bộ artifact/bằng chứng nằm trong `docs/evidence/` cục bộ.

## 3. Dependency & secret

- `npm audit --json` lúc `2026-12-20T10:47:52.364Z` (npm 11.21.3; lần đầu `2026-12-19T11:28:07.031Z`): **0 lỗ hổng** — info 0, low 0, moderate 0, high 0, critical 0; tổng 152 dependency. Bằng chứng: `docs/evidence/npm-audit-summary.json`.
- Đã xử lý 2 cảnh báo `high` (dev-only, đường phụ thuộc `pptxgenjs → image-size@1.2.1`) bằng `overrides` trong `package.json` ghim `image-size` lên `^2.4.0`; `npm audit` sau đó về 0. Lưu ý `pptxgenjs` chỉ được dùng làm công cụ dev để tạo bundle trình duyệt và không tham chiếu `image-size` trong bundle đã vendored.
- Toàn bộ dependency là `devDependencies` (`@playwright/test`, `@axe-core/playwright`, `lighthouse`, `sharp`, `pptxgenjs`, `jspdf` và dependency con); website sau build không cần Node hay `node_modules`.
- Quét mẫu secret (`BEGIN PRIVATE KEY`, `BEGIN RSA/EC/OPENSSH PRIVATE KEY`, `api_key`, `secret`, `password`) trên `src/`, `scripts/`, `tests/`, `docs/` (trừ JSON Lighthouse): **0 kết quả**.
- Không có tệp `.env`, không có token trong repo/tài liệu. Tài khoản ngoài duy nhất được dùng là tài khoản GitHub của chủ dự án (`kimquan2005-a11y`) sau khi người dùng tự xác thực thiết bị qua `gh` CLI portable; token do `gh` lưu trong OS keyring, không nằm trong thư mục dự án. Repo không chứa `node_modules/`, `dist/` hay log.

## 4. Hạn chế & việc cần làm khi deploy

| # | Hạn chế hiện tại | Rủi ro | Cách xử lý khi được phép deploy |
|---:|---|---|---|
| 1 | `scripts/serve.mjs` (local) chưa gửi `Content-Security-Policy`/`Strict-Transport-Security`; GitHub Pages cũng không cho đặt CSP tùy chỉnh | Thấp–trung bình: website tĩnh, không có form nhận dữ liệu, không script bên thứ ba | Không dùng `serve.mjs` cho production. Production đã có HSTS (`Strict-Transport-Security: max-age=31556952`) do GitHub Pages; muốn CSP tùy chỉnh phải chuyển sang Cloudflare Pages/Vercel hoặc đặt lớp proxy (chưa làm, cần tài khoản thêm) |
| 2 | ~~Chưa có HTTPS/domain thật~~ **đã xử lý** | — | Đã deploy GitHub Pages với HTTPS bắt buộc (`https_enforced: true`), HSTS; build với `SITE_URL=https://kimquan2005-a11y.github.io` sinh canonical/`og:url`/`sitemap.xml` tuyệt đối |
| 3 | ~~Chưa cấu hình cache/nén/CDN~~ **đã có gzip + CDN GitHub Pages**; cache asset chỉ `max-age=600`, không có `Cross-Origin-Resource-Policy` tùy chỉnh | Thấp (ảnh hưởng hiệu năng nhiều hơn bảo mật) | GitHub Pages tự gzip + CDN + HTTP/2; cache lâu hơn/CORP/COEP cần hosting khác (Cloudflare Pages/Vercel) nếu muốn |
| 4 | Validation chỉ phía client | Không có server nên không có rủi ro injection phía server | Nếu sau này thêm backend nhận brief: validate lại phía server, giới hạn kích thước, rate limit, CSRF, chống spam; khi đó cần đánh giá lại mối đe dọa và bổ sung chính sách quyền riêng tư |
| 5 | `localStorage` cùng origin đọc được bởi mọi script trên origin | Trung bình nếu nhúng bên thứ ba | Giữ nguyên không nhúng script bên thứ ba; nếu buộc phải nhúng, chuyển lưu nháp sang chỉ trong bộ nhớ hoặc mã hóa/không lưu |
| 6 | Chưa quét SAST/DAST chuyên sâu | Thấp với website tĩnh nhỏ | Có thể bổ sung ESLint security plugin hoặc OWASP ZAP baseline sau khi deploy |
| 7 | Liên kết ngoài phụ thuộc domain của Wikimedia/rawpixel/Creative Commons | Chỉ ảnh hưởng điều hướng khi người dùng bấm | Định kỳ kiểm tra link; nội dung website không phụ thuộc các domain này |
| 8 | Ảnh/video/font trong `dist/` là tài sản công khai | Không có | Không đưa dữ liệu nội bộ/dự án khách hàng thật vào `src/assets/` khi chưa được phép; hiện chỉ dùng đầu ra dự án mẫu và ảnh CC0 |

| 9 | Tệp xuất (PNG/PDF/PPTX) do thư viện bên thứ ba vendored tạo trong trình duyệt | Thấp: thư viện cố định, không nhận dữ liệu mạng; lỗi thư viện chỉ ảnh hưởng tác vụ xuất cục bộ | Bản sao cố định trong `src/assets/vendor/`; cập nhật có kiểm soát khi có bản vá; không có upload/xử lý phía máy chủ |
| 10 | `localStorage` chứa dự án Xưởng thiết kế (`ags.studio.v1`) đọc được bởi script cùng origin | Trung bình nếu nhúng bên thứ ba | Nguyên tắc **không nhúng script bên thứ ba** được giữ nguyên trên production (không analytics/chat/widget); không lưu thông tin nhạy cảm trong dự án |

### 4.1. Quan sát sau deploy (2026-12-20)

- **Header thật từ `https://kimquan2005-a11y.github.io/`:** `HTTP/1.1 200 OK`, `Server: GitHub.com`, `Content-Type: text/html; charset=utf-8`, `Content-Encoding: gzip`, `Strict-Transport-Security: max-age=31556952`, `Cache-Control: max-age=600`, `Access-Control-Allow-Origin: *`, `x-proxy-cache: MISS`, `ETag`; URL `http` sẽ được GitHub Pages chuyển sang `https` (HTTPS bắt buộc). Không có CSP tùy chỉnh (giới hạn GitHub Pages).
- **Repo công khai:** chỉ chứa source, tests, scripts, tài liệu, bằng chứng; `node_modules/`, `dist/` bị `.gitignore`; bản deploy nằm trên nhánh `gh-pages` (chỉ nội dung tĩnh của `dist/` + `.nojekyll`). Không có `.env`/secret trong lịch sử commit (commit đầu `f319d46`).
- **Kiểm tra production 45/45** (`docs/evidence/production-check.json`) xác nhận không có request bên thứ ba, không lỗi console/network, xuất tệp chạy cục bộ trên trình duyệt.
- **Việc chưa làm:** CSP tùy chỉnh, quét SAST/DAST chuyên sâu (OWASP ZAP...), kiểm thử xâm nhập độc lập — ngoài phạm vi website tĩnh không backend; có thể bổ sung nếu chuyển hosting hoặc mở rộng phạm vi.

## 5. Kết luận

Trong phạm vi một website tĩnh không backend, không thu thập dữ liệu, cấu hình bảo mật và quyền riêng tư ở mức **tốt**: không có secret trong repo, 0 lỗ hổng dependency đã biết tại ngày rà soát (152 dependency dev), chống XSS bằng DOM API + đã kiểm thử thực tế, không rò rỉ dữ liệu brief hay dự án Xưởng thiết kế, liên kết ngoài an toàn. Đã deploy công khai trên GitHub Pages với HTTPS bắt buộc + HSTS + gzip/CDN; **CSP tùy chỉnh, cache dài hạn/CORP, chính sách log truy cập của nhà cung cấp và quét SAST/DAST chuyên sâu** là các việc còn lại, không chặn phát hành với phạm vi hiện tại (ghi rõ trong mục 4 và 4.1).
