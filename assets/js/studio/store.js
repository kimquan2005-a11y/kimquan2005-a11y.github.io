/* AI Graphic Studio — Xưởng thiết kế trong trình duyệt.
   store.js: mô hình dữ liệu, giới hạn nội dung, dự án mẫu Trà Mây (hư cấu),
   chuẩn hoá dữ liệu tải từ localStorage và các hàm lưu trữ thuần (không phụ thuộc DOM). */

export const STORAGE_KEY = 'ags.studio.v1';
export const STATE_VERSION = 1;
export const MAX_PROJECTS = 40;

export const TYPE_ORDER = ['poster', 'infographic', 'slides'];
export const TYPE_META = {
  poster: {
    label: 'Poster',
    ratio: '4:5',
    size: '1080×1350',
    px: [1080, 1350],
    desc: 'Ấn phẩm dọc, tiêu đề lớn, một thông điệp duy nhất.'
  },
  infographic: {
    label: 'Infographic',
    ratio: '2:3',
    size: '1080×1620',
    px: [1080, 1620],
    desc: 'Bản tin dữ liệu với 3–6 số liệu có nhãn và ghi chú.'
  },
  slides: {
    label: 'Bài trình bày',
    ratio: '16:9',
    size: '1920×1080',
    px: [1920, 1080],
    desc: 'Bộ slide 1–8 trang, xuất PPTX có ghi chú thuyết trình.'
  }
};

export const THEME_ORDER = ['paper', 'pine', 'clay', 'ink'];
export const THEME_META = {
  paper: { label: 'Giấy mực', note: 'Giấy ngà · mực xanh · đất nung' },
  pine: { label: 'Rừng thông', note: 'Xanh thông sâu · vàng mực' },
  clay: { label: 'Đất nung', note: 'Nâu đất · kem · mực than' },
  ink: { label: 'Mực đêm', note: 'Đen mực · ngà · cam đất' }
};

export const STATUS_META = {
  draft: 'Nháp',
  ready: 'Sẵn sàng xuất'
};

export const SLIDE_LAYOUT_ORDER = ['cover', 'points', 'stats', 'quote', 'closing'];
export const SLIDE_LAYOUTS = {
  cover: {
    label: 'Bìa',
    meta: 'BÌA',
    desc: 'Mở đầu bằng tiêu đề lớn, một câu dẫn và chân trang.',
    fields: ['kicker', 'title', 'accent', 'body', 'footer']
  },
  points: {
    label: 'Nội dung chính',
    meta: 'NỘI DUNG',
    desc: '3–4 luận điểm, mỗi luận điểm có tiêu đề và một câu giải thích.',
    fields: ['kicker', 'title', 'points']
  },
  stats: {
    label: 'Số liệu',
    meta: 'SỐ LIỆU',
    desc: '2–3 con số lớn với nhãn, ghi chú và dòng nguồn.',
    fields: ['kicker', 'title', 'stats', 'body']
  },
  quote: {
    label: 'Trích dẫn',
    meta: 'TRÍCH DẪN',
    desc: 'Một câu nói lớn trên nền tối, kèm nguồn.',
    fields: ['kicker', 'title', 'body']
  },
  closing: {
    label: 'Kết thúc',
    meta: 'KẾT THÚC',
    desc: 'Lời cảm ơn hoặc câu chốt, bố cục căn giữa.',
    fields: ['kicker', 'title', 'accent', 'body', 'footer']
  }
};

export const LIMITS = {
  name: 60,
  kicker: 44,
  posterTitle: 46,
  posterAccent: 46,
  posterLead: 240,
  badge: 26,
  footer: 64,
  infoTitle: 64,
  infoLead: 170,
  infoFooter: 170,
  statValue: 14,
  statLabel: 38,
  statNote: 104,
  slideKicker: 44,
  slideTitle: 46,
  slideAccent: 46,
  slideLead: 200,
  slideBody: 180,
  slideSource: 150,
  slideFooter: 70,
  quote: 250,
  quoteBy: 80,
  pointTitle: 48,
  pointText: 150,
  slideStatValue: 12,
  slideStatLabel: 30,
  slideStatNote: 64,
  notes: 500
};

