/* AI Graphic Studio — Xưởng thiết kế: bảng màu, động cơ dàn trang (đo chữ thật bằng canvas)
   và bộ dựng cảnh cho Poster, Infographic, Bài trình bày.
   Mỗi cảnh là danh sách primitive (rect / line / circle / text) — dùng chung cho
   trình vẽ canvas (xem trước, PNG, PDF) và trình xuất PPTX native (shape + text box). */

import { clampText, LIMITS, COUNTS, SLIDE_LAYOUTS, TYPE_META } from './store.js';

export const PALETTES = {
  paper: {
    bg: '#F3EEE4', ink: '#14211B', body: '#3B4840', muted: '#57635B',
    accent: '#B44624', rule: '#CDC3B1', crop: '#9C9588',
    band: '#173D33', bandInk: '#F3EEE4', bandAccent: '#D8B36B', sealInk: '#FBF8F1',
    coverBg: '#173D33', coverInk: '#F3EEE4', coverMuted: '#B7C6BC',
    coverAccent: '#D8B36B', coverRule: '#45655B', coverCrop: '#6F8B80'
  },
  pine: {
    bg: '#173D33', ink: '#F3EEE4', body: '#D5DFD8', muted: '#A6B8AE',
    accent: '#D8B36B', rule: '#3F5F55', crop: '#6E8A7F',
    band: '#0E2A23', bandInk: '#F3EEE4', bandAccent: '#D8B36B', sealInk: '#173D33',
    coverBg: '#0E2A23', coverInk: '#F3EEE4', coverMuted: '#AFC0B6',
    coverAccent: '#D8B36B', coverRule: '#33524A', coverCrop: '#5C7A70'
  },
  clay: {
    bg: '#A63E1F', ink: '#FDF6EC', body: '#F8E6D7', muted: '#F7D8C5',
    accent: '#F7D6A2', rule: '#C26243', crop: '#D68C70',
    band: '#14211B', bandInk: '#F3EEE4', bandAccent: '#F4D49B', sealInk: '#5A2410',
    coverBg: '#14211B', coverInk: '#F3EEE4', coverMuted: '#BCC5BF',
    coverAccent: '#F4D49B', coverRule: '#3A4740', coverCrop: '#66736B'
  },
  ink: {
    bg: '#14211B', ink: '#F3EEE4', body: '#D6DDD8', muted: '#9FAEA5',
    accent: '#E39464', rule: '#38453E', crop: '#606D65',
    band: '#B44624', bandInk: '#FBF8F1', bandAccent: '#F3D9A4', sealInk: '#14211B',
    coverBg: '#B44624', coverInk: '#FBF8F1', coverMuted: '#FDEADF',
    coverAccent: '#FDE9C6', coverRule: '#CB6A4C', coverCrop: '#DB9077'
  }
};

export const FAMILY = {
  display: '"Playfair Display", Georgia, "Times New Roman", serif',
  sans: '"Be Vietnam Pro", "Segoe UI", Arial, sans-serif',
  mono: '"Cascadia Mono", Consolas, "Courier New", monospace'
};

export function fontCss({ font = 'sans', weight = 400, italic = false, size }) {
  return `${italic ? 'italic ' : ''}${weight} ${size}px ${FAMILY[font] || FAMILY.sans}`;
}

/* ---------- Đo chữ ---------- */

export function makeMeasurer() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const cache = new Map();
  return {
    measure(text, css) {
      const key = `${css}\u0000${text}`;
      let width = cache.get(key);
      if (width === undefined) {
        ctx.font = css;
        width = ctx.measureText(text).width;
        if (cache.size > 5000) cache.clear();
        cache.set(key, width);
      }
      return width;
    }
  };
}

function measureWith(measurer, text, style, size) {
  const spacing = style.spacing || 0;
  const n = spacing ? [...text].length : 0;
  return measurer.measure(text, fontCss({ font: style.font, weight: style.weight, italic: style.italic, size })) + (n > 1 ? spacing * (n - 1) : 0);
}

/* ---------- Primitive helpers ---------- */

const rect = (x, y, w, h, fill, extra = {}) => ({ type: 'rect', x, y, w, h, fill, rotate: 0, ...extra });
const line = (x1, y1, x2, y2, color, width = 1) => ({ type: 'line', x1, y1, x2, y2, color, width });
const circle = (cx, cy, r, o = {}) => ({ type: 'circle', cx, cy, r, fill: o.fill || null, stroke: o.stroke || null, strokeWidth: o.strokeWidth || 1 });

