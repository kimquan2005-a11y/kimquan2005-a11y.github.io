# Công cụ PPTX — hậu xử lý animation OOXML & kiểm tra cấu trúc

Tài liệu này mô tả bộ công cụ Node.js thuần (không thêm dependency, không cần PowerPoint/LibreOffice/Canva token) dùng cho hai hạn chế đã ghi nhận của quy trình xuất PPTX:

1. **Canva MCP làm mất animation OOXML khi export `.pptx`** → script hậu xử lý `scripts/pptx-animation-postprocess.mjs` (trích animation plan từ deck nguồn hoặc plan JSON, rồi chèn lại `p:transition` + `p:timing` vào `.pptx` đích mà không đụng nội dung/bố cục).
2. **Chưa có cách kiểm tra tự động tệp `.pptx` trước khi phát hành** → `scripts/validate-pptx.mjs` (ZIP/CRC → OPC parts → content types → relationships → XML well-formed → PresentationML shape id → transition/timing/bldLst).

> **Phân định trách nhiệm rõ ràng:** Canva MCP (hoặc PptxGenJS trong Xưởng thiết kế) lo **nội dung, bố cục, hình ảnh, xuất `.pptx`**; bộ script này chỉ lo **lớp animation OOXML** (và kiểm tra cấu trúc). Script không gọi Canva API, không sửa nội dung/bố cục, không cần token. Mọi tệp vẫn nằm trên máy người dùng.

## 1. Bằng chứng Canva MCP làm mất animation

Các tệp Canva export thật đã có sẵn trong dự án tham chiếu `D:\khởi nghiệp\AI-GRAPHIC-STUDIO` (đọc thử, không sửa) được kiểm lại bằng `node scripts/pptx-animation-postprocess.mjs inspect <file> --json`:

| Tệp (nguồn) | Slide | Slide có timing | Slide có transition | Effect | Build | Ghi chú |
|---|---:|---:|---:|---:|---:|---|
| `exports/tra-may-motion/tra-may-motion-2026.pptx` (deck nguồn, có animation) | 10 | 10 | 10 | 70 | 68 | fade×25, fly-in×32, wipe×11, grow×2; timeline 16.406 ms |
| `tests/canva-evidence/canva-export-template-copy-DAHeFeThEcQ.pptx` (Canva export thật) | 2 | 0 | 0 | 0 | 0 | Còn nguyên nội dung/bố cục nhưng **không có `p:timing`/`p:transition`** |
| `tests/canva-evidence/canva-reexport-imported.pptx` (Canva export thật) | 1 | 0 | 0 | 0 | 0 | Như trên |
| `research/ooxml-animation/effect-matrix/effect-matrix.pptx` (PowerPoint research) | 18 | 2 | 17 | 27 | 25 | Đủ 9 loại hiệu ứng + 7 loại transition (dùng làm ca kiểm thử round-trip) |

Kết luận: việc Canva MCP không giữ animation OOXML là hạn chế của phía export, không phải lỗi định dạng tệp — validator vẫn báo `PASS` cho tệp Canva export (cấu trúc hợp lệ, chỉ là 0 animation). Vì vậy animation cần được **chèn lại sau export** bằng post-processor.

## 2. Tệp & kiến trúc

| Tệp | Vai trò |
|---|---|
| `scripts/lib/ooxml.mjs` | Nguyên thuỷ ZIP + XML thuần JS: đọc/ghi ZIP (CRC32, raw-copy entry không đổi, từ chối entry trùng/traversal/encrypted/multi-disk/ZIP64), parser XML nghiêm (từ chối DOCTYPE/ENTITY không khai báo), DOM helpers, escape XML |
| `scripts/lib/pptx-animations.mjs` | Danh mục `EFFECTS` (9 loại: `appear`, `fade`, `wipe`, `fly-in`, `grow`, `fill-color`, `fade-out`, `disappear`, `motion-path`) + `TRANSITIONS` (7 loại: `fade`, `cut`, `dissolve`, `zoom`, `split`, `push`, `wipe`); dựng XML `<p:transition>`/`<p:timing>`; phân tích deck (`analyzePptxBuffer`); trích plan (`extractPlanFromBuffer`); chèn lại (`patchPptxBuffer`, `applyPlanToSlideXml`) |
| `scripts/lib/pptx-validate.mjs` | `validatePptxBuffer()` + báo cáo JSON schema `ai-graphic-studio.pptx-validation/1`; danh sách `VERIFIED_AUTOMATICALLY` / `REQUIRES_MANUAL_DESKTOP_CHECK` nằm ngay trong báo cáo |
| `scripts/validate-pptx.mjs` | CLI kiểm tra một tệp `.pptx` |
| `scripts/pptx-animation-postprocess.mjs` | CLI `extract` / `patch` / `inspect` |
| `tests/pptx-tools.test.mjs` | 14 test tự động (round-trip, lỗi cố ý, CLI, mẫu thật nếu có) — chạy `npm.cmd run test:pptx` |

