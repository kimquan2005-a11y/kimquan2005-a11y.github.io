# Rà soát thiết kế — Website AI Graphic Studio

- **Ngày:** 2026-12-19 (rà soát đầu) · **cập nhật 2026-12-21** sau khi tối ưu font còn 12 WOFF2, sửa CLS `studio.html`, thêm bộ công cụ PPTX zero-dependency và chạy lại toàn bộ kiểm thử/Lighthouse local + production (deploy `11dc106`).
- **Người thực hiện:** Autonomous Web Development Studio (`web-director` + vai trò UI/UX, QA).
- **Tài liệu nền:** `docs/design-plan.md`, `BRIEF.md` mục 4.
- **Bằng chứng thị giác:** **29 ảnh** trong `docs/evidence/screens/` — **26 ảnh local** (chụp lại bằng `node scripts/capture-evidence.mjs`: trang tĩnh 1440/390 gồm `kho-1440.png`, `kho-390.png`; trạng thái tương tác; 6 ảnh Xưởng thiết kế desktop 1440; 3 ảnh Xưởng thiết kế mobile 390) + **3 ảnh production** (`production-home-1440.png`, `production-kho-1440.png`, `production-studio-slides-1440.png`). Số liệu tương phản tính bằng công thức WCAG; hành vi kiểm bằng Playwright/axe-core.

## 1. Đánh giá tổng quan

**Định hướng:** “Toà soạn in ấn gặp bản vẽ kỹ thuật” — nền giấy ấm `#F3EEE4`, mực xanh rêu `#14211B`, nhấn đất nung `#B44624/#9C3A1C`, vàng son `#D8B36B`, đường kẻ mảnh, số thứ tự biên tập, nhãn kỹ thuật monospace, bố cục bất đối xứng. Cách thể hiện này phù hợp với một xưởng thiết kế in ấn/trình bày và tránh được ngôn ngữ landing page SaaS đại trà (không gradient tím, không glassmorphism, không glow, không hero căn giữa + 3 card giống nhau). Trang **Kho sản phẩm** và **Xưởng thiết kế** kế thừa nguyên bộ token này qua `styles.css` + `kho.css` / `studio.css` riêng (chỉ tải ở trang tương ứng) nên vẫn cùng một bản sắc.

**Điểm mạnh đã thấy trong ảnh và mã:**

- Hệ thống phân cấp rõ: tiêu đề Playfair Display tương phản cao + thân bài Be Vietnam Pro dễ đọc; nhãn monospace tạo cảm giác “phiếu sản xuất”.
- Ảnh mẫu thật (poster, banner, catalogue, slide, brand sheet, video) là trung tâm trang Hồ sơ mẫu; thẻ có tỷ lệ nhất quán, chú thích ngắn, không nhồi icon trang trí. Trang **Kho sản phẩm** dùng cùng ngữ pháp thẻ + ảnh xem trước JPEG 560 px + nhãn định dạng/kích thước + nút tải rõ ràng, phân biệt được với gallery mẫu.
- Nhãn trung thực “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0” xuất hiện ở đầu gallery, từng modal, footer, trang Quy trình, từng thẻ dự án mẫu trong Xưởng thiết kế và **từng mục trong Kho** (dữ liệu mẫu); không có liên hệ/khách hàng/testimonial giả.
- Trạng thái tương tác được thiết kế đầy đủ: lỗi biểu mẫu có viền đỏ + chữ + icon, preview rỗng có hướng dẫn, nút disabled rõ ràng, dialog có credit và thông số, menu mobile toàn màn hình; Xưởng thiết kế có banner lưu trữ hỏng/đầy/bị chặn, trạng thái xuất “đang xuất / thành công / lỗi + nút phục hồi”, xác nhận xóa dự án/slide 2 bước; **Kho** có trạng thái đang tải, đếm “Hiển thị x / 7 tệp”, bộ lọc `aria-pressed`, trạng thái lỗi rõ ràng + nút “Thử tải lại” (K5); **hộp thoại kết nối GitHub** có hướng dẫn tạo fine-grained PAT từng bước, nút hiện/ẩn token, nút ≥ 44 px ở 375 px, nút “Ngắt kết nối”, cảnh báo công khai và lỗi không lộ token.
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