function textPrim(text, x, y, w, lineHeightPx, o) {
  return {
    type: 'text',
    text,
    x,
    y,
    w,
    h: lineHeightPx,
    size: o.size,
    font: o.font || 'sans',
    weight: o.weight || 400,
    italic: Boolean(o.italic),
    color: o.color || '#000000',
    align: o.align || 'left',
    spacing: o.spacing || 0
  };
}

const shift = (prims, dx, dy) => prims.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
const oneLine = (value) => clampText(value == null ? '' : value, 100000, { multiline: false }).replace(/\n+/g, ' ');

function cropMarks(W, H, color, { inset = 30, len = 24, width = 2 } = {}) {
  const out = [];
  const corners = [
    [inset, inset, 1, 1],
    [W - inset, inset, -1, 1],
    [inset, H - inset, 1, -1],
    [W - inset, H - inset, -1, -1]
  ];
  for (const [cx, cy, sx, sy] of corners) {
    out.push(line(cx, cy, cx + sx * len, cy, color, width));
    out.push(line(cx, cy, cx, cy + sy * len, color, width));
  }
  return out;
}

/* ---------- Ngắt dòng & vừa khung ---------- */

export function wrapRaw(measurer, text, style, maxWidth) {
  const out = [];
  const safe = style || {};
  const size = Number.isFinite(safe.size) && safe.size > 0 ? safe.size : 16;
  const styleBase = {
    font: safe.font || 'sans',
    weight: safe.weight || 400,
    italic: Boolean(safe.italic),
    spacing: safe.spacing || 0,
    size
  };
  const paragraphs = String(text).split('\n');
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push('');
      continue;
    }
    let current = '';
    for (let word of words) {
      const test = current ? `${current} ${word}` : word;
      if (measureWith(measurer, test, styleBase, styleBase.size) <= maxWidth) {
        current = test;
        continue;
      }
      if (current) {
        out.push(current);
        current = '';
      }
      while (measureWith(measurer, word, styleBase, styleBase.size) > maxWidth && word.length > 1) {
        let take = 1;
        while (take < word.length && measureWith(measurer, word.slice(0, take + 1), styleBase, styleBase.size) <= maxWidth) take += 1;
        out.push(word.slice(0, take));
        word = word.slice(take);
      }
      current = word;
    }
    if (current) out.push(current);
  }
  return out.length ? out : [''];
}

function ellipsize(measurer, text, style, size, limit) {
  let out = text;
  while (out.length > 1 && measureWith(measurer, `${out}…`, style, size) > limit) out = out.slice(0, -1);
  return `${out.trimEnd()}…`;
}

export function fitLine(measurer, text, opts) {
  const { font = 'sans', weight = 400, italic = false, maxSize, minSize, maxWidth, spacing = 0, reserve = 0.95 } = opts;
  const norm = oneLine(text);
  if (!norm) return { size: maxSize, text: '', width: 0 };
  const style = { font, weight, italic, spacing };
  const limit = Math.max(8, maxWidth * reserve);
  let size = maxSize;
  let guard = 0;
  while (size > minSize && guard < 400) {
    guard += 1;
    if (measureWith(measurer, norm, style, size) <= limit) break;
    const step = size > 96 ? 4 : size > 40 ? 2 : 1;
    size = Math.max(minSize, size - step);
  }
  let out = norm;
  if (measureWith(measurer, out, style, size) > limit) out = ellipsize(measurer, out, style, size, limit);
  return { size, text: out, width: measureWith(measurer, out, style, size) };
}

export function fitBlock(measurer, text, opts) {
  const {
    x = 0, y = 0, w, font = 'sans', weight = 400, italic = false, color = '#000000',
    maxSize, minSize, maxLines = 1, lineHeight = 1.2, align = 'left', spacing = 0,
    reserve = 0.95, maxHeight = Infinity
  } = opts;
  const norm = clampText(text == null ? '' : text, 100000);
  if (!norm) return { lines: [], size: maxSize, lineHeightPx: 0, height: 0, prims: [] };
  const limit = Math.max(8, w * reserve);
  const style = { font, weight, italic, spacing };
  let picked = null;
  let size = maxSize;
  let guard = 0;
  while (size >= minSize && guard < 500) {
    guard += 1;
    const lines = wrapRaw(measurer, norm, { ...style, size }, limit);
    const lh = size * lineHeight;
    const height = lines.length * lh;
    if (lines.length <= maxLines && height <= maxHeight + 0.01) {
      picked = { lines, size, lh, height };
      break;
    }
    const step = size > 96 ? 4 : size > 48 ? 2 : 1;
    if (size - step < minSize) break;
    size -= step;
  }
  if (!picked) {
    size = minSize;
    let lines = wrapRaw(measurer, norm, { ...style, size }, limit);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = ellipsize(measurer, lines[maxLines - 1], style, size, limit);
    }
    picked = { lines, size, lh: size * lineHeight, height: lines.length * size * lineHeight };
  }
  const { lines, lh, height } = picked;
  const prims = lines.map((ln, i) =>
    textPrim(ln, x, y + i * lh, w, lh, { font, weight, italic, size: picked.size, color, align, spacing })
  );
  return { lines, size: picked.size, lineHeightPx: lh, height, prims };
}