Không thêm gói npm nào; chỉ dùng `node:fs`, `node:path`, `node:zlib`. Không có token/secret trong mã nguồn hay bằng chứng.

## 3. Cách dùng

```powershell
cd "D:\khởi nghiệp\web-studio\projects\ai-graphic-studio"

# Kiểm tra cấu trúc + animation
node scripts/validate-pptx.mjs <file.pptx>
node scripts/validate-pptx.mjs <file.pptx> --require-animation
node scripts/validate-pptx.mjs <file.pptx> --strict
node scripts/validate-pptx.mjs <file.pptx> --json --out <report.json>

# Trích animation plan từ deck nguồn có animation
node scripts/pptx-animation-postprocess.mjs extract --source <animated.pptx> --out plan.json

# Chèn lại animation vào deck đích (ví dụ bản Canva MCP export)
node scripts/pptx-animation-postprocess.mjs patch --target <canva-export.pptx> --plan plan.json --out <patched.pptx> [--report report.json]
node scripts/pptx-animation-postprocess.mjs patch --target <canva-export.pptx> --source <animated.pptx> --out <patched.pptx> [--auto-fallback] [--no-replace] [--no-validate]

# Xem nhanh cấu trúc + animation
node scripts/pptx-animation-postprocess.mjs inspect <file.pptx> [--json]
```

Hoặc dùng script npm: `npm.cmd run validate:pptx -- <file.pptx> [...]`, `npm.cmd run pptx:postprocess -- <extract|patch|inspect> ...`, `npm.cmd run test:pptx`.

### 3.1. Ý nghĩa tham số / mã thoát

- `validate-pptx.mjs`: exit `0` = không lỗi cấu trúc; `1` = có lỗi (hoặc thiếu animation khi có `--require-animation`); `2` = thiếu tham số/không đọc được tệp. `--json` in JSON ra stdout; `--out` ghi báo cáo JSON (tự tạo thư mục cha).
- `patch`: từ chối `--out` trùng `--target` (exit 2) để không ghi đè bản gốc. `--no-replace`: nếu slide đích đã có timing/transition thì giữ nguyên, không ghi đè. `--auto-fallback`: khi slide không khớp được effect nào nhưng plan có effect, thêm hiệu ứng `fade` nhẹ luân phiên `auto`/`after` trên các shape nội dung (`text`/`pic`/`chart`/`table`) — chỉ dùng khi chấp nhận sai khác có chủ đích.
- `--strict`: coi cả **cảnh báo** là lỗi (hữu ích khi muốn tệp sạch tuyệt đối theo kiểm tra của bộ này).

## 4. Cơ chế patch & ghép shape