export const COUNTS = {
  infoStatsMin: 3,
  infoStatsMax: 6,
  pointsMin: 3,
  pointsMax: 4,
  slideStatsMin: 2,
  slideStatsMax: 3,
  slidesMin: 1,
  slidesMax: 8
};

export const SAMPLE_LABEL = 'Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0';

/* ---------- Tiện ích ---------- */

let idCounter = 0;
export function genId(prefix = 'p') {
  idCounter = (idCounter + 1) % 1296;
  const rand = Math.floor(Math.random() * 0x7fffffff).toString(36);
  return `${prefix}-${Date.now().toString(36)}${idCounter.toString(36)}${rand}`.slice(0, 40);
}

export function clampText(value, max, { multiline = true } = {}) {
  if (typeof value !== 'string') return '';
  let text = value.replace(/\r\n?/g, '\n').replace(/\u0000/g, '');
  text = text.replace(multiline ? /[^\S\n]+/g : /\s+/g, ' ');
  if (multiline) text = text.replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n');
  text = text.trim();
  if (Number.isFinite(max) && max > 0 && text.length > max) {
    text = text.slice(0, max).replace(/\s+$/, '');
  }
  return text;
}

function fit(value, max, fallback = '', { multiline = true } = {}) {
  if (typeof value !== 'string') return fallback;
  return clampText(value, max, { multiline });
}

function oneLine(value, max, fallback = '') {
  const text = fit(value, max, fallback, { multiline: false });
  return text.replace(/\n+/g, ' ');
}