/* ---------- Poster (1080 × 1350) ---------- */

function buildPosterScene(project, t, m) {
  const W = 1080;
  const H = 1350;
  const M = 84;
  const R = W - M;
  const d = project.poster;
  const P = [];
  P.push(...cropMarks(W, H, t.crop));

  const kicker = oneLine(d.kicker).toUpperCase();
  if (kicker) {
    const k = fitLine(m, kicker, { font: 'mono', weight: 700, maxSize: 22, minSize: 14, maxWidth: R - M - 170, spacing: 1.6 });
    P.push(textPrim(k.text, M, 78, R - M - 170, k.size * 1.25, { font: 'mono', weight: 700, size: k.size, color: t.accent, spacing: 1.6 }));
  }
  P.push(textPrim('POSTER / 4:5', R - 300, 78, 300, 24, { font: 'mono', weight: 400, size: 19, color: t.muted, align: 'right', spacing: 1.4 }));
  P.push(line(M, 126, R, 126, t.ink, 2));

  const title = oneLine(d.title);
  const accent = oneLine(d.accent);
  const lead = clampText(d.lead == null ? '' : d.lead, 100000);
  const badge = oneLine(d.badge);
  const footer = oneLine(d.footer);
  const hasBadge = Boolean(badge);
  const leadW = hasBadge ? 640 : 820;

  let leadBlock = null;
  if (lead) {
    leadBlock = fitBlock(m, lead, { x: M, w: leadW, font: 'sans', weight: 400, maxSize: 34, minSize: 24, maxLines: 4, lineHeight: 1.56, color: t.body });
  }
  const leadSpace = leadBlock ? 42 + leadBlock.height : 0;

  const titleW = R - M;
  const limitW = titleW * 0.95;
  const titleTop = 176;
  let chosen = null;
  for (let s = 150; s >= 66; ) {
    const lt = title ? wrapRaw(m, title, { font: 'display', weight: 700, size: s }, limitW) : [];
    const la = accent ? wrapRaw(m, accent, { font: 'display', weight: 700, italic: true, size: s }, limitW) : [];
    const total = lt.length + la.length;
    const h = total * s * 1.04;
    if (total <= 4 && titleTop + h + leadSpace <= 1114) {
      chosen = { size: s, lines: [...lt.map((text) => ({ text, italic: false })), ...la.map((text) => ({ text, italic: true }))] };
      break;
    }
    s -= s > 100 ? 4 : s > 80 ? 2 : 1;
  }
  if (!chosen) {
    const s = 66;
    const lt = title ? wrapRaw(m, title, { font: 'display', weight: 700, size: s }, limitW) : [];
    const la = accent ? wrapRaw(m, accent, { font: 'display', weight: 700, italic: true, size: s }, limitW) : [];
    let all = [...lt.map((text) => ({ text, italic: false })), ...la.map((text) => ({ text, italic: true }))];
    if (all.length > 4) {
      all = all.slice(0, 4);
      all[3] = { ...all[3], text: ellipsize(m, all[3].text, { font: 'display', weight: 700, italic: all[3].italic }, s, limitW) };
    }
    chosen = { size: s, lines: all };
  }

  let y = titleTop;
  for (const ln of chosen.lines) {
    const lh = chosen.size * 1.04;
    P.push(textPrim(ln.text, M, y, titleW, lh, {
      font: 'display', weight: 700, italic: ln.italic, size: chosen.size, color: ln.italic ? t.accent : t.ink
    }));
    y += lh;
  }
  const titleEnd = y;

  let leadTop = titleEnd;
  let leadH = 0;
  if (leadBlock) {
    leadTop = titleEnd + 42;
    leadH = leadBlock.height;
    P.push(...shift(leadBlock.prims, 0, leadTop));
  }

  if (hasBadge) {
    const cx = 884;
    const r = 104;
    const preferred = leadBlock ? leadTop + leadH / 2 : titleEnd + 42 + r;
    const cy = Math.min(Math.max(preferred, titleEnd + 42 + r), 1110 - r);
    P.push(circle(cx, cy, r, { fill: t.accent }));
    P.push(circle(cx, cy, r + 11, { stroke: t.accent, strokeWidth: 2 }));
    const badgeBlock = fitBlock(m, badge, {
      x: cx - 82, w: 164, font: 'mono', weight: 700, maxSize: 21, minSize: 14, maxLines: 3,
      lineHeight: 1.4, align: 'center', spacing: 1.2, color: t.sealInk, reserve: 0.96
    });
    P.push(...shift(badgeBlock.prims, 0, cy - badgeBlock.height / 2));
  }

  P.push(rect(0, 1160, W, 190, t.band));
  if (footer) {
    const fb = fitBlock(m, footer, { x: M, w: 700, font: 'display', weight: 700, maxSize: 54, minSize: 30, maxLines: 2, lineHeight: 1.12, color: t.bandInk });
    P.push(...shift(fb.prims, 0, 1160 + (190 - fb.height) / 2));
  }
  const mx = 946;
  const my = 1255;
  P.push(circle(mx, my, 78, { stroke: t.bandAccent, strokeWidth: 3 }));
  P.push(circle(mx, my, 56, { stroke: t.bandAccent, strokeWidth: 2 }));
  P.push(rect(mx - 20, my - 20, 40, 40, t.bandAccent, { rotate: 45 }));

  return {
    id: 'poster',
    pageKind: 'poster',
    pageLabel: 'Poster',
    width: W,
    height: H,
    background: t.bg,
    prims: P,
    notes: '',
    title: title || accent || project.name
  };
}