- axe-core **40 lượt quét: 0 vi phạm** (critical 0, serious 0, moderate 0, minor 0; **1.722 lượt pass**, 0 lỗi chạy, 165,0 giây, `executedAt 2026-12-21T09:51:49.817Z`). **401 node** bị axe để “cần xem tay” (incomplete, không phải vi phạm): `color-contrast` **386 node** (gồm 13 node `kho.html` desktop + 8 node `kho.html` mobile) — chủ yếu ký tự mũi tên `→`/`↓`/`↑` trong `<span aria-hidden="true">`, một số node trên nền ảnh/trạng thái hover, **ảnh xem trước trong thẻ Kho** và **canvas preview của Xưởng thiết kế** (axe không phân tích pixel ảnh/canvas); `link-in-text-block` **14 node** (liên kết trong đoạn văn chỉ khác màu — đã kiểm bằng mắt); `video-caption` **1 node** (video không âm thanh, đã có mô tả văn bản).
- Màu không phải tín hiệu duy nhất: lỗi có chữ + dấu `!`; trạng thái lọc dùng `aria-pressed`; thanh tiến độ có `aria-valuetext`; nút lên/xuống slide dùng glyph CSS `↑`/`↓` kèm `aria-label` đầy đủ (đã sửa `label-content-name-mismatch` ×10); nút tải của Kho có `aria-label` bắt đầu bằng nhãn nhìn thấy (đã sửa ×7).
- Bảng màu canvas của Xưởng thiết kế (4 theme paper/pine/clay/ink) chọn cặp chữ/nền đạt tương phản và được kiểm bằng mắt qua ảnh chụp editor + ảnh PNG xuất thật.

## 3. Typography

- 2 họ font: **Playfair Display** (display/serif tương phản cao, có italic) + **Be Vietnam Pro** (nội dung/UI), nhãn monospace hệ thống (`Cascadia Mono`, `Consolas`). Đúng giới hạn “tối đa 2 họ font tải về”.
- Cỡ chữ fluid bằng `clamp()`, measure thân bài giới hạn ~45–75 ký tự; heading dùng `text-wrap: balance`; không viết hoa toàn bộ câu dài.
- Hỗ trợ tiếng Việt đủ dấu: kiểm tra thị giác trên ảnh chụp 1440/390 (gồm `kho-1440.png`, `kho-390.png`) và kiểm thử nội dung; font self-host OFL.
- **Đã tối ưu:** còn **12 tệp WOFF2** (subset latin / latin-ext / vietnamese, tổng **233.980 byte**; trước đó 21 tệp / 376.456 byte; −9 tệp, −142.476 byte) + 2 giấy phép OFL — chỉ giữ Be Vietnam Pro 400/600 normal + Playfair Display variable normal/italic, bỏ 500/700/italic không dùng; `font-display: swap`; preload 4 tệp chính (Be Vietnam Pro 400 vietnamese/latin + Playfair Display variable vietnamese/latin; không preload Playfair italic). Render tiếng Việt vẫn đúng qua ảnh chụp và bộ test.

## 4. Bố cục & trải nghiệm từng trang