export function slugify(text) {
  const map = { đ: 'd', Đ: 'd' };
  return String(text || '')
    .replace(/[đĐ]/g, (c) => map[c] || 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'du-an';
}

export function formatStamp(ts) {
  const d = new Date(Number.isFinite(ts) ? ts : Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatClock(ts) {
  const d = new Date(Number.isFinite(ts) ? ts : Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function totalPages(project) {
  return project.type === 'slides' ? project.slides.slides.length : 1;
}

/* ---------- Nội dung khởi tạo ---------- */

function starterInfoStats() {
  return [
    { value: '3×', label: 'Chỉ dấu thứ nhất', note: 'Thay bằng số liệu thật và nêu rõ cách đo.' },
    { value: '24/7', label: 'Chỉ dấu thứ hai', note: 'Mỗi dòng chỉ nên có một ý, một ghi chú ngắn.' },
    { value: '98%', label: 'Chỉ dấu thứ ba', note: 'Ghi nguồn ở chân trang để người đọc tự kiểm chứng.' }
  ];
}

function starterPoints() {
  return [
    { title: 'Điểm thứ nhất', text: 'Một câu giải thích ngắn, cụ thể và có bằng chứng.' },
    { title: 'Điểm thứ hai', text: 'Một câu giải thích ngắn, cụ thể và có bằng chứng.' },
    { title: 'Điểm thứ ba', text: 'Một câu giải thích ngắn, cụ thể và có bằng chứng.' }
  ];
}

function starterSlideStats() {
  return [
    { value: '3×', label: 'Chỉ dấu thứ nhất', note: 'Thay bằng số liệu thật của bạn' },
    { value: '72h', label: 'Chỉ dấu thứ hai', note: 'Nêu rõ đơn vị và thời gian đo' },
    { value: '98%', label: 'Chỉ dấu thứ ba', note: 'Ghi nguồn nếu số liệu không tự hiển nhiên' }
  ];
}

export function newSlide(layout = 'points', id = genId('s')) {
  const safeLayout = SLIDE_LAYOUT_ORDER.includes(layout) ? layout : 'points';
  const base = {
    id,
    layout: safeLayout,
    kicker: '',
    title: '',
    accent: '',
    body: '',
    footer: '',
    notes: '',
    points: starterPoints(),
    stats: starterSlideStats()
  };
  switch (safeLayout) {
    case 'cover':
      return {
        ...base,
        kicker: 'BÀI TRÌNH BÀY 2026',
        title: 'Một ý tưởng',
        accent: 'đáng để kể.',
        body: 'Một câu dẫn ngắn gọn cho người xem biết hôm nay chúng ta nói về điều gì.',
        footer: 'Tên thương hiệu · 2026'
      };
    case 'points':
      return {
        ...base,
        kicker: 'NỘI DUNG CHÍNH',
        title: 'Ba điểm cần nhớ'
      };
    case 'stats':
      return {
        ...base,
        kicker: 'SỐ LIỆU',
        title: 'Nhìn nhanh bằng con số',
        body: 'Nguồn: thay bằng nguồn dữ liệu của bạn'
      };
    case 'quote':
      return {
        ...base,
        kicker: 'TRÍCH DẪN',
        title: 'Một câu nói đủ sức đọng lại sau khi slide kết thúc.',
        body: 'Tên người nói / nguồn'
      };
    case 'closing':
      return {
        ...base,
        kicker: 'LỜI CẢM ƠN',
        title: 'Cảm ơn',
        accent: 'đã lắng nghe.',
        body: 'Một câu chốt ngắn hoặc lời mời trao đổi tiếp.',
        footer: 'Tên thương hiệu · 2026'
      };
    default:
      return base;
  }
}

function starterPoster() {
  return {
    kicker: 'RA MẮT SẢN PHẨM',
    title: 'Một khởi đầu',
    accent: 'thật đáng nhớ.',
    lead: 'Thay đoạn này bằng thông điệp chính: sản phẩm dành cho ai, khác biệt ở đâu và vì sao nên chọn ngay lúc này.',
    badge: 'Ấn phẩm 01',
    footer: 'Tên thương hiệu của bạn'
  };
}

function starterInfographic() {
  return {
    kicker: 'BẢN TIN NỘI BỘ',
    title: 'Câu chuyện qua những con số',
    lead: 'Tóm tắt kết quả bằng vài chỉ dấu rõ ràng — mỗi dòng một số liệu, một nhãn và một ghi chú ngắn.',
    stats: starterInfoStats(),
    footer: 'Nguồn: thay bằng nguồn dữ liệu của bạn'
  };
}

function starterSlides() {
  return {
    slides: [newSlide('cover'), newSlide('points'), newSlide('closing')]
  };
}

/* ---------- Chuẩn hoá dữ liệu ---------- */

function normalizeStat(raw, fallback) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    value: oneLine(src.value, LIMITS.statValue, fallback.value),
    label: oneLine(src.label, LIMITS.statLabel, fallback.label),
    note: fit(src.note, LIMITS.statNote, fallback.note)
  };
}

function normalizeSlideStat(raw, fallback) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    value: oneLine(src.value, LIMITS.slideStatValue, fallback.value),
    label: oneLine(src.label, LIMITS.slideStatLabel, fallback.label),
    note: oneLine(src.note, LIMITS.slideStatNote, fallback.note)
  };
}

function normalizePoint(raw, index) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallback = starterPoints()[Math.min(index, 2)];
  return {
    title: oneLine(src.title, LIMITS.pointTitle, fallback.title),
    text: fit(src.text, LIMITS.pointText, fallback.text)
  };
}

function normalizeList(rawList, min, max, makeFallback, normalizeItem) {
  let list = Array.isArray(rawList) ? rawList.slice(0, max) : [];
  const out = list.map((item, i) => normalizeItem(item, i));
  while (out.length < min) out.push(normalizeItem(null, out.length, makeFallback ? makeFallback(out.length) : undefined));
  return out;
}

