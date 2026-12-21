# Design Plan — AI Graphic Studio Website

## 1. Định hướng & lý do

- **Ngành:** xưởng thiết kế đồ hoạ & trình bày, sản phẩm là ấn phẩm in (poster, banner, infographic, catalogue, bộ nhận diện) và bài trình bày/motion deck kỹ thuật số.
- **Đối tượng:** chủ doanh nghiệp nhỏ/vừa, đội marketing/sự kiện — bận rộn, cần đầu ra rõ ràng, coi trọng bằng chứng thực tế.
- **Concept:** **“Toà soạn in ấn gặp bản vẽ kỹ thuật”** — bề mặt giấy ấm, mực xanh rêu, nhấn đất nung & vàng son; đường kẻ mảnh, dấu căn lề/crop mark, số thứ tự biên tập, bảng thông số như phiếu sản xuất; hình ảnh mẫu thật đóng vai trò chứng cứ thị giác.
- **Khác biệt:** không gradient tím, không glassmorphism/glow, không hero căn giữa + 3 card giống nhau, không icon trang trí vô nghĩa. Bố cục bất đối xứng 12 cột, chữ display tương phản cao, nhãn kỹ thuật monospace, dữ liệu QA thật đưa lên trang.
- **Cảm xúc:** tin cậy, điềm tĩnh, thủ công nhưng chính xác; sang trọng tiết chế kiểu biên tập.

## 2. Design tokens

### Màu (đã kiểm tra tương phản bằng script)

| Token | Giá trị | Vai trò | Tương phản |
|---|---|---|---|
| `--paper` | `#F3EEE4` | Nền chính | — |
| `--paper-2` | `#EAE2D3` | Nền phụ, hover nhẹ | — |
| `--paper-3` | `#FBF8F1` | Thẻ nổi, preview | — |
| `--ink` | `#14211B` | Chữ chính | 14.38:1 trên paper |
| `--ink-2` | `#35433B` | Chữ phụ đậm | 9.00:1 |
| `--muted` | `#4E5A52` | Chú thích | 6.24:1 |
| `--pine` | `#173D33` | Section tối, nút chính | paper trên pine 10.37:1 |
| `--pine-deep` | `#0E2A23` | Footer, overlay | — |
| `--clay` | `#B44624` | Nhấn chữ/label/CTA phụ | 4.73:1 trên paper; paper trên clay 4.73:1 |
| `--clay-deep` | `#9C3A1C` | Hover CTA, nền CTA (kiểm tra lại) | — |
| `--ochre` | `#BF8C3F` | Đường kẻ trang trí (không dùng cho chữ nhỏ trên giấy) | — |
| `--gold-soft` | `#D8B36B` | Chữ nhấn trên nền tối | 8.38:1 trên ink; 6.04:1 trên pine |
| `--line` | `#CDC3B1` | Viền 1px trên giấy | — |
| `--line-dark` | `rgba(243,238,228,.22)` | Viền trên nền tối | — |
| `--focus` | `#14211B` | Outline focus trên nền sáng | — |
| `--focus-dark` | `#F3EEE4` | Outline focus trên nền tối | — |

Màu ngữ nghĩa trạng thái: thành công `#1F6B4A` (trên `#FBF8F1`), cảnh báo `#8A5A12`, lỗi `#A1261B` — dùng kèm chữ/icon, không chỉ dựa vào màu.

### Typography

| Vai trò | Font | Cỡ / line-height |
|---|---|---|
| Display / H1 | Playfair Display Variable (500–700), italic nhấn | `clamp(2.75rem, 7vw, 6.25rem)` / 0.98–1.04, letter-spacing −0.02em |
| H2 | Playfair Display | `clamp(2rem, 4.2vw, 3.5rem)` / 1.08 |
| H3 | Be Vietnam Pro SemiBold | `clamp(1.15rem, 1.6vw, 1.35rem)` / 1.3 |
| Body | Be Vietnam Pro Regular | 1rem–1.125rem / 1.65–1.75; measure 58–68ch |
| Lead | Be Vietnam Pro Regular | `clamp(1.05rem, 1.5vw, 1.25rem)` / 1.6 |
| Label kỹ thuật | `ui-monospace, "Cascadia Mono", Consolas, monospace` | 0.6875–0.75rem, uppercase, letter-spacing 0.12em |
| Nút | Be Vietnam Pro SemiBold | 0.9375rem / 1.2 |

- Font self-host: Be Vietnam Pro **400/600 normal**, Playfair Display variable normal + italic (OFL 1.1). `font-display: swap`. Bản web dùng **12 tệp WOFF2** (subset latin / latin-ext / vietnamese, tổng **233.980 byte**) + 2 giấy phép OFL trong `src/assets/fonts/`; đã bỏ 9 tệp không dùng (500/700/italic của Be Vietnam Pro; trước tối ưu 21 tệp / 376.456 byte; −142.476 byte).
- Preload: 4 tệp chính (Be Vietnam Pro 400 vietnamese + latin, Playfair Display variable vietnamese + latin) — các subset khác tải theo `unicode-range` khi cần.
- Không dùng ALL CAPS cho câu dài; label ngắn ≤ 60 ký tự.

