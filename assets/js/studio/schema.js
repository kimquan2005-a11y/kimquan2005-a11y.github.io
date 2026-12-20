/* AI Graphic Studio — lược đồ trường nhập liệu cho từng loại dự án & bố cục slide.
   Mô tả thuần dữ liệu (không đụng DOM) để app dựng form và kiểm thử dễ dàng. */

import { LIMITS, COUNTS, SLIDE_LAYOUTS } from './store.js';

function field(path, label, limit, extra = {}) {
  return {
    kind: 'field',
    path,
    label,
    limit,
    control: extra.control || 'input',
    rows: extra.rows || 0,
    hint: extra.hint || '',
    placeholder: extra.placeholder || ''
  };
}

function list(path, opts) {
  return { kind: 'list', path, ...opts };
}

const posterBlocks = [
  field('kicker', 'Nhãn trên (kicker)', LIMITS.kicker, { hint: 'Tự in hoa ở góc trên trái.' }),
  field('title', 'Tiêu đề dòng 1', LIMITS.posterTitle, { hint: 'Chữ đứng, màu mực chính.' }),
  field('accent', 'Tiêu đề dòng 2 (nhấn)', LIMITS.posterAccent, { hint: 'Chữ nghiêng, màu nhấn.' }),
  field('lead', 'Đoạn dẫn', LIMITS.posterLead, { control: 'textarea', rows: 4, hint: 'Tự co cỡ chữ để vừa khung.' }),
  field('badge', 'Chữ trong con dấu', LIMITS.badge, { hint: 'Tối đa 3 dòng trong vòng tròn bên phải.' }),
  field('footer', 'Chân trang', LIMITS.footer, { hint: 'Nằm trong dải màu đậm cuối trang.' })
];

const infoStats = list('stats', {
  itemLabel: 'Số liệu',
  addLabel: 'Thêm số liệu',
  min: COUNTS.infoStatsMin,
  max: COUNTS.infoStatsMax,
  empty: { value: '0', label: 'Nhãn số liệu', note: 'Ghi chú ngắn cho số liệu này.' },
  fields: [
    { key: 'value', label: 'Giá trị', limit: LIMITS.statValue, control: 'input', hint: 'Ví dụ: 72 giờ, 98%, 4,8/5.' },
    { key: 'label', label: 'Nhãn', limit: LIMITS.statLabel, control: 'input' },
    { key: 'note', label: 'Ghi chú', limit: LIMITS.statNote, control: 'textarea', rows: 2 }
  ]
});

const infographicBlocks = [
  field('kicker', 'Nhãn trên (kicker)', LIMITS.kicker, { hint: 'Tự in hoa ở góc trên trái.' }),
  field('title', 'Tiêu đề', LIMITS.infoTitle, { control: 'textarea', rows: 2, hint: 'Tự ngắt dòng và co cỡ chữ.' }),
  field('lead', 'Đoạn dẫn', LIMITS.infoLead, { control: 'textarea', rows: 3 }),
  infoStats,
  field('footer', 'Nguồn / chân trang', LIMITS.infoFooter, { control: 'textarea', rows: 2, hint: 'Ghi nguồn dữ liệu để người đọc tự kiểm chứng.' })
];

const notesField = field('notes', 'Ghi chú thuyết trình', LIMITS.notes, {
  control: 'textarea',
  rows: 3,
  hint: 'Chỉ đi kèm trong PPTX (speaker notes); không hiện trên bản vẽ.'
});

const slidePoints = list('points', {
  itemLabel: 'Luận điểm',
  addLabel: 'Thêm luận điểm',
  min: COUNTS.pointsMin,
  max: COUNTS.pointsMax,
  empty: { title: 'Luận điểm mới', text: 'Một câu giải thích ngắn, cụ thể.' },
  fields: [
    { key: 'title', label: 'Tiêu đề luận điểm', limit: LIMITS.pointTitle, control: 'input' },
    { key: 'text', label: 'Giải thích', limit: LIMITS.pointText, control: 'textarea', rows: 2 }
  ]
});

const slideStats = list('stats', {
  itemLabel: 'Số liệu',
  addLabel: 'Thêm số liệu',
  min: COUNTS.slideStatsMin,
  max: COUNTS.slideStatsMax,
  empty: { value: '0', label: 'Nhãn số liệu', note: 'Ghi chú ngắn' },
  fields: [
    { key: 'value', label: 'Giá trị', limit: LIMITS.slideStatValue, control: 'input' },
    { key: 'label', label: 'Nhãn', limit: LIMITS.slideStatLabel, control: 'input' },
    { key: 'note', label: 'Ghi chú', limit: LIMITS.slideStatNote, control: 'input' }
  ]
});