| Trang | Nhận xét |
|---|---|
| **Trang chủ** | Hero bất đối xứng với tiêu đề lớn + cụm ấn phẩm mẫu; dải định dạng marquee; 7 tab năng lực thay vì 7 card rời; case study nền tối tạo nhịp; FAQ minh bạch và CTA band đất nung. Ảnh chụp 1440 và 390 cho thấy nhịp khoảng trắng thoáng, không rối. |
| **Hồ sơ mẫu** | Lưới thẻ mẫu + bộ lọc dạng pill; dialog chi tiết 2 cột (media trái, thông số/credit/CTA phải); trên mobile xếp dọc. Dialog poster và video hiển thị đầy đủ credit, thông số, không cắt chữ; nút đóng rõ. |
| **Quy trình & kiểm chứng** | Bố cục timeline 6 chặng + ma trận đầu ra dạng bảng cuộn ngang có kiểm soát; số liệu QA thật (31 + 17 kiểm tra) và khối giới hạn kỹ thuật được đặt ngang hàng với thành tựu — đúng tinh thần minh bạch. |
| **Lập brief** | Bố cục 2 cột form + preview dính (desktop), xếp dọc mobile; form dùng fieldset/legend, số thứ tự 01–04; preview nền xanh đậm tương phản, trạng thái trống có hướng dẫn; trạng thái lỗi có summary đầu form và lỗi cạnh trường; trạng thái ví dụ mẫu hiển thị đầy đủ 5 mục + tags đầu ra + nút copy/download mở khóa. |
| **Kho sản phẩm** | Tiêu đề + mô tả ngắn nêu rõ **mọi tệp trong kho là công khai** và đều thuộc dự án mẫu/hư cấu/CC0; bộ lọc Tất cả/Poster/Infographic/Bài trình bày có bộ đếm từng loại (`all=7, poster=2, infographic=2, slides=3`); lưới 7 thẻ (ảnh xem trước JPEG 560 px lazy, tiêu đề `h3`, nhãn định dạng + kích thước, nút tải `Tải PNG · 198 KB` kèm `download`); trạng thái lỗi + “Thử tải lại”; trên mobile 390 thẻ xếp 1 cột, nút tải đủ 44 px. Ghi chú trong `kho.html` cũng nêu rõ đây là dữ liệu tĩnh công khai. |
| **Xưởng thiết kế** | Bàn làm việc: tiêu đề + mô tả ngắn, nút tạo mới 3 loại, bộ lọc `aria-pressed`, lưới thẻ dự án có thumbnail canvas thật, nhãn “Dự án mẫu · Hư cấu” + ghi chú hư cấu/CC0, thao tác mở/đổi tên/nhân bản/xóa (đổi tên nội tuyến, xác nhận xóa 2 bước). Editor 2 cột: canvas preview bên trái, thanh thuộc tính (tên dự án, 4 theme, trường chữ/textarea/danh sách, quản lý slide) bên phải; thanh xuất PNG/PDF/PPTX + trạng thái. **Panel “Kho sản phẩm”** (tùy chọn, đặt dưới thanh xuất): trạng thái “Chưa kết nối GitHub — xuất tệp về máy vẫn dùng bình thường.”, nút “Kết nối kho…” (đổi thành “Quản lý kết nối…” khi đã có token), nút “Đưa lên kho (công khai)” (disabled tới khi xuất tệp; khi bận đổi thành “Đang đưa lên kho…”), dòng gợi ý nêu rõ “Không tự động tải lên; mọi tệp trong kho là công khai.”; **hộp thoại kết nối GitHub** (`<dialog>`) hướng dẫn 4 bước tạo fine-grained PAT (link `github.com/settings/tokens?type=beta` mở tab mới `rel="noopener noreferrer"`), ô token `type=password` + nút “Hiện” (`aria-pressed`), ghi rõ token chỉ lưu `localStorage` khóa `ags.kho.token.v1` sau khi GitHub xác nhận quyền ghi, nút “Kiểm tra & lưu token” / “Ngắt kết nối” / “Đóng”, ghi chú phương án không cần token. Mobile ≤ 720px xếp dọc, điều khiển vẫn dùng được. |
| **404** | Thông điệp ngắn, 3 lối thoát rõ (Về trang chủ / Xem 12 mẫu thật / Lập brief), giữ nhận diện giấy-mực, không có link chết. |

## 5. Responsive & khả năng tương tác

- Đã kiểm tra tự động tại **320, 375, 768, 1024, 1440 px**: **6 trang nội dung** (gồm `kho.html`) không tràn ngang (B1–B6); 404 ổn định tại 320/1440; Xưởng thiết kế (bàn làm việc + poster/infographic/slides + trạng thái đổi tên/xác nhận xóa) 0 tràn ngang 320–1440 và 0 vùng chạm < 44 px tại 375 px (J12); E2E #14 kiểm 6 trang @320.
- Vùng chạm: **94 phần tử tương tác chính** tại 375px đều ≥ 44×44px (B7); nút tải của Kho ≥ 44 px (K3); nút trong hộp thoại kết nối GitHub ≥ 44 px ở 375 px (K12); E2E kiểm thêm @320.
- Menu mobile: toàn màn hình, khóa cuộn nền, bẫy focus, Esc đóng và trả focus; ảnh `state-menu-mobile-390.png` cho thấy panel menu gọn, dễ đọc. Khi JavaScript tắt trên mobile ≤ 1080px, fallback CSS `html:not(.js)` giữ menu dạng danh sách tĩnh (H3). Ngưỡng gập menu là 1279 px (`matchMedia('(min-width: 1280px)')`) để đủ chỗ cho 6 liên kết điều hướng + CTA.
- Bàn phím: skip-link, tab năng lực (mũi tên/Home/End), FAQ (Enter), dialog (bẫy focus + Esc + trả focus), form (focus lỗi đầu tiên + link summary), editor (đổi theme, chuyển slide, xác nhận xóa có Escape/Hủy và trả focus); bộ lọc Kho là button `aria-pressed`; hộp thoại GitHub nằm trong `<dialog>` (Esc đóng, có nút Đóng, focus trả về nút mở).
- Reduced-motion & không-JS: nội dung vẫn đầy đủ, không phụ thuộc animation; Xưởng thiết kế không-JS hiện thông báo “cần JavaScript” + link thay thế, không tràn ngang (J13); đã chụp `state-index-reduced-motion-1440.png`.

