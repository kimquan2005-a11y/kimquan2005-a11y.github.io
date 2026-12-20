# Rà soát thiết kế — Website AI Graphic Studio

- **Ngày:** 2026-12-19.
- **Người thực hiện:** Autonomous Web Development Studio (`web-director` + vai trò UI/UX, QA).
- **Tài liệu nền:** `docs/design-plan.md`, `BRIEF.md` mục 4.
- **Bằng chứng thị giác:** 24 ảnh trong `docs/evidence/screens/` (15 ảnh trang/trạng thái tĩnh 1440px & 390px + 6 ảnh Xưởng thiết kế desktop 1440px + 3 ảnh Xưởng thiết kế mobile 390px), chụp lại bằng `node scripts/capture-evidence.mjs`; số liệu tương phản tính bằng công thức WCAG; hành vi kiểm bằng Playwright/axe-core.

## 1. Đánh giá tổng quan

**Định hướng:** “Toà soạn in ấn gặp bản vẽ kỹ thuật” — nền giấy ấm `#F3EEE4`, mực xanh rêu `#14211B`, nhấn đất nung `#B44624/#9C3A1C`, vàng son `#D8B36B`, đường kẻ mảnh, số thứ tự biên tập, nhãn kỹ thuật monospace, bố cục bất đối xứng. Cách thể hiện này phù hợp với một xưởng thiết kế in ấn/trình bày và tránh được ngôn ngữ landing page SaaS đại trà (không gradient tím, không glassmorphism, không glow, không hero căn giữa + 3 card giống nhau). Xưởng thiết kế (`studio.html`) kế thừa nguyên bộ token này qua `studio.css` riêng nên vẫn cùng một bản sắc.

**Điểm mạnh đã thấy trong ảnh và mã:**

- Hệ thống phân cấp rõ: tiêu đề Playfair Display tương phản cao + thân bài Be Vietnam Pro dễ đọc; nhãn monospace tạo cảm giác “phiếu sản xuất”.
- Ảnh mẫu thật (poster, banner, catalogue, slide, brand sheet, video) là trung tâm trang Hồ sơ mẫu; thẻ có tỷ lệ nhất quán, chú thích ngắn, không nhồi icon trang trí.
- Nhãn trung thực “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0” xuất hiện ở đầu gallery, từng modal, footer, trang Quy trình và trên từng thẻ dự án mẫu trong Xưởng thiết kế; không có liên hệ/khách hàng/testimonial giả.
- Trạng thái tương tác được thiết kế đầy đủ: lỗi biểu mẫu có viền đỏ + chữ + icon, preview rỗng có hướng dẫn, nút disabled rõ ràng, dialog có credit và thông số, menu mobile toàn màn hình; Xưởng thiết kế có banner lưu trữ hỏng/đầy/bị chặn, trạng thái xuất “đang xuất / thành công / lỗi + nút phục hồi”, xác nhận xóa dự án/slide 2 bước.
- Chuyển động tiết chế: fade-up khi cuộn, gạch chân, marquee có nút tạm dừng thật; chế độ reduced-motion chuyển marquee thành dải wrap tĩnh 2 dòng ở desktop, 6–7 dòng ở mobile, không tràn ngang; editor vẫn vẽ lại canvas khi sửa nội dung với transition/animation ≈ 0.

## 2. Màu & tương phản (tính theo WCAG 2.x)

| Cặp màu | Tỷ lệ | Ngưỡng | Kết luận |
|---|---:|---|---|
| `--ink #14211B` / `--paper #F3EEE4` | 14,38:1 | ≥ 4,5:1 | Đạt AAA |
| `--ink-2 #35433B` / `--paper` | 9,00:1 | ≥ 4,5:1 | Đạt AAA |
| `--muted #4E5A52` / `--paper` | 6,24:1 | ≥ 4,5:1 | Đạt AA |
| `--muted` / `--paper-3 #FBF8F1` | 6,81:1 | ≥ 4,5:1 | Đạt AA |
| `--clay #B44624` / `--paper` | 4,73:1 | ≥ 4,5:1 | Đạt AA (dùng cho nhãn/chữ nhấn) |
| `--paper-3` / `--clay-deep #9C3A1C` (nền CTA) | 6,52:1 | ≥ 4,5:1 | Đạt AA |
| `--paper-3` / `--pine #173D33` (nút chính) | 11,30:1 | ≥ 4,5:1 | Đạt AAA |
| `--gold-soft #D8B36B` / `--pine-deep #0E2A23` | 7,70:1 | ≥ 4,5:1 | Đạt AAA |
| `--gold-soft` / `--pine #173D33` | 6,04:1 | ≥ 4,5:1 | Đạt AA |
| `--error #A1261B` / `--paper-3` | 7,05:1 | ≥ 4,5:1 | Đạt AAA |
| `--success #1F6B4A` / `--paper-3` | 6,07:1 | ≥ 4,5:1 | Đạt AA |
| `--paper-3` / `--ink #14211B` | 15,67:1 | ≥ 4,5:1 | Đạt AAA |