1. **Trích plan (`extractPlanFromBuffer`)**: với mỗi slide, lấy `transition` (type/speed/advance), nhóm hiệu ứng (`auto` nếu group đầu là tự động; trigger chuẩn hoá `click`/`with`/`after`, delay tương đối, duration), hướng (`direction`), `path` + `ptsTypes` cho `motion-path`, `scale_x`/`scale_y`/`auto_rev` cho `grow`, màu cho `fill-color`, `accel`/`decel`. Mỗi effect kèm **fingerprint** của shape: `name`, `spid`, `kind` (`text`/`pic`/`chart`/`table`/`shape`…), `text_norm` (chữ đã chuẩn hoá), `text_preview`, `bbox` chuẩn hoá theo kích thước slide (`slideW`/`slideH`). Plan có schema `ai-graphic-studio.canva-ooxml-plan/1`, ghi rõ trường `separation_of_concerns` (lớp nội dung/bố cục vs lớp animation OOXML).
2. **Ghép shape khi patch (`matchShape`)**, theo thứ tự ưu tiên:
   - tên shape trùng tuyệt đối → `match_stats.name`;
   - `text_norm` trùng tuyệt đối (ưu tiên cùng `kind`, chưa dùng, bbox IoU cao) → `text_exact`;
   - tương đồng token Jaccard ≥ 0,6 trên `text_norm` (cùng `kind`, chưa dùng, IoU) → `text_fuzzy`;
   - bbox IoU ≥ 0,35 → `bbox_iou`;
   - còn lại → `unmatched` (ghi vào `unmatched_effects` kèm slide, tên shape gốc, effect, `text_preview`).
   Nhờ vậy khi Canva/PowerPoint đổi `spid` (thường gặp) hoặc đổi cả tên shape nhưng giữ chữ/vị trí, animation vẫn gắn đúng đối tượng; không ghép bừa khi không đủ căn cứ.
3. **Ghi vào slide XML**: gỡ `<p:transition>`/`<p:timing>` cũ (nếu `replace`, mặc định) và chèn lại đúng thứ tự schema con của `<p:sld>`: `cSld → clrMapOvr → transition → timing → extLst`. Chỉ các entry slide thay đổi được nén lại; entry khác raw-copy nguyên vẹn.
4. **Báo cáo (`report.json`)**: `ok` = sau patch phân tích animation + validator đều đạt (cấu trúc hợp lệ); `complete` = **không** có effect `unmatched` và **không** có slide trong plan vượt quá số slide đích. `ok: true, complete: false` nghĩa là tệp hợp lệ nhưng chưa phủ đủ animation — cần xem `unmatched_effects`/`skipped_plan_slides`. Report còn có `before`/`after` summary + totals, `match_stats`, `slides`, `validation`.

## 5. Validator kiểm gì và không kiểm gì

### 5.1. Xác minh tự động (`VERIFIED_AUTOMATICALLY`)

- Toàn vẹn ZIP: đọc central directory, giải nén từng entry, kích thước + CRC32 khớp, không entry trùng tên/path traversal/entry mã hoá/multi-disk/ZIP64.
- Đủ part OPC bắt buộc: `[Content_Types].xml`, `_rels/.rels`, `ppt/presentation.xml`, `ppt/_rels/presentation.xml.rels`.
- Toàn bộ part `.xml`/`.rels` là UTF-8 hợp lệ và XML well-formed (từ chối DOCTYPE/entity ngoài, thẻ lệch, nhiều root).
- Content types: `Default`/`Override` không trùng, `Override` trỏ tới part… (xem phân loại cảnh báo dưới), presentation/slide/rels có content type đúng, part `.xml` không thiếu content type.
- Relationships: `Id` không trùng, `Target` nội bộ tồn tại trong gói, không thoát khỏi gốc gói, `officeDocument` trỏ tới presentation.
- PresentationML: `p:sldSz` hợp lệ, `p:sldIdLst` số/ID hợp lệ và ánh xạ đúng thứ tự tới slide part.
- Từng slide: thứ tự con `p:sld` đúng (`cSld → clrMapOvr → transition → timing → extLst`), `cNvPr/@id` duy nhất, thứ tự con `p:timing` đúng (`tnLst → bldLst → extLst`).
- Animation: `cTn/@id` duy nhất; `presetClass`/`nodeType`/`presetID` thuộc danh mục hỗ trợ; delay/duration là số nguyên không âm; behavior bắt buộc theo từng hiệu ứng; `spTgt/@spid` trỏ tới shape có thật; `bldLst` khớp `spid`/loại shape/`grpId`.
- `--require-animation`: ít nhất một slide có timing hoặc transition (audio/video-only timing không có `mainSeq` vẫn được coi là hợp lệ).