## 6. Điểm cần cải thiện (trung thực)

1. **Hiệu năng mobile còn 3 trang cá nhân dưới 90 và dao động:** Lighthouse local 12/12 lượt (`2026-12-21T10:04:26.149Z`) — desktop TB **100** (`studio` 99, CLS 0,062), mobile TB **97** còn `brief.html` **88** (TBT 464 ms); production 12/12 lượt (`2026-12-21T10:10:02.769Z`) — desktop TB **100** (`studio` 99), mobile TB **91** còn `index` **86** (TBT 549 ms) và `quy-trinh` **87** (TBT 520 ms); `mau` 92, `brief` 91, `kho` 97, `studio` 90; A11y/BP/SEO 100 cả 24 lượt. Chạy lại 3 lượt mobile production cho `studio.html`: **90/90/90**, CLS 0/0/0. Các số 73–78 và 85 của `studio.html` mobile là lần đo cũ trước đợt tối ưu font + sửa CLS. Nguyên nhân còn lại là TBT trên CPU throttle 4× (layout lần đầu + nạp module/font/canvas) cộng dao động giữa các lần đo. Đã ghi rõ trong `docs/optimization-report.md`, không tuyên bố đã sửa xong.
2. **Hộp thoại kết nối GitHub & trạng thái Kho trong bộ ảnh:** đã có ảnh `kho-1440.png`, `kho-390.png`, `production-kho-1440.png`; hộp thoại kết nối và trạng thái lỗi Kho mới được kiểm bằng test tự động (K5, K12) và axe (trạng thái tĩnh), **chưa có ảnh chụp riêng** trong `docs/evidence/screens/` — nên bổ sung nếu cần hồ sơ thiết kế đầy đủ hơn.
3. **Chưa có bản chụp ở 768/1024 trong bộ evidence ảnh:** các breakpoint này đã được kiểm tự động (không tràn ngang, vùng chạm) nhưng ảnh chụp bằng chứng chỉ có 1440/390 px (và Xưởng thiết kế desktop/mobile, production 1440).
4. **Video không có caption:** video không âm thanh, đã có mô tả văn bản trong dialog; nếu sau này thêm lời thoại/âm thanh phải bổ sung caption/transcript.
5. **Không có ảnh chụp trạng thái hover/focus** trong bộ evidence (focus đã được kiểm bằng test tự động, không chỉ bằng mắt).
6. **Chưa test thật Firefox/Safari/Edge** — kiểm tra thị giác mới dừng ở Chrome 159 trên Windows.
7. **Canvas preview & ảnh xem trước Kho chưa được axe phân tích tương phản pixel:** cần xem tay (ảnh chụp editor + ảnh chụp Kho) và bảng màu canvas được chọn đạt tương phản; chưa có công cụ đo pixel tự động. Ảnh xem trước trong Kho là JPEG 560 px sinh từ tệp PNG thật nên giữ đúng màu của tác phẩm.
8. **Rủi ro trải nghiệm của upload công khai:** người dùng có thể vô tình đưa tệp nội bộ lên kho công khai — giảm thiểu bằng nhãn “công khai” lặp lại ở panel, nút, hộp thoại, ghi chú dưới nút và tài liệu; token nằm trong `localStorage` nên dùng máy chung cần bấm “Ngắt kết nối” (UI có nút này). Chưa có xác nhận 2 bước trước khi đưa lên; nếu muốn chặt hơn có thể thêm bước xác nhận.
9. **Một số liên kết ngoài trong phần ghi công ảnh CC0** mở tab mới có `rel="noopener noreferrer"` (đã kiểm E14); không có nhúng nội dung bên thứ ba.

## 7. Kết luận thiết kế

Thiết kế đạt mục tiêu “có bản sắc, không giống template”, hệ màu và typography được kiểm chứng tương phản, trải nghiệm responsive và bàn phím đầy đủ cho cả **6 trang nội dung**, trang Kho sản phẩm, ứng dụng Xưởng thiết kế và hộp thoại kết nối GitHub; nội dung trung thực và nhất quán với bằng chứng kỹ thuật (40 lượt axe 0 vi phạm, 1.722 pass; 104/104 test chức năng; 14/14 E2E; 14/14 test công cụ PPTX). Điểm trừ chính là hiệu năng mobile còn 3 trang cá nhân dưới 90 dù trung bình đã đạt (local TB 97, production TB 91), bộ ảnh bằng chứng chưa phủ breakpoint tablet và chưa có ảnh riêng cho hộp thoại GitHub — tất cả đã ghi rõ trong báo cáo tối ưu và HANDOFF.