export function normalizeSlide(raw, usedIds = new Set()) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const layout = SLIDE_LAYOUT_ORDER.includes(src.layout) ? src.layout : 'points';
  const base = newSlide(layout, 's-placeholder');
  let id = typeof src.id === 'string' && /^s-[a-z0-9]{4,30}$/.test(src.id) ? src.id : genId('s');
  if (usedIds.has(id)) id = genId('s');
  usedIds.add(id);
  const isQuote = layout === 'quote';
  const bodyLimit = isQuote ? LIMITS.quoteBy : layout === 'cover' ? LIMITS.slideLead : layout === 'closing' ? LIMITS.slideBody : LIMITS.slideSource;
  const bodyFallback = layout === 'points' ? '' : base.body;
  const slide = {
    id,
    layout,
    kicker: oneLine(src.kicker, LIMITS.slideKicker, base.kicker),
    title: fit(src.title, isQuote ? LIMITS.quote : LIMITS.slideTitle, base.title),
    accent: oneLine(src.accent, LIMITS.slideAccent, layout === 'cover' || layout === 'closing' ? base.accent : ''),
    body: fit(src.body, bodyLimit, bodyFallback),
    footer: oneLine(src.footer, LIMITS.slideFooter, layout === 'cover' || layout === 'closing' ? base.footer : ''),
    notes: fit(src.notes, LIMITS.notes, '', { multiline: true }),
    points: [],
    stats: []
  };
  if (layout === 'points') slide.points = normalizeList(src.points, COUNTS.pointsMin, COUNTS.pointsMax, null, normalizePoint);
  if (layout === 'stats') slide.stats = normalizeList(src.stats, COUNTS.slideStatsMin, COUNTS.slideStatsMax, null, (item, i) => normalizeSlideStat(item, starterSlideStats()[Math.min(i, 2)]));
  return slide;
}

export function normalizeProject(raw, index = 0, now = Date.now()) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const type = TYPE_ORDER.includes(src.type) ? src.type : 'poster';
  const meta = TYPE_META[type];
  const theme = THEME_ORDER.includes(src.theme) ? src.theme : 'paper';
  const status = src.status === 'ready' ? 'ready' : 'draft';
  const createdAt = Number.isFinite(src.createdAt) ? src.createdAt : now - index * 1000;
  const updatedAt = Number.isFinite(src.updatedAt) ? src.updatedAt : createdAt;
  const id = typeof src.id === 'string' && /^[a-z0-9][a-z0-9-]{5,39}$/.test(src.id) ? src.id : genId('p');

  const posterSrc = src.poster && typeof src.poster === 'object' ? src.poster : {};
  const posterBase = starterPoster();
  const poster = {
    kicker: oneLine(posterSrc.kicker, LIMITS.kicker, posterBase.kicker),
    title: oneLine(posterSrc.title, LIMITS.posterTitle, posterBase.title),
    accent: oneLine(posterSrc.accent, LIMITS.posterAccent, posterBase.accent),
    lead: fit(posterSrc.lead, LIMITS.posterLead, posterBase.lead),
    badge: oneLine(posterSrc.badge, LIMITS.badge, posterBase.badge),
    footer: oneLine(posterSrc.footer, LIMITS.footer, posterBase.footer)
  };

  const infoSrc = src.infographic && typeof src.infographic === 'object' ? src.infographic : {};
  const infoBase = starterInfographic();
  const infographic = {
    kicker: oneLine(infoSrc.kicker, LIMITS.kicker, infoBase.kicker),
    title: fit(infoSrc.title, LIMITS.infoTitle, infoBase.title),
    lead: fit(infoSrc.lead, LIMITS.infoLead, infoBase.lead),
    stats: normalizeList(
      infoSrc.stats,
      COUNTS.infoStatsMin,
      COUNTS.infoStatsMax,
      (i) => starterInfoStats()[Math.min(i, 2)],
      (item, i) => normalizeStat(item, starterInfoStats()[Math.min(i, 2)])
    ),
    footer: fit(infoSrc.footer, LIMITS.infoFooter, infoBase.footer)
  };

  const slidesSrc = src.slides && typeof src.slides === 'object' ? src.slides : {};
  const usedIds = new Set();
  let slideList = Array.isArray(slidesSrc.slides) ? slidesSrc.slides.slice(0, COUNTS.slidesMax) : [];
  let slides = slideList.map((s) => normalizeSlide(s, usedIds));
  if (!slides.length) slides = starterSlides().slides;

  const name = oneLine(src.name, LIMITS.name, '') || (type === 'poster' ? 'Poster chưa đặt tên' : type === 'infographic' ? 'Infographic chưa đặt tên' : 'Bài trình bày chưa đặt tên');

  return {
    id,
    name,
    type,
    status,
    theme,
    sample: src.sample === true,
    createdAt,
    updatedAt,
    poster,
    infographic,
    slides: { slides },
    // giữ nhãn trùng khớp meta để giao diện không phải tra cứu lại
    _meta: meta
  };
}