/* ---------- Infographic (1080 × 1620) ---------- */

function buildInfographicScene(project, t, m) {
  const W = 1080;
  const H = 1620;
  const M = 84;
  const R = W - M;
  const d = project.infographic;
  const P = [];
  P.push(...cropMarks(W, H, t.crop));

  const kicker = oneLine(d.kicker).toUpperCase();
  if (kicker) {
    const k = fitLine(m, kicker, { font: 'mono', weight: 700, maxSize: 22, minSize: 14, maxWidth: R - M - 240, spacing: 1.6 });
    P.push(textPrim(k.text, M, 78, R - M - 240, k.size * 1.25, { font: 'mono', weight: 700, size: k.size, color: t.accent, spacing: 1.6 }));
  }
  P.push(textPrim('INFOGRAPHIC / 2:3', R - 360, 78, 360, 24, { font: 'mono', weight: 400, size: 18, color: t.muted, align: 'right', spacing: 1.3 }));
  P.push(line(M, 126, R, 126, t.ink, 2));

  const tb = fitBlock(m, d.title, { x: M, w: R - M, font: 'display', weight: 700, maxSize: 98, minSize: 56, maxLines: 3, lineHeight: 1.06, color: t.ink });
  let y = 168;
  P.push(...shift(tb.prims, 0, y));
  y += tb.height;
  if (clampText(d.lead || '')) {
    const lb = fitBlock(m, d.lead, { x: M, w: 860, font: 'sans', weight: 400, maxSize: 31, minSize: 23, maxLines: 3, lineHeight: 1.5, color: t.body });
    y += 26;
    P.push(...shift(lb.prims, 0, y));
    y += lb.height;
  }

  const stats = d.stats.slice(0, COUNTS.infoStatsMax);
  const n = stats.length;
  const statsBottom = 1382;
  const preferredTop = y + 58;
  let rowH = Math.min(300, Math.floor((statsBottom - preferredTop) / n));
  rowH = Math.max(112, rowH);
  const statsTop = statsBottom - rowH * n;

  for (let i = 0; i < n; i += 1) {
    const s = stats[i];
    const top = statsTop + i * rowH;
    P.push(line(M, top, R, top, i === 0 ? t.ink : t.rule, i === 0 ? 2 : 1));
    P.push(textPrim(String(i + 1).padStart(2, '0'), M, top + 12, 64, 24, { font: 'mono', weight: 600, size: 18, color: t.muted, spacing: 1.2 }));

    const valTop = top + 32;
    const valAvailH = rowH - 38;
    let v = fitLine(m, s.value, { font: 'display', weight: 700, maxSize: 92, minSize: 38, maxWidth: 280, reserve: 0.95 });
    if (v.size * 1.08 > valAvailH) {
      v = fitLine(m, s.value, { font: 'display', weight: 700, maxSize: Math.max(34, Math.floor(valAvailH / 1.08)), minSize: 34, maxWidth: 280, reserve: 0.95 });
    }
    P.push(textPrim(v.text, M, valTop + (valAvailH - v.size * 1.08) / 2, 296, v.size * 1.08, { font: 'display', weight: 700, size: v.size, color: t.accent }));

    const label = fitBlock(m, oneLine(s.label).toUpperCase(), {
      x: 420, w: 560, font: 'sans', weight: 700, maxSize: 26, minSize: 18, maxLines: 2,
      lineHeight: 1.18, color: t.ink, spacing: 0.6, maxHeight: rowH - 18 - 10 - 54
    });
    let note = null;
    if (oneLine(s.note)) {
      note = fitBlock(m, s.note, {
        x: 420, w: 560, font: 'sans', weight: 400, maxSize: 25, minSize: 18, maxLines: 2,
        lineHeight: 1.42, color: t.muted, maxHeight: rowH - 18 - 10 - label.height
      });
    }
    const stackH = label.height + (note ? 10 + note.height : 0);
    const stackTop = top + (rowH - stackH) / 2;
    P.push(...shift(label.prims, 0, stackTop));
    if (note) P.push(...shift(note.prims, 0, stackTop + label.height + 10));
  }
  P.push(line(M, statsBottom, R, statsBottom, t.ink, 2));

  P.push(line(M, 1424, R, 1424, t.rule, 1));
  if (clampText(d.footer || '')) {
    const fb = fitBlock(m, d.footer, { x: M, w: 800, font: 'sans', weight: 500, maxSize: 21, minSize: 15, maxLines: 2, lineHeight: 1.45, color: t.muted });
    P.push(...shift(fb.prims, 0, 1448));
  }
  const mx = 950;
  const my = 1484;
  P.push(circle(mx, my, 30, { stroke: t.accent, strokeWidth: 2 }));
  P.push(rect(mx - 15, my - 15, 30, 30, t.accent, { rotate: 45 }));

  return {
    id: 'infographic',
    pageKind: 'infographic',
    pageLabel: 'Infographic',
    width: W,
    height: H,
    background: t.bg,
    prims: P,
    notes: '',
    title: oneLine(d.title) || project.name
  };
}