### 5.2. Cần kiểm tay trong PowerPoint desktop / LibreOffice Impress (`REQUIRES_MANUAL_DESKTOP_CHECK`)

- Phát lại animation thực tế (click, tự động, thứ tự `with`/`after`, cảm nhận thời lượng).
- LibreOffice Impress có thể bỏ qua/diễn giải khác một số hiệu ứng.
- Hiển thị trực quan: font thay thế, vị trí/bbox, crop ảnh, chart/table, màu sắc, tràn chữ.
- Transition và âm thanh/video nhúng (nếu có) phát đúng trên máy đích.
- Hành vi nâng cao: hyperlink, trigger, animation ngoài danh mục hỗ trợ, macro/ActiveX (bộ này không xác minh).

Máy hiện tại **không cài Microsoft PowerPoint / LibreOffice / WPS**, nên các mục 5.2 là `NOT VERIFIED` (chưa xác minh) — không tuyên bố đã phát thử trên PowerPoint.

### 5.3. Phân loại cảnh báo vs lỗi

- **Cảnh báo (mặc định vẫn PASS, `--strict` mới fail):**
  - `content_types.override_missing`: `Override` trỏ tới part không tồn tại. PptxGenJS 4.0.1 (thư viện xuất PPTX của Xưởng thiết kế) sinh thừa `ppt/slideMasters/slideMaster2..5.xml` trong `[Content_Types].xml`; PowerPoint bỏ qua được nhưng bộ kiểm tra ghi nhận trung thực (ví dụ tệp mẫu trong repo có 1 cảnh báo này).
  - `slides.animation_warning`: effect hợp lệ nhưng `spid` không có trong `bldLst` — `bldLst` là tuỳ chọn theo OOXML (một số deck PowerPoint thật bỏ qua entry này).
  - `slides.orphan_parts`: slide part không được `p:sldIdLst` tham chiếu.
- **Lỗi (FAIL):** ZIP/CRC hỏng, thiếu part bắt buộc, XML vỡ/DOCTYPE, content type thiếu/sai, relationship gãy, `spid` không tồn tại, `cTn` trùng id, thứ tự schema sai, delay/duration âm, hiệu ứng/transition không hỗ trợ, `--require-animation` không đạt, `--strict` khi còn cảnh báo.

## 6. Kết quả kiểm thử thật (chạy lại 2026-12-21, giờ bằng chứng UTC)

- **`npm.cmd run test:pptx` → 14 pass, 0 fail, 0 skip** (log: `docs/evidence/pptx-tools-test.log`). Bao gồm:
  - Validator chấp nhận `src/kho/files/tra-may-bai-trinh-bay-5-slide.pptx` (PptxGenJS, 5 slide, 0 animation) với 1 cảnh báo Override; `--strict` và `--require-animation` đều fail đúng kỳ vọng.
  - Từ chối ZIP cắt cụt/CRC sai/entry trùng/path traversal; thiếu part; XML vỡ; DOCTYPE; relationship gãy.
  - Patch tạo 9 loại hiệu ứng + 1 transition lên tệp Kho: đúng thứ tự `clrMapOvr → transition → timing`, validator PASS, `spTgt`/`cTn`/thứ tự schema bị bắt khi cố tình phá.
  - `extract → strip (phá spid +7000) → patch`: giữ đủ 9 effect/trigger/hướng/scale/màu/motion-path, timeline giữ nguyên.
  - Đổi tên toàn bộ shape kiểu Canva: 0 khớp theo tên nhưng khớp đủ nhờ `text_exact` + `bbox_iou`, 0 unmatched.
  - Unmatched + `--auto-fallback` + slide vượt quá deck đích: báo `complete: false` trung thực, `unmatched_effects`/`skipped_plan_slides` rõ ràng, tệp vẫn hợp lệ.
  - Plan lỗi (null, effect lạ, speed lạ) bị từ chối; shape lạ báo unmatched (không âm thầm bỏ qua).
  - CLI: exit code 0/1/2, `--out` tạo thư mục, `--json`, từ chối ghi đè target, `extract`/`patch`/`inspect`.
  - Trên deck tham chiếu thật `tra-may-motion-2026.pptx` (nếu có thư mục `AI-GRAPHIC-STUDIO` cạnh repo): validator PASS strict, 10 slide/70 effect/68 build/10 transition, timeline 16.406 ms; strip + renumber 1000 → patch khớp 70/70 theo tên, totals không đổi; đổi tên toàn bộ shape → vẫn khớp 70/70 (35 `text_exact` + 35 `bbox_iou`).
  - Trên `effect-matrix.pptx`: round-trip giữ đủ 9 loại hiệu ứng (27 effect) và 7 loại transition.
  - Trên Canva export thật: PASS cấu trúc nhưng 0 timing/0 transition — xác nhận đúng hạn chế cần post-processor.