function stripInternal(project) {
  const { _meta, ...clean } = project;
  return clean;
}

/* ---------- Dự án mẫu Trà Mây (hư cấu) ---------- */

export function sampleProjects(now = Date.now()) {
  const poster = normalizeProject({
    id: 'mau-tra-may-poster',
    name: 'Trà Mây — Poster ra mắt',
    type: 'poster',
    status: 'ready',
    theme: 'paper',
    sample: true,
    createdAt: now - 86400000 * 3,
    updatedAt: now - 3600000 * 5,
    poster: {
      kicker: 'TRÀ MÂY · LỨA TRÀ XUÂN 2026',
      title: 'Sương núi trong',
      accent: 'từng chén trà.',
      lead: 'Trà Tuyết Cổ Thụ hái tay lúc sớm mai, ủ hương sương núi — một vị trà thanh tao cho người trân trọng những khoảnh khắc chậm.',
      badge: 'Trà Tuyết Cổ Thụ',
      footer: 'Trà Mây — Lúa trà 2026'
    }
  }, 2, now);

  const infographic = normalizeProject({
    id: 'mau-tra-may-infographic',
    name: 'Trà Mây — Bản tin mùa trà',
    type: 'infographic',
    status: 'ready',
    theme: 'pine',
    sample: true,
    createdAt: now - 86400000 * 2,
    updatedAt: now - 3600000 * 3,
    infographic: {
      kicker: 'TRÀ MÂY · BẢN TIN 2026',
      title: 'Một vùng sương nhìn bằng số liệu',
      lead: 'Bốn chỉ dấu tóm tắt hành trình từ búp trà đầu xuân tới chén trà trên bàn.',
      stats: [
        { value: '1.200 m', label: 'Độ cao vùng trồng', note: 'Đồi chè quanh năm phủ sương, biên độ nhiệt ngày đêm rộng.' },
        { value: '72 giờ', label: 'Ủ hương chậm', note: 'Mỗi mẻ trà nghỉ đủ ba ngày để hương cốm quyện vào cánh trà.' },
        { value: '6 lần', label: 'Hái tay mỗi vụ', note: 'Chỉ ngắt búp một tôm hai lá vào buổi sớm trước khi nắng lên.' },
        { value: '4,8/5', label: 'Điểm cảm quan', note: 'Hương cốm non, hậu ngọt dịu, nước trà xanh ánh vàng.' }
      ],
      footer: 'Dự án mẫu · Thương hiệu hư cấu Trà Mây · Số liệu minh hoạ, không phải dữ liệu thị trường · Ảnh minh hoạ CC0'
    }
  }, 1, now);

  const slides = normalizeProject({
    id: 'mau-tra-may-slides',
    name: 'Trà Mây — Bài trình bày 5 slide',
    type: 'slides',
    status: 'draft',
    theme: 'ink',
    sample: true,
    createdAt: now - 86400000,
    updatedAt: now - 3600000,
    slides: {
      slides: [
        {
          id: 's-mau01cover',
          layout: 'cover',
          kicker: 'TRÀ MÂY · LỨA TRÀ 2026',
          title: 'Sương núi,',
          accent: 'trong từng chén trà.',
          body: 'Câu chuyện về một vùng trà thức dậy trước mặt trời.',
          footer: 'Trà Mây · Lúa trà 2026',
          notes: 'Chào cả nhà. Hôm nay mình kể câu chuyện về Trà Mây — thương hiệu hư cấu dùng minh hoạ cho buổi trình bày này.'
        },
        {
          id: 's-mau02points',
          layout: 'points',
          kicker: 'ĐIỀU LÀM NÊN KHÁC BIỆT',
          title: 'Ba điều chúng tôi không thoả hiệp',
          points: [
            { title: 'Vùng trồng', text: 'Đồi chè phủ sương ở độ cao 1.200 m, hái tay trước khi nắng lên.' },
            { title: 'Thời gian', text: 'Ủ hương chậm 72 giờ để hương cốm quyện trọn vào cánh trà.' },
            { title: 'Dấu ấn', text: 'Nước trà xanh ánh vàng, hậu ngọt dịu và lưu hương lâu.' }
          ],
          notes: 'Nhấn vào ba yếu tố: vùng trồng, thời gian ủ và dấu ấn vị giác. Số liệu là dữ liệu minh hoạ của dự án mẫu.'
        },
        {
          id: 's-mau03stats',
          layout: 'stats',
          kicker: 'BẢN TIN 2026',
          title: 'Một vụ trà nhìn bằng số',
          stats: [
            { value: '1.200 m', label: 'Độ cao vùng trồng', note: 'Sương phủ quanh năm' },
            { value: '72 giờ', label: 'Ủ hương chậm', note: 'Cho từng mẻ trà' },
            { value: '6 lần', label: 'Hái tay mỗi vụ', note: 'Chỉ búp một tôm hai lá' }
          ],
          body: 'Dự án mẫu · Thương hiệu hư cấu · Số liệu minh hoạ',
          notes: 'Ba con số khoá cho câu chuyện: độ cao, thời gian ủ và số lần hái. Nhắc rõ đây là dữ liệu minh hoạ.'
        },
        {
          id: 's-mau04quote',
          layout: 'quote',
          kicker: 'TRIẾT LÝ TRÀ MÂY',
          title: 'Trà ngon không cần nói to. Nó chỉ cần được pha đúng lúc.',
          body: 'Trà Mây · Dự án mẫu hư cấu',
          notes: 'Đọc chậm câu trích dẫn, dừng một nhịp trước khi chuyển sang slide kết thúc.'
        },
        {
          id: 's-mau05closing',
          layout: 'closing',
          kicker: 'LỜI CẢM ƠN',
          title: 'Cùng nhau pha',
          accent: 'một tuần trà mới.',
          body: 'Trà Mây là dự án mẫu hư cấu; tên sản phẩm và số liệu dùng để minh hoạ.',
          footer: 'Dự án mẫu · Thương hiệu hư cấu · Ảnh CC0',
          notes: 'Cảm ơn người nghe. Mời đặt câu hỏi; nhắc lại rằng Trà Mây và mọi số liệu trong bộ slide là hư cấu.'
        }
      ]
    }
  }, 0, now);

  return [slides, infographic, poster];
}