/* ---------- Slides (1920 × 1080) ---------- */

const pad2 = (n) => String(n).padStart(2, '0');

function slideMeta(label, index, total) {
  return `${label} · ${pad2(index + 1)} / ${pad2(total)}`;
}

function slideHeader(P, t, m, kicker, meta) {
  P.push(rect(120, 93, 42, 4, t.accent));
  const k = oneLine(kicker).toUpperCase();
  if (k) {
    const kl = fitLine(m, k, { font: 'mono', weight: 700, maxSize: 22, minSize: 14, maxWidth: 1020, spacing: 1.8 });
    P.push(textPrim(kl.text, 178, 82, 1020, kl.size * 1.25, { font: 'mono', weight: 700, size: kl.size, color: t.accent, spacing: 1.8 }));
  }
  P.push(textPrim(meta, 1180, 82, 620, 24, { font: 'mono', weight: 400, size: 19, color: t.muted, align: 'right', spacing: 1.4 }));
  P.push(line(120, 134, 1800, 134, t.rule, 2));
}

function pushStyledTitle(P, m, { title, accent, x, w, align, startY, maxLines, maxSize, minSize, maxBottom, extraSpace, ink, accentColor, limitW }) {
  const limit = limitW || w * 0.95;
  let chosen = null;
  for (let s = maxSize; s >= minSize; ) {
    const lt = title ? wrapRaw(m, title, { font: 'display', weight: 700, size: s }, limit) : [];
    const la = accent ? wrapRaw(m, accent, { font: 'display', weight: 700, italic: true, size: s }, limit) : [];
    const total = lt.length + la.length;
    const h = total * s * 1.04;
    if (total <= maxLines && startY + h + extraSpace <= maxBottom) {
      chosen = { size: s, lines: [...lt.map((text) => ({ text, italic: false })), ...la.map((text) => ({ text, italic: true }))] };
      break;
    }
    s -= s > 100 ? 4 : s > 70 ? 2 : 1;
  }
  if (!chosen) {
    const s = minSize;
    const lt = title ? wrapRaw(m, title, { font: 'display', weight: 700, size: s }, limit) : [];
    const la = accent ? wrapRaw(m, accent, { font: 'display', weight: 700, italic: true, size: s }, limit) : [];
    let all = [...lt.map((text) => ({ text, italic: false })), ...la.map((text) => ({ text, italic: true }))];
    if (all.length > maxLines) {
      all = all.slice(0, maxLines);
      all[maxLines - 1] = { ...all[maxLines - 1], text: ellipsize(m, all[maxLines - 1].text, { font: 'display', weight: 700, italic: all[maxLines - 1].italic }, s, limit) };
    }
    chosen = { size: s, lines: all };
  }
  let y = startY;
  for (const ln of chosen.lines) {
    const lh = chosen.size * 1.04;
    P.push(textPrim(ln.text, x, y, w, lh, { font: 'display', weight: 700, italic: ln.italic, size: chosen.size, color: ln.italic ? accentColor : ink, align }));
    y += lh;
  }
  return y;
}