- axe-core **38 lượt quét: 0 vi phạm** (1.632 pass, 0 lỗi chạy, 127,7 giây, `executedAt 2026-12-20T10:44:54.932Z`). 346 node bị axe để “cần xem tay” (incomplete, không phải vi phạm): 345 node `color-contrast` — chủ yếu ký tự mũi tên `→`/`↓`/`↑` trong `<span aria-hidden="true">`, một số node trên nền ảnh/trạng thái hover, và **canvas preview của Xưởng thiết kế** (axe không phân tích pixel canvas) — cộng 1 node `video-caption` (video không âm thanh, đã có mô tả văn bản).
- Màu không phải tín hiệu duy nhất: lỗi có chữ + dấu `!`; trạng thái lọc dùng `aria-pressed`; thanh tiến độ có `aria-valuetext`; nút lên/xuống slide dùng glyph CSS `↑`/`↓` kèm `aria-label` đầy đủ (đã sửa lỗi `label-content-name-mismatch` ×10).
- Bảng màu canvas của Xưởng thiết kế (4 theme paper/pine/clay/ink) chọn cặp chữ/nền đạt tương phản và được kiểm bằng mắt qua ảnh chụp editor + ảnh PNG xuất thật.

## 3. Typography

- 2 họ font: **Playfair Display** (display/serif tương phản cao, có italic) + **Be Vietnam Pro** (nội dung/UI), nhãn monospace hệ thống (`Cascadia Mono`, `Consolas`). Đúng giới hạn “tối đa 2 họ font tải về”.
- Cỡ chữ fluid bằng `clamp()`, measure thân bài giới hạn ~45–75 ký tự; heading dùng `text-wrap: balance`; không viết hoa toàn bộ câu dài.
- Hỗ trợ tiếng Việt đủ dấu: kiểm tra thị giác trên ảnh chụp 1440/390 và kiểm thử nội dung; font self-host OFL.
- **Đã tối ưu:** chuyển toàn bộ sang **21 tệp WOFF2** (subset latin / latin-ext / vietnamese, tổng 376.456 byte) + 2 giấy phép OFL, thay cho 7 tệp TTF ~1,2 MB trước đây; `font-display: swap`; preload 4 tệp chính. Render tiếng Việt vẫn đúng qua ảnh chụp và bộ test.

## 4. Bố cục & trải nghiệm từng trang

| Trang | Nhận xét |
|---|---|
| **Trang chủ** | Hero bất đối xứng với tiêu đề lớn + cụm ấn phẩm mẫu; dải định dạng marquee; 7 tab năng lực thay vì 7 card rời; case study nền tối tạo nhịp; FAQ minh bạch và CTA band đất nung. Ảnh chụp 1440 và 390 cho thấy nhịp khoảng trắng thoáng, không rối. |
| **Hồ sơ mẫu** | Lưới thẻ mẫu + bộ lọc dạng pill; dialog chi tiết 2 cột (media trái, thông số/credit/CTA phải); trên mobile xếp dọc. Dialog poster và video hiển thị đầy đủ credit, thông số, không cắt chữ; nút đóng rõ. |
| **Quy trình & kiểm chứng** | Bố cục timeline 6 chặng + ma trận đầu ra dạng bảng cuộn ngang có kiểm soát; số liệu QA thật (31 + 17 kiểm tra) và khối giới hạn kỹ thuật được đặt ngang hàng với thành tựu — đúng tinh thần minh bạch. |
| **Lập brief** | Bố cục 2 cột form + preview dính (desktop), xếp dọc mobile; form dùng fieldset/legend, số thứ tự 01–04; preview nền xanh đậm tương phản, trạng thái trống có hướng dẫn; trạng thái lỗi có summary đầu form và lỗi cạnh trường; trạng thái ví dụ mẫu hiển thị đầy đủ 5 mục + tags đầu ra + nút copy/download mở khóa. |
| **Xưởng thiết kế** | Bàn làm việc: tiêu đề + mô tả ngắn, nút tạo mới 3 loại, bộ lọc `aria-pressed`, lưới thẻ dự án có thumbnail canvas thật, nhãn “Dự án mẫu · Hư cấu” + ghi chú hư cấu/CC0, thao tác mở/đổi tên/nhân bản/xóa (đổi tên nội tuyến, xác nhận xóa 2 bước). Editor 2 cột: canvas preview bên trái, thanh thuộc tính (tên dự án, 4 theme, trường chữ/textarea/danh sách, quản lý slide) bên phải; thanh xuất PNG/PDF/PPTX + trạng thái. Mobile ≤ 720px xếp dọc, điều khiển vẫn dùng được. |
| **404** | Thông điệp ngắn, 3 lối thoát rõ (Về trang chủ / Xem 12 mẫu thật / Lập brief), giữ nhận diện giấy-mực, không có link chết. |