### Spacing, lưới, bán kính, viền

- Thang spacing 4/8: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160px (dùng `clamp` cho section padding: `clamp(4.5rem, 9vw, 9.5rem)`).
- Container tối đa 1320px, padding ngang `clamp(1.25rem, 4vw, 3.5rem)`.
- Grid 12 cột, gap `clamp(1rem, 2.2vw, 2rem)`.
- Bán kính: gần như vuông (0–2px) cho ảnh/thẻ; nút dùng 2px; pill bộ lọc dùng 999px (chỉ để phân biệt control).
- Viền 1px `--line`; bóng đổ chỉ dùng cho lớp giấy chồng nhau trong hero (bóng cứng nhẹ, không glow).
- Breakpoint: 480px, 720px, 960px, 1180px (nội dung-driven).

### Motion

- Reveal khi cuộn: opacity 0→1, translateY 14px→0, 520ms `cubic-bezier(.22,.61,.36,1)`; stagger 60ms; chỉ áp dụng khi có `.js` và không `prefers-reduced-motion`.
- Hover/active: 160–220ms; underline transform scaleX; nút dịch nhẹ 1px.
- Marquee dải định dạng: 34s linear, dừng khi hover/focus-within; có nút pause/play thực sự; `prefers-reduced-motion` → dừng, không ẩn nội dung.
- Tab/modal/filter: chuyển trạng thái tức thời hoặc fade 150ms; không animation gây giật.
- `prefers-reduced-motion: reduce`: tắt marquee, reveal, smooth scroll; mọi nội dung hiển thị đầy đủ.

## 3. Thành phần & trạng thái

| Thành phần | Trạng thái |
|---|---|
| Header | Mặc định; sticky với viền dưới; `aria-current`; mobile menu đóng/mở (body khóa cuộn, Esc, focus trap, trả focus) |
| Nút chính `.btn` | default, hover (nền sáng hơn + mũi tên dịch 3px), focus-visible (outline 3px), active (dịch 1px), disabled (giảm tương phản nhưng vẫn đọc được) |
| Tab năng lực | 7 tab; selected (nền pine, chữ paper), hover, focus-visible, panel ẩn/hiện; keyboard arrows/Home/End |
| Work card | ảnh + nhãn + tiêu đề; hover (ảnh zoom nhẹ 1.02, mũi tên); focus-visible; `hidden` khi lọc |
| Modal | mở (dialog modal, fade backdrop), nội dung ảnh/video + specs + credit; đóng X/Esc/backdrop; loading video (`preload="metadata"`, poster) |
| Form brief | mặc định, hover, focus-visible, invalid (`aria-invalid`, viền đỏ + thông báo chữ), disabled (nút copy/tải khi chưa đủ), thành công (thông báo `aria-live`), đã lưu nháp |
| Filter | tất cả/chọn (nền ink chữ paper, `aria-pressed`), hover, focus-visible, kết quả 0 (thông báo rỗng) |
| FAQ | `<details>` đóng/mở, focus, marker xoay |
| Toast/status | vùng `role="status"` / `aria-live="polite"`, ẩn khi rỗng; lỗi dùng `role="alert"` |

## 4. Bố cục từng trang

### `index.html`
1. **Hero** bất đối xứng 7/5: tiêu đề Playfair “Thiết kế đẹp. Xuất ra *tệp thật.*”, lead, 2 CTA, dòng bằng chứng; bên phải là cụm 3 bản in thật (poster, banner, slide) chồng lớp trên nền pine, chú thích kỹ thuật + dấu crop.
2. **Dải định dạng** (marquee) trên nền ink: các định dạng thật, nút pause.
3. **7 đầu ra** (tab): danh sách tab dọc bên trái + panel ảnh/spec bên phải; ghi chú dự án mẫu.
4. **Mẫu nổi bật**: lưới biên tập 4 ảnh (poster cao, banner rộng, infographic, motion) + link “Xem toàn bộ 12 mẫu”.
5. **Case study Trà Mây** trên nền pine: trích dẫn lớn, 3 cột số liệu thật (31 kiểm tra campaign / 17 kiểm tra motion / 0 lỗi), nhãn “Dự án mẫu”.
6. **Quy trình 5 bước**: dãy số 01–05 với đường kẻ; mobile xếp dọc.
7. **Minh bạch** (FAQ `<details>`): 6 câu hỏi thật về PowerPoint desktop, PPTX biên tập, Canva, dữ liệu mẫu, CMYK, dữ liệu brief.
8. **CTA band** nền clay: “Có ý tưởng? Đừng bắt đầu bằng tệp trống.” → `brief.html`.