function buildCoverSlide(slide, index, total, t, m) {
  const P = [];
  P.push(...cropMarks(1920, 1080, t.coverCrop, { inset: 44, len: 34, width: 2 }));
  const cx = 1520;
  const cy = 540;
  P.push(circle(cx, cy, 300, { stroke: t.coverRule, strokeWidth: 3 }));
  P.push(circle(cx, cy, 232, { stroke: t.coverRule, strokeWidth: 2 }));
  P.push(rect(cx - 54, cy - 54, 108, 108, t.coverAccent, { rotate: 45 }));
  P.push(circle(cx, cy - 300, 16, { fill: t.coverAccent }));

  P.push(line(120, 128, 174, 128, t.coverAccent, 4));
  const k = oneLine(slide.kicker).toUpperCase();
  if (k) {
    const kl = fitLine(m, k, { font: 'mono', weight: 700, maxSize: 24, minSize: 14, maxWidth: 1060, spacing: 1.8 });
    P.push(textPrim(kl.text, 120, 148, 1080, kl.size * 1.25, { font: 'mono', weight: 700, size: kl.size, color: t.coverAccent, spacing: 1.8 }));
  }

  const title = oneLine(slide.title);
  const accent = oneLine(slide.accent);
  const body = clampText(slide.body == null ? '' : slide.body, 100000);
  const footer = oneLine(slide.footer);
  let bodyBlock = null;
  if (body) {
    bodyBlock = fitBlock(m, body, { x: 120, w: 960, font: 'sans', weight: 400, maxSize: 33, minSize: 24, maxLines: 3, lineHeight: 1.5, color: t.coverMuted });
  }
  const extraSpace = bodyBlock ? 40 + bodyBlock.height : 0;
  const endY = pushStyledTitle(P, m, {
    title, accent, x: 120, w: 1100, align: 'left', startY: 240, maxLines: 4, maxSize: 144, minSize: 58,
    maxBottom: 900, extraSpace, ink: t.coverInk, accentColor: t.coverAccent, limitW: 1100 * 0.95
  });
  if (bodyBlock) P.push(...shift(bodyBlock.prims, 0, endY + 40));

  P.push(line(120, 936, 210, 936, t.coverAccent, 4));
  if (footer) {
    const fl = fitLine(m, footer, { font: 'mono', weight: 500, maxSize: 20, minSize: 14, maxWidth: 1060, spacing: 1.4 });
    P.push(textPrim(fl.text, 120, 954, 1120, fl.size * 1.3, { font: 'mono', weight: 500, size: fl.size, color: t.coverMuted, spacing: 1.4 }));
  }
  P.push(textPrim(`${pad2(index + 1)} / ${pad2(total)}`, 1460, 954, 340, 26, { font: 'mono', weight: 500, size: 20, color: t.coverMuted, align: 'right', spacing: 1.4 }));

  return { background: t.coverBg, prims: P };
}

function buildPointsSlide(slide, index, total, t, m) {
  const P = [];
  slideHeader(P, t, m, slide.kicker, slideMeta('NỘI DUNG', index, total));
  const tb = fitBlock(m, slide.title, { x: 120, w: 1680, font: 'display', weight: 700, maxSize: 82, minSize: 48, maxLines: 2, lineHeight: 1.08, color: t.ink });
  let y = 170;
  P.push(...shift(tb.prims, 0, y));
  y += tb.height + 44;

  const pts = slide.points.slice(0, COUNTS.pointsMax);
  const n = pts.length;
  const bottom = 988;
  let rowH = Math.floor((bottom - y) / n);
  rowH = Math.min(190, Math.max(112, rowH));

  for (let i = 0; i < n; i += 1) {
    const top = y + i * rowH;
    P.push(line(120, top, 1800, top, i === 0 ? t.ink : t.rule, i === 0 ? 2 : 1));
    P.push(textPrim(pad2(i + 1), 120, top + (rowH - 54) / 2, 90, 54, { font: 'display', weight: 600, italic: true, size: 46, color: t.accent }));
    const pt = fitBlock(m, pts[i].title, { x: 236, w: 620, font: 'sans', weight: 700, maxSize: 32, minSize: 22, maxLines: 2, lineHeight: 1.2, color: t.ink, maxHeight: rowH - 14 });
    P.push(...shift(pt.prims, 0, top + (rowH - pt.height) / 2));
    const px = fitBlock(m, pts[i].text, { x: 920, w: 880, font: 'sans', weight: 400, maxSize: 25, minSize: 19, maxLines: 2, lineHeight: 1.4, color: t.muted, maxHeight: rowH - 14 });
    P.push(...shift(px.prims, 0, top + (rowH - px.height) / 2));
  }
  P.push(line(120, y + n * rowH, 1800, y + n * rowH, t.rule, 1));
  return { background: t.bg, prims: P };
}