- **`docs/evidence/pptx-validation-kho.json`** (`generated_at 2026-12-21T09:52:02.293Z`): báo cáo validator cho tệp PPTX mẫu trong Kho (17 check: 16 pass / 0 fail / 1 cảnh báo Override mồ côi `slideMaster2..5`; `ok: true`; 5 slide, 55 part, 0 timing/transition/effect).
- Các test dùng tệp ngoài repo sẽ tự `SKIP` (không fail) nếu thư mục `AI-GRAPHIC-STUDIO` không có trên máy; các test lõi và tệp mẫu trong repo luôn chạy.

## 7. Quy trình đề xuất với Canva MCP (nội dung/bố cục → animation)

1. **Canva MCP / PowerPoint**: tạo hoặc chỉnh nội dung, bố cục, hình ảnh; export `.pptx`. Xem đây là **lớp nội dung/bố cục** (có thể đã mất animation).
2. **Chuẩn bị plan animation**: `extract` từ deck mẫu có animation (cùng cấu trúc slide/shape) hoặc tự soạn `plan.json` theo schema `ai-graphic-studio.canva-ooxml-plan/1` (mỗi effect cần ít nhất `shape`/`fingerprint`, `effect`, `trigger`, `delay`, `duration`).
3. **Hậu xử lý**: chạy `patch --target <canva-export.pptx> --plan plan.json --out <patched.pptx> --report report.json`.
4. **Đọc report**: yêu cầu `ok: true` (cấu trúc hợp lệ) và kiểm `complete`; nếu `complete: false` xem `unmatched_effects`/`skipped_plan_slides`, sửa plan hoặc chỉnh tên/chữ trên deck đích rồi chạy lại (không dùng `--auto-fallback` trừ khi chấp nhận fade thay thế).
5. **Kiểm lại độc lập**: `node scripts/validate-pptx.mjs <patched.pptx> --require-animation`, rồi **mở thử trong PowerPoint desktop/LibreOffice** để kiểm phát lại và hiển thị (mục 5.2 — chưa tự động hoá, chưa chạy trên máy này).

## 8. Hạn chế đã biết

- Chưa có lời gọi Canva MCP trực tiếp trong repo này (Canva MCP là công cụ phía agent/người dùng, không phải tích hợp của website); post-processor đã được kiểm trên Canva export thật và deck tham chiếu có sẵn, chưa chạy một vòng export mới từ Canva MCP.
- Chưa phát thử animation trong PowerPoint desktop/LibreOffice (máy không cài) — chỉ xác minh ZIP/XML/cấu trúc OOXML.
- ZIP hỗ trợ: không ZIP64, không multi-disk, không entry mã hoá (đủ cho PPTX thông thường; tệp lớn > 4 GB hoặc mã hoá sẽ bị từ chối rõ ràng).
- Danh mục hiệu ứng/transition là tập con trọng tâm (9 effect, 7 transition); hiệu ứng ngoài danh mục sẽ báo lỗi khi phân tích thay vì bỏ qua im lặng. Âm thanh/video-only timing được chấp nhận nhưng không tạo/diễn giải media.
- Nếu deck đích đổi quá nhiều (không trùng tên, chữ khác hẳn, bbox khác hẳn) thì effect thành `unmatched` — đúng thiết kế an toàn, không ghép bừa.
- Không kiểm tra nội dung hiển thị, font thay thế, chất lượng ảnh — các mục đó cần mở PowerPoint/LibreOffice hoặc kiểm thủ công.