const slideLayoutBlocks = {
  cover: [
    field('kicker', 'Nhãn trên (kicker)', LIMITS.slideKicker, { hint: 'Tự in hoa, màu nhấn.' }),
    field('title', 'Tiêu đề dòng 1', LIMITS.slideTitle),
    field('accent', 'Tiêu đề dòng 2 (nhấn)', LIMITS.slideAccent, { hint: 'Chữ nghiêng, màu nhấn.' }),
    field('body', 'Câu dẫn', LIMITS.slideLead, { control: 'textarea', rows: 3 }),
    field('footer', 'Chân trang', LIMITS.slideFooter),
    notesField
  ],
  points: [
    field('kicker', 'Nhãn trên (kicker)', LIMITS.slideKicker),
    field('title', 'Tiêu đề slide', LIMITS.slideTitle, { control: 'textarea', rows: 2 }),
    slidePoints,
    notesField
  ],
  stats: [
    field('kicker', 'Nhãn trên (kicker)', LIMITS.slideKicker),
    field('title', 'Tiêu đề slide', LIMITS.slideTitle, { control: 'textarea', rows: 2 }),
    slideStats,
    field('body', 'Dòng nguồn / ghi chú', LIMITS.slideSource, { control: 'textarea', rows: 2 }),
    notesField
  ],
  quote: [
    field('kicker', 'Nhãn trên (kicker)', LIMITS.slideKicker),
    field('title', 'Câu trích dẫn', LIMITS.quote, { control: 'textarea', rows: 4, hint: 'Chữ lớn nghiêng trên nền tối.' }),
    field('body', 'Người nói / nguồn', LIMITS.quoteBy, { hint: 'Tự in hoa dưới câu trích dẫn.' }),
    notesField
  ],
  closing: [
    field('kicker', 'Nhãn trên (kicker)', LIMITS.slideKicker),
    field('title', 'Lời chốt dòng 1', LIMITS.slideTitle),
    field('accent', 'Lời chốt dòng 2 (nhấn)', LIMITS.slideAccent),
    field('body', 'Câu chốt', LIMITS.slideBody, { control: 'textarea', rows: 3 }),
    field('footer', 'Chân trang', LIMITS.slideFooter),
    notesField
  ]
};

/**
 * Trả về { type, root, title, intro, blocks } cho form hiện tại.
 * root: tiền tố đường dẫn trong project (ví dụ 'poster' hoặc 'slides.slides.2').
 */
export function schemaFor(type, slideIndex = 0, slideLayout = 'points') {
  if (type === 'poster') {
    return {
      type,
      root: 'poster',
      title: 'Nội dung Poster',
      intro: 'Poster 1080×1350 (4:5). Một thông điệp lớn, chữ tự co để không tràn khung.',
      blocks: posterBlocks
    };
  }
  if (type === 'infographic') {
    return {
      type,
      root: 'infographic',
      title: 'Nội dung Infographic',
      intro: 'Infographic 1080×1620 (2:3). 3–6 số liệu, mỗi số liệu một giá trị, nhãn và ghi chú.',
      blocks: infographicBlocks
    };
  }
  const safeLayout = SLIDE_LAYOUTS[slideLayout] ? slideLayout : 'points';
  return {
    type: 'slides',
    root: `slides.slides.${slideIndex}`,
    title: `Nội dung slide · ${SLIDE_LAYOUTS[safeLayout].label}`,
    intro: SLIDE_LAYOUTS[safeLayout].desc,
    blocks: slideLayoutBlocks[safeLayout]
  };
}

export function getByPath(obj, path) {
  if (!obj || !path) return undefined;
  return String(path)
    .split('.')
    .reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

export function setByPath(obj, path, value) {
  const keys = String(path).split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i += 1) {
    if (cur == null || typeof cur !== 'object') return false;
    cur = cur[keys[i]];
  }
  if (cur == null || typeof cur !== 'object') return false;
  cur[keys[keys.length - 1]] = value;
  return true;
}

/** Tạo phần tử mới cho danh sách (số liệu / luận điểm) từ mẫu `empty` của block. */
export function newListItem(block) {
  const out = {};
  if (!block || !block.empty) return out;
  for (const f of block.fields) out[f.key] = block.empty[f.key] || '';
  return out;
}