function buildStatsSlide(slide, index, total, t, m) {
  const P = [];
  slideHeader(P, t, m, slide.kicker, slideMeta('SỐ LIỆU', index, total));
  const tb = fitBlock(m, slide.title, { x: 120, w: 1680, font: 'display', weight: 700, maxSize: 82, minSize: 48, maxLines: 2, lineHeight: 1.08, color: t.ink });
  let y = 170;
  P.push(...shift(tb.prims, 0, y));
  y += tb.height + 58;

  const stats = slide.stats.slice(0, COUNTS.slideStatsMax);
  const n = stats.length;
  const gap = 56;
  const colW = (1680 - gap * (n - 1)) / n;
  const statsBottom = 862;
  for (let i = 0; i < n; i += 1) {
    const x = 120 + i * (colW + gap);
    const s = stats[i];
    const v = fitLine(m, s.value, { font: 'display', weight: 700, maxSize: 150, minSize: 58, maxWidth: colW, reserve: 0.93 });
    P.push(textPrim(v.text, x, y, colW, v.size * 1.05, { font: 'display', weight: 700, size: v.size, color: t.accent }));
    let yy = y + v.size * 1.05 + 26;
    const lab = fitBlock(m, oneLine(s.label).toUpperCase(), { x, w: colW, font: 'sans', weight: 700, maxSize: 28, minSize: 19, maxLines: 2, lineHeight: 1.22, color: t.ink, spacing: 0.8 });
    P.push(...shift(lab.prims, 0, yy));
    yy += lab.height;
    if (oneLine(s.note)) {
      yy += 14;
      const nt = fitBlock(m, s.note, { x, w: colW - 16, font: 'sans', weight: 400, maxSize: 25, minSize: 19, maxLines: 2, lineHeight: 1.42, color: t.muted });
      P.push(...shift(nt.prims, 0, yy));
    }
  }
  for (let i = 1; i < n; i += 1) {
    const sx = 120 + i * (colW + gap) - gap / 2;
    P.push(line(sx, y + 6, sx, statsBottom, t.rule, 1));
  }
  if (clampText(slide.body || '')) {
    P.push(line(120, 902, 1800, 902, t.rule, 1));
    const sb = fitBlock(m, slide.body, { x: 120, w: 1680, font: 'sans', weight: 400, maxSize: 22, minSize: 17, maxLines: 2, lineHeight: 1.45, color: t.muted });
    P.push(...shift(sb.prims, 0, 922));
  }
  return { background: t.bg, prims: P };
}

function buildQuoteSlide(slide, index, total, t, m) {
  const P = [];
  P.push(...cropMarks(1920, 1080, t.coverCrop, { inset: 44, len: 34, width: 2 }));
  slideHeader(P, { accent: t.coverAccent, muted: t.coverMuted, rule: t.coverRule }, m, slide.kicker, slideMeta('TRÍCH DẪN', index, total));
  P.push(textPrim('“', 110, 150, 300, 204, { font: 'display', weight: 700, size: 170, color: t.coverAccent }));

  const qb = fitBlock(m, slide.title, {
    x: 120, w: 1600, font: 'display', weight: 600, italic: true, maxSize: 102, minSize: 48,
    maxLines: 5, lineHeight: 1.22, color: t.coverInk, maxHeight: 512
  });
  let y = 330;
  P.push(...shift(qb.prims, 0, y));
  y += qb.height;
  const by = oneLine(slide.body);
  if (by) {
    P.push(line(120, y + 38, 188, y + 38, t.coverAccent, 4));
    const bb = fitBlock(m, by.toUpperCase(), { x: 120, w: 1400, font: 'sans', weight: 600, maxSize: 27, minSize: 18, maxLines: 2, lineHeight: 1.32, color: t.coverAccent, spacing: 1.2 });
    P.push(...shift(bb.prims, 0, y + 58));
  }
  P.push(textPrim(`${pad2(index + 1)} / ${pad2(total)}`, 1500, 952, 300, 26, { font: 'mono', weight: 500, size: 20, color: t.coverMuted, align: 'right', spacing: 1.4 }));
  return { background: t.coverBg, prims: P };
}