export function createInitialState(now = Date.now()) {
  return {
    version: STATE_VERSION,
    seeded: true,
    projects: sampleProjects(now)
  };
}

/* ---------- Tạo / nhân bản dự án ---------- */

export function uniqueName(projects, base, maxLen = 0) {
  const names = new Set((projects || []).map((p) => p.name));
  const clip = (s) => (maxLen > 0 ? s.slice(0, maxLen).trimEnd() : s);
  const first = clip(base);
  if (!names.has(first)) return first;
  for (let i = 2; i < 999; i += 1) {
    const tail = ` ${i}`;
    const head = maxLen > 0 ? base.slice(0, Math.max(1, maxLen - tail.length)).trimEnd() : base;
    const candidate = `${head}${tail}`;
    if (!names.has(candidate)) return candidate;
  }
  return first;
}

export function createProject(type, existingProjects = [], now = Date.now()) {
  const safeType = TYPE_ORDER.includes(type) ? type : 'poster';
  const baseName = safeType === 'poster' ? 'Poster mới' : safeType === 'infographic' ? 'Infographic mới' : 'Bài trình bày mới';
  const name = uniqueName(existingProjects, baseName, LIMITS.name);
  const id = genId('p');
  const project = normalizeProject({
    id,
    name,
    type: safeType,
    status: 'draft',
    theme: 'paper',
    sample: false,
    createdAt: now,
    updatedAt: now,
    poster: starterPoster(),
    infographic: starterInfographic(),
    slides: starterSlides()
  }, 0, now);
  return stripInternal(project);
}