## 5. Responsive & khả năng tương tác

- Đã kiểm tra tự động tại **320, 375, 768, 1024, 1440 px**: 5 trang nội dung không tràn ngang (B1–B6); 404 ổn định tại 320/1440; Xưởng thiết kế (bàn làm việc + poster/infographic/slides + trạng thái đổi tên/xác nhận xóa) 0 tràn ngang 320–1440 và 0 vùng chạm < 44 px tại 375 px (J12).
- Vùng chạm: 62 phần tử tương tác chính tại 375px đều ≥ 44×44px (B7); E2E #9 kiểm tra thêm @320.
- Menu mobile: toàn màn hình, khóa cuộn nền, bẫy focus, Esc đóng và trả focus; ảnh `state-menu-mobile-390.png` cho thấy panel menu gọn, dễ đọc. Khi JavaScript tắt trên mobile ≤ 1080px, fallback CSS `html:not(.js)` giữ menu dạng danh sách tĩnh (H3).
- Bàn phím: skip-link, tab năng lực (mũi tên/Home/End), FAQ (Enter), dialog (bẫy focus + Esc + trả focus), form (focus lỗi đầu tiên + link summary), editor (đổi theme, chuyển slide, xác nhận xóa có Escape/Hủy và trả focus).
- Reduced-motion & không-JS: nội dung vẫn đầy đủ, không phụ thuộc animation; Xưởng thiết kế không-JS hiện thông báo “cần JavaScript” + link thay thế, không tràn ngang (J13); đã chụp `state-index-reduced-motion-1440.png`.

## 6. Điểm cần cải thiện (trung thực)

1. **Hiệu năng mobile `studio.html`:** Lighthouse mobile đạt **78** trong lần đo cuối (TBT 937 ms) — chi phí layout lần đầu + nạp module ES/font/canvas trên CPU throttle 4×; khi máy ấm logic ứng dụng chỉ ~40,5 ms. Desktop đạt **100** (CLS 0,008) sau khi sửa `min-height: 100vh` cho `.studio-shell` để footer không bị đẩy. Đã điều tra bằng trace và ghi rõ trong `docs/optimization-report.md`; hướng xử lý tiếp là đo lại trên hosting thật có nén/CDN.
2. **Chưa có bản chụp ở 768/1024 trong bộ evidence ảnh:** các breakpoint này đã được kiểm tự động (không tràn ngang, vùng chạm) nhưng ảnh chụp bằng chứng chỉ có 1440/390 px (và Xưởng thiết kế desktop/mobile); nên bổ sung nếu cần hồ sơ thiết kế đầy đủ hơn.
3. **Video không có caption:** video không âm thanh, đã có mô tả văn bản trong dialog; nếu sau này thêm lời thoại/âm thanh phải bổ sung caption/transcript.
4. **Không có ảnh chụp trạng thái hover/focus** trong bộ evidence (focus đã được kiểm bằng test tự động, không chỉ bằng mắt).
5. **Chưa test thật Firefox/Safari/Edge** — kiểm tra thị giác mới dừng ở Chrome 159 trên Windows.
6. **Canvas preview chưa được axe phân tích tương phản pixel:** cần xem tay (ảnh chụp editor 6 trạng thái) và bảng màu canvas được chọn đạt tương phản; chưa có công cụ đo pixel tự động cho canvas.
7. **Một số liên kết ngoài trong phần ghi công ảnh CC0** mở tab mới có `rel="noopener noreferrer"` (đã kiểm E14); không có nhúng nội dung bên thứ ba.

## 7. Kết luận thiết kế

Thiết kế đạt mục tiêu “có bản sắc, không giống template”, hệ màu và typography được kiểm chứng tương phản, trải nghiệm responsive và bàn phím đầy đủ cho cả 5 trang nội dung lẫn ứng dụng Xưởng thiết kế, nội dung trung thực và nhất quán với bằng chứng kỹ thuật. Điểm trừ chính là hiệu năng mobile của Xưởng thiết kế (Perf 78, TBT 937 ms trên localhost không nén) và bộ ảnh bằng chứng chưa phủ breakpoint tablet — cả hai đã ghi rõ trong báo cáo tối ưu và HANDOFF.