### `mau.html`
- Hero ngắn + nhãn disclaimer; thanh số liệu; bộ lọc + lưới 12 mẫu (poster, banner, infographic, catalogue trang 1 & 3, slide bìa, slide biểu đồ, motion video, motion quote, brand sheet, logo trên nền pine, logo chính) + mục ghi công CC0 + CTA.

### `quy-trinh.html`
- Hero; 6 chặng quy trình (danh sách đánh số + mô tả + đầu ra); ma trận đầu ra (bảng responsive); khối bằng chứng QA thật; giới hạn đã biết; công nghệ & giấy phép; CTA.

### `brief.html`
- Hero ngắn + ghi chú quyền riêng tư; bố cục 2 cột: form chia 3 nhóm + panel xem trước “tờ brief” (sticky trên desktop); các nút hành động + trạng thái.

### `studio.html` — Xưởng thiết kế (ứng dụng client-side)
- Cùng ngôn ngữ thị giác “toà soạn in ấn”: nền giấy, header/footer dùng chung, nhãn kỹ thuật monospace, đường kẻ 1px; CSS riêng `assets/css/studio.css` (token kế thừa từ `styles.css`).
- **Bàn làm việc:** tiêu đề + mô tả ngắn, nút tạo mới 3 loại (Poster / Infographic / Bài trình bày), bộ lọc theo loại (`aria-pressed`), lưới thẻ dự án (thumbnail canvas thật, tên, loại, kích thước, nhãn “Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0” với dự án mẫu), thao tác mở / đổi tên / nhân bản / xóa (xác nhận 2 bước), trạng thái rỗng khi lọc không có kết quả, thông báo trạng thái `role="status"`.
- **Trình biên tập:** cột trái là canvas xem trước (tỷ lệ gốc, nền theo theme), cột phải là thanh thuộc tính (tên dự án, theme 4 lựa chọn, trường chữ/textarea/danh sách theo `schema.js`, quản lý slide với thêm/đổi thứ tự/xóa), thanh hành động xuất tệp (PNG / PDF / PPTX khi là bài trình bày) + `#export-status` (đang xuất / thành công / lỗi), chỉ báo lưu `#save-state` (đã lưu / lỗi).
- **Trạng thái:** loading font + dựng thumbnail (cờ `data-studio-ready="1"`), rỗng, lỗi lưu `localStorage`, xuất thất bại, xác nhận xóa; mobile ≤ 720px xếp dọc, vùng chạm ≥ 44px, không tràn ngang 320–1440px.
- **Giới hạn thiết kế:** canvas preview không được axe phân tích tương phản pixel; bảng màu 4 theme chọn cặp chữ/nền đạt tương phản và được kiểm bằng mắt qua ảnh chụp.

### `404.html`
- Thông điệp ngắn, minh hoạ số 404 kiểu in ấn, CTA về trang chủ + xem mẫu.

## 5. Accessibility & responsive

- Skip link; landmark `header/nav/main/footer`; mỗi trang 1 `<h1>`, heading tuần tự; `lang="vi"`.
- Focus-visible rõ ràng (3px outline, offset 3px); không xóa outline.
- Vùng chạm tối thiểu 44×44px (nav, nút, filter, tab, icon button, đóng modal).
- Ảnh có `alt` mô tả thật; ảnh trang trí `alt=""` + `aria-hidden`; video có tiêu đề/aria-label + controls; nút icon có `aria-label`.
- Modal dùng `<dialog>` native + tiêu đề `aria-labelledby`; đóng trả focus.
- Responsive: kiểm tra 320/375/768/1024/1440; không tràn ngang; bảng ma trận chuyển dạng thẻ ở ≤ 720px; tab chuyển thành hàng cuộn ngang hoặc accordion? → hàng chip cuộn ngang có `overflow-x:auto` và gradient mép? Không dùng gradient trang trí; dùng border + overscroll. Cụ thể ≤ 960px: tablist thành lưới 2 cột (hoặc scroll ngang), panel nằm dưới.
- Form: label luôn hiển thị; lỗi cụ thể; không dùng placeholder thay label; checkbox/radio bọc trong label lớn; `fieldset/legend` cho nhóm.

## 6. Nội dung & giọng điệu

- Câu ngắn, cụ thể, có số liệu/bằng chứng; tránh từ sáo rỗng (“đột phá”, “hàng đầu”, “uy tín số 1”).
- Luôn nói rõ đâu là **dự án mẫu**, **dữ liệu hư cấu**, **ảnh CC0**, **chưa kiểm chứng** (PowerPoint desktop, CMYK offset).
- Không có testimonial, logo khách hàng, giải thưởng, thông tin liên hệ giả.