export function duplicateProject(project, existingProjects = [], now = Date.now()) {
  const copy = JSON.parse(JSON.stringify(stripInternal(project)));
  const suffix = ' (bản sao)';
  // Nhân bản một bản sao thì quay về tên gốc rồi thêm số thứ tự (" 2", " 3"…)
  // thay vì lặp "(bản sao) (bản sao)".
  const baseName = String(project.name || '').replace(/ \(bản sao\)(?: \d+)?$/, '');
  const original = baseName.slice(0, LIMITS.name - suffix.length).trimEnd();
  copy.id = genId('p');
  copy.name = uniqueName(existingProjects, `${original}${suffix}`, LIMITS.name);
  copy.createdAt = now;
  copy.updatedAt = now;
  copy.slides.slides.forEach((s) => { s.id = genId('s'); });
  return normalizeProject(copy, 0, now);
}

/* ---------- Lưu trữ ---------- */

export function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function cleanForSave(state) {
  return {
    version: STATE_VERSION,
    seeded: true,
    projects: (state.projects || []).slice(0, MAX_PROJECTS).map((p) => {
      const { _meta, ...rest } = p;
      return rest;
    })
  };
}

export function saveState(state, storage = defaultStorage()) {
  if (!storage) return { ok: false, error: 'blocked' };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(cleanForSave(state)));
    return { ok: true, error: null };
  } catch (error) {
    const quota = error && (error.name === 'QuotaExceededError' || error.code === 22 || error.code === 1014);
    return { ok: false, error: quota ? 'quota' : 'blocked' };
  }
}

export function loadState(storage = defaultStorage(), now = Date.now()) {
  if (!storage) {
    return { state: createInitialState(now), storageOk: false, error: 'blocked', seededNow: false };
  }
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { state: createInitialState(now), storageOk: false, error: 'blocked', seededNow: false };
  }
  if (raw == null) {
    const state = createInitialState(now);
    const saved = saveState(state, storage);
    return { state, storageOk: saved.ok, error: saved.ok ? null : saved.error, seededNow: saved.ok };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { state: { version: STATE_VERSION, seeded: true, projects: [] }, storageOk: true, error: 'corrupt', seededNow: false };
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.projects)) {
    return { state: { version: STATE_VERSION, seeded: true, projects: [] }, storageOk: true, error: 'corrupt', seededNow: false };
  }
  const usedIds = new Set();
  let projects = [];
  for (const item of parsed.projects.slice(0, MAX_PROJECTS)) {
    const project = normalizeProject(item, projects.length, now);
    if (usedIds.has(project.id)) project.id = genId('p');
    usedIds.add(project.id);
    projects.push(project);
  }
  let seeded = parsed.seeded === true || projects.length > 0;
  let seededNow = false;
  if (!seeded) {
    projects = sampleProjects(now);
    seeded = true;
    seededNow = true;
  }
  const state = { version: STATE_VERSION, seeded, projects };
  if (seededNow) saveState(state, storage);
  return { state, storageOk: true, error: null, seededNow };
}

export function toStoredProject(project) {
  return stripInternal(project);
}