function buildClosingSlide(slide, index, total, t, m) {
  const P = [];
  P.push(...cropMarks(1920, 1080, t.coverCrop, { inset: 44, len: 34, width: 2 }));
  P.push(circle(960, 540, 432, { stroke: t.coverRule, strokeWidth: 2 }));
  P.push(circle(960, 540, 360, { stroke: t.coverRule, strokeWidth: 2 }));
  P.push(rect(122, 78, 20, 20, t.coverAccent, { rotate: 45 }));
  P.push(textPrim(slideMeta(SLIDE_LAYOUTS.closing.meta, index, total), 1380, 74, 420, 26, { font: 'mono', weight: 500, size: 19, color: t.coverMuted, align: 'right', spacing: 1.4 }));

  const k = oneLine(slide.kicker).toUpperCase();
  if (k) {
    const kl = fitLine(m, k, { font: 'mono', weight: 700, maxSize: 22, minSize: 14, maxWidth: 1180, spacing: 1.8 });
    P.push(textPrim(kl.text, 160, 150, 1600, kl.size * 1.25, { font: 'mono', weight: 700, size: kl.size, color: t.coverAccent, align: 'center', spacing: 1.8 }));
  }

  const title = oneLine(slide.title);
  const accent = oneLine(slide.accent);
  const body = clampText(slide.body == null ? '' : slide.body, 100000);
  const footer = oneLine(slide.footer);
  let bodyBlock = null;
  if (body) {
    bodyBlock = fitBlock(m, body, { x: 350, w: 1220, font: 'sans', weight: 400, maxSize: 30, minSize: 22, maxLines: 3, lineHeight: 1.5, color: t.coverMuted, align: 'center' });
  }
  const extraSpace = bodyBlock ? 38 + bodyBlock.height : 0;
  const endY = pushStyledTitle(P, m, {
    title, accent, x: 140, w: 1640, align: 'center', startY: 232, maxLines: 3, maxSize: 136, minSize: 58,
    maxBottom: 850, extraSpace, ink: t.coverInk, accentColor: t.coverAccent, limitW: 1640 * 0.95
  });
  if (bodyBlock) P.push(...shift(bodyBlock.prims, 0, endY + 38));

  P.push(line(930, 920, 990, 920, t.coverAccent, 3));
  if (footer) {
    const fl = fitLine(m, footer, { font: 'mono', weight: 500, maxSize: 20, minSize: 14, maxWidth: 1400, spacing: 1.4 });
    P.push(textPrim(fl.text, 160, 940, 1600, fl.size * 1.3, { font: 'mono', weight: 500, size: fl.size, color: t.coverMuted, align: 'center', spacing: 1.4 }));
  }
  return { background: t.coverBg, prims: P };
}

function buildSlideScene(project, index, m) {
  const deck = project.slides.slides;
  const safeIndex = Math.max(0, Math.min(index, deck.length - 1));
  const slide = deck[safeIndex];
  const t = PALETTES[project.theme] || PALETTES.paper;
  const total = deck.length;
  let built;
  switch (slide.layout) {
    case 'cover': built = buildCoverSlide(slide, safeIndex, total, t, m); break;
    case 'stats': built = buildStatsSlide(slide, safeIndex, total, t, m); break;
    case 'quote': built = buildQuoteSlide(slide, safeIndex, total, t, m); break;
    case 'closing': built = buildClosingSlide(slide, safeIndex, total, t, m); break;
    case 'points':
    default: built = buildPointsSlide(slide, safeIndex, total, t, m); break;
  }
  const layoutInfo = SLIDE_LAYOUTS[slide.layout] || SLIDE_LAYOUTS.points;
  return {
    id: `slide-${safeIndex}`,
    pageKind: 'slides',
    layout: slide.layout,
    slideId: slide.id,
    pageLabel: `Slide ${safeIndex + 1} · ${layoutInfo.label}`,
    width: 1920,
    height: 1080,
    background: built.background,
    prims: built.prims,
    notes: slide.notes || '',
    title: oneLine(slide.title) || project.name
  };
}

/* ---------- API công khai ---------- */

export function buildScene(project, pageIndex = 0, measurer) {
  const t = PALETTES[project.theme] || PALETTES.paper;
  if (project.type === 'infographic') return buildInfographicScene(project, t, measurer);
  if (project.type === 'slides') return buildSlideScene(project, pageIndex, measurer);
  return buildPosterScene(project, t, measurer);
}

export function describeScene(scene) {
  const parts = [];
  for (const p of scene.prims) {
    if (p.type === 'text' && p.text && p.text.trim()) parts.push(p.text.trim());
  }
  const text = `${scene.pageLabel}: ${parts.join(' · ')}`;
  return text.length > 520 ? `${text.slice(0, 517)}…` : text;
}

export function sceneSize(project) {
  return TYPE_META[project.type] ? TYPE_META[project.type].px.slice() : [1080, 1350];
}
