/* OOXML PresentationML animation engine (thuần JS, không phụ thuộc gói ngoài).
   - Dựng / chèn <p:transition> + <p:timing> đúng thứ tự schema con của <p:sld>.
   - Phân tích file .pptx thật: ZIP → slide XML → shape index → timing/bldLst/transition.
   - Trích "animation plan" kèm fingerprint shape và patch lại lên PPTX khác
     (ví dụ bản export từ Canva MCP đã bị mất animation OOXML).
   Cấu trúc XML bám theo mẫu PowerPoint/LibreOffice đã kiểm chứng trong
   presentation-engine/pptx_animations.py của dự án AI Graphic Studio. */
import {
  readZip, writeZip, setEntryData, parseXml, elementChildren, child, childrenLocal,
  descendants, firstDescendant, textOf, lookupNs, prefixForNs, attrNs, escapeXmlAttr
} from './ooxml.mjs';

export const NS_P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
export const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
export const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
export const NS_P14 = 'http://schemas.microsoft.com/office/powerpoint/2010/main';
export const NS_P159 = 'http://schemas.microsoft.com/office/powerpoint/2015/09/main';

export const PLAN_SCHEMA = 'ai-graphic-studio.canva-ooxml-plan/1';

export class AnimationPlanError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AnimationPlanError';
  }
}

/* ========================================================================== */
/* Catalog hiệu ứng / transition                                              */
/* ========================================================================== */

export const EFFECTS = {
  appear: { presetId: 1, presetClass: 'entr', defaultDuration: 1, subtypes: { default: 0 } },
  fade: { presetId: 10, presetClass: 'entr', defaultDuration: 500, subtypes: { default: 0 } },
  wipe: { presetId: 22, presetClass: 'entr', defaultDuration: 500, subtypes: { up: 1, right: 2, down: 4, left: 8 } },
  'fly-in': { presetId: 2, presetClass: 'entr', defaultDuration: 500, subtypes: { top: 1, right: 2, bottom: 4, left: 8 } },
  grow: { presetId: 6, presetClass: 'emph', defaultDuration: 500, subtypes: { default: 0 } },
  'fill-color': { presetId: 1, presetClass: 'emph', defaultDuration: 500, subtypes: { default: 2 } },
  'fade-out': { presetId: 10, presetClass: 'exit', defaultDuration: 500, subtypes: { default: 0 } },
  disappear: { presetId: 1, presetClass: 'exit', defaultDuration: 1, subtypes: { default: 0 } },
  'motion-path': { presetId: 0, presetClass: 'path', defaultDuration: 1000, subtypes: { default: 0 } }
};

export const PRESET_MAP = Object.fromEntries(
  Object.entries(EFFECTS).map(([name, spec]) => [`${spec.presetClass}:${spec.presetId}`, name])
);

export const ALLOWED_PRESET_CLASSES = new Set(['entr', 'exit', 'emph', 'path', 'verb', 'mediaCall']);
export const ALLOWED_NODE_TYPES = new Set([
  'clickEffect', 'withEffect', 'afterEffect', 'mainSeq', 'interactiveSeq',
  'clickParagraph', 'withGroup', 'afterGroup', 'tmRoot'
]);
export const NODE_TYPE_ALIASES = {
  click: 'click', 'on-click': 'click', onclick: 'click',
  with: 'with', 'with-previous': 'with', withprevious: 'with',
  after: 'after', 'after-previous': 'after', afterprevious: 'after',
  auto: 'auto', automatic: 'auto'
};

export const TRANSITIONS = {
  fade: { child: 'fade', attrs: {} },
  cut: { child: 'cut', attrs: {} },
  dissolve: { child: 'dissolve', attrs: {} },
  zoom: { child: 'zoom', attrs: { dir: ['out', 'in'] }, defaults: { dir: 'out' } },
  split: { child: 'split', attrs: { orient: ['horz', 'vert'], dir: ['out', 'in'] }, defaults: { orient: 'horz', dir: 'out' } },
  push: { child: 'push', attrs: { dir: ['l', 'u', 'r', 'd'] }, defaults: { dir: 'l' } },
  wipe: { child: 'wipe', attrs: { dir: ['l', 'u', 'r', 'd'] }, defaults: { dir: 'l' } }
};
export const TRANSITION_SPEEDS = new Set(['slow', 'med', 'fast']);

export const SLD_CHILD_ORDER = { cSld: 0, clrMapOvr: 1, transition: 2, timing: 3, extLst: 4 };
export const TIMING_CHILD_ORDER = { tnLst: 0, bldLst: 1, extLst: 2 };
export const DEFAULT_DIRECTION = { wipe: 'up', 'fly-in': 'bottom' };

export function effectLabel(presetClass, presetId) {
  return PRESET_MAP[`${presetClass}:${Number(presetId)}`] || `${presetClass}:${presetId}`;
}

/* ========================================================================== */
/* XML builders                                                               */
/* ========================================================================== */

const a = escapeXmlAttr;
const OOXML_PREFIX = 'p';

function tgtXml(parentPrefix, spid) {
  const el = parentPrefix;
  return `<${el}:tgtEl><${el}:spTgt spid="${a(spid)}"/></${el}:tgtEl>`;
}

function idGen() {
  let n = 0;
  return () => String((n += 1));
}

function setXml(pfx, ids, spid, attr, val, dur = 1, delay = 0) {
  return `<${pfx}:set><${pfx}:cBhvr><${pfx}:cTn id="${ids()}" dur="${dur}" fill="hold"><${pfx}:stCondLst><${pfx}:cond delay="${delay}"/></${pfx}:stCondLst></${pfx}:cTn>${tgtXml(pfx, spid)}<${pfx}:attrNameLst><${pfx}:attrName>${escapeXmlBody(attr)}</${pfx}:attrName></${pfx}:attrNameLst></${pfx}:cBhvr><${pfx}:to><${pfx}:strVal val="${a(val)}"/></${pfx}:to></${pfx}:set>`;
}

function visibilityXml(pfx, ids, spid, visible, dur = 1, delay = 0) {
  return setXml(pfx, ids, spid, 'style.visibility', visible ? 'visible' : 'hidden', dur, delay);
}

function animEffectXml(pfx, ids, spid, transition, filter, dur) {
  return `<${pfx}:animEffect transition="${a(transition)}" filter="${a(filter)}"><${pfx}:cBhvr><${pfx}:cTn id="${ids()}" dur="${dur}"/>${tgtXml(pfx, spid)}</${pfx}:cBhvr></${pfx}:animEffect>`;
}

function animValueXml(pfx, ids, spid, attr, v0, v1, dur) {
  return `<${pfx}:anim calcmode="lin" valueType="num"><${pfx}:cBhvr additive="base"><${pfx}:cTn id="${ids()}" dur="${dur}" fill="hold"/>${tgtXml(pfx, spid)}<${pfx}:attrNameLst><${pfx}:attrName>${attr}</${pfx}:attrName></${pfx}:attrNameLst></${pfx}:cBhvr><${pfx}:tavLst><${pfx}:tav tm="0"><${pfx}:val><${pfx}:strVal val="${a(v0)}"/></${pfx}:val></${pfx}:tav><${pfx}:tav tm="100000"><${pfx}:val><${pfx}:strVal val="${a(v1)}"/></${pfx}:val></${pfx}:tav></${pfx}:tavLst></${pfx}:anim>`;
}

function animScaleXml(pfx, ids, spid, dur, pctX, pctY, autoRev = true) {
  return `<${pfx}:animScale><${pfx}:cBhvr><${pfx}:cTn id="${ids()}" dur="${dur}" fill="hold"${autoRev ? ' autoRev="1"' : ''}/>${tgtXml(pfx, spid)}</${pfx}:cBhvr><${pfx}:by x="${Math.round(pctX * 1000)}" y="${Math.round(pctY * 1000)}"/></${pfx}:animScale>`;
}

function escapeXmlBody(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function hexToPctRgb(color) {
  let h = String(color).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new AnimationPlanError(`màu fill-color không hợp lệ: ${JSON.stringify(color)}`);
  return [0, 2, 4].map((i) => Math.round((Number.parseInt(h.slice(i, i + 2), 16) / 255) * 100000));
}

function pctRgbToHex(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round((Number(v) / 100000) * 255))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function animColorXml(pfx, ids, spid, dur, color) {
  const [r, g, b] = hexToPctRgb(color);
  let out = `<${pfx}:animClr clrSpc="rgb" dir="cw"><${pfx}:cBhvr><${pfx}:cTn id="${ids()}" dur="${dur}" fill="hold"/>${tgtXml(pfx, spid)}<${pfx}:attrNameLst><${pfx}:attrName>fillcolor</${pfx}:attrName></${pfx}:attrNameLst></${pfx}:cBhvr><${pfx}:by><${pfx}:rgb r="${r}" g="${g}" b="${b}"/></${pfx}:by></${pfx}:animClr>`;
  for (const [attr, val] of [['fill.type', 'solid'], ['fill.on', 'true']]) {
    out += `<${pfx}:set><${pfx}:cBhvr><${pfx}:cTn id="${ids()}" dur="${dur}" fill="hold"/>${tgtXml(pfx, spid)}<${pfx}:attrNameLst><${pfx}:attrName>${attr}</${pfx}:attrName></${pfx}:attrNameLst></${pfx}:cBhvr><${pfx}:to><${pfx}:strVal val="${val}"/></${pfx}:to></${pfx}:set>`;
  }
  return out;
}

function motionPathSpec(opts) {
  let path = opts.path != null ? String(opts.path).trim() : '';
  if (!path) {
    if (opts.path != null) throw new AnimationPlanError('motion-path: path rỗng');
    const dx = Number(opts.dx ?? 0.1);
    const dy = Number(opts.dy ?? 0.0);
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) throw new AnimationPlanError('motion-path: dx/dy phải là số');
    path = `M 0 0 L ${dx.toFixed(5)} ${dy.toFixed(5)} ` + (opts.close ? 'Z ' : 'E');
  } else if (!/[EZz]$/.test(path)) {
    path += ' E';
  }
  const nPoints = Math.floor((path.match(/-?\d+(?:\.\d+)?/g) || []).length / 2);
  let pts = opts.ptsTypes || 'A'.repeat(Math.max(nPoints, 2));
  if (pts.length !== nPoints) pts = 'A'.repeat(Math.max(nPoints, 2));
  return { path, ptsTypes: pts };
}

function animMotionXml(pfx, ids, spid, dur, path, ptsTypes) {
  return `<${pfx}:animMotion origin="layout" path="${a(path)}" pathEditMode="relative" ptsTypes="${a(ptsTypes)}"><${pfx}:cBhvr><${pfx}:cTn id="${ids()}" dur="${dur}" fill="hold"/>${tgtXml(pfx, spid)}<${pfx}:attrNameLst><${pfx}:attrName>ppt_x</${pfx}:attrName><${pfx}:attrName>ppt_y</${pfx}:attrName></${pfx}:attrNameLst></${pfx}:cBhvr></${pfx}:animMotion>`;
}

function flyPairs(direction) {
  const dx = '#ppt_x';
  const dy = '#ppt_y';
  if (direction === 'bottom') return [['ppt_x', dx, dx], ['ppt_y', '1+#ppt_h/2', dy]];
  if (direction === 'top') return [['ppt_x', dx, dx], ['ppt_y', '0-#ppt_h/2', dy]];
  if (direction === 'left') return [['ppt_x', '0-#ppt_w/2', dx], ['ppt_y', dy, dy]];
  if (direction === 'right') return [['ppt_x', '1+#ppt_w/2', dx], ['ppt_y', dy, dy]];
  throw new AnimationPlanError(`fly-in: direction không hợp lệ ${JSON.stringify(direction)}`);
}

function buildEffectXml(pfx, ids, ef) {
  const spec = EFFECTS[ef.effect];
  const spid = ef.spid;
  const dur = ef.durationMs;
  let attrs = `id="${ids()}" presetID="${spec.presetId}" presetClass="${spec.presetClass}" presetSubtype="${ef.subtype}" fill="hold" grpId="0" nodeType="${ef.nodeType}"`;
  if (ef.accel != null) attrs += ` accel="${Math.trunc(ef.accel)}"`;
  if (ef.decel != null) attrs += ` decel="${Math.trunc(ef.decel)}"`;
  if (ef.effect === 'motion-path') {
    if (ef.accel == null) attrs += ' accel="50000"';
    if (ef.decel == null) attrs += ' decel="50000"';
  }
  let body = '';
  switch (ef.effect) {
    case 'appear':
      body = visibilityXml(pfx, ids, spid, true);
      break;
    case 'fade':
      body = visibilityXml(pfx, ids, spid, true) + animEffectXml(pfx, ids, spid, 'in', 'fade', dur);
      break;
    case 'wipe':
      body = visibilityXml(pfx, ids, spid, true) + animEffectXml(pfx, ids, spid, 'in', `wipe(${ef.direction})`, dur);
      break;
    case 'fly-in':
      body = visibilityXml(pfx, ids, spid, true);
      for (const [attr, v0, v1] of flyPairs(ef.direction)) body += animValueXml(pfx, ids, spid, attr, v0, v1, dur);
      break;
    case 'grow': {
      const scale = ef.scale ?? 150;
      const sx = ef.scale_x ?? ef.scaleX ?? scale;
      const sy = ef.scale_y ?? ef.scaleY ?? scale;
      body = animScaleXml(pfx, ids, spid, dur, Number(sx), Number(sy), ef.auto_rev ?? true);
      break;
    }
    case 'fill-color':
      body = animColorXml(pfx, ids, spid, dur, ef.color ?? '#B4552F');
      break;
    case 'fade-out':
      body = animEffectXml(pfx, ids, spid, 'out', 'fade', dur) + visibilityXml(pfx, ids, spid, false, 1, dur);
      break;
    case 'disappear':
      body = visibilityXml(pfx, ids, spid, false);
      break;
    case 'motion-path':
      body = animMotionXml(pfx, ids, spid, dur, ef.path, ef.ptsTypes);
      break;
    default:
      throw new AnimationPlanError(`hiệu ứng không hỗ trợ: ${ef.effect}`);
  }
  return `<${pfx}:par><${pfx}:cTn ${attrs}><${pfx}:stCondLst><${pfx}:cond delay="${ef.offsetMs}"/></${pfx}:stCondLst><${pfx}:childTnLst>${body}</${pfx}:childTnLst></${pfx}:cTn></${pfx}:par>`;
}

function buildGroupXml(pfx, ids, group) {
  let conds = `<${pfx}:cond delay="indefinite"/>`;
  if (group.auto) conds += `<${pfx}:cond evt="onBegin" delay="0"><${pfx}:tn val="2"/></${pfx}:cond>`;
  const effects = group.effects.map((ef) => buildEffectXml(pfx, ids, ef)).join('');
  return `<${pfx}:par><${pfx}:cTn id="${ids()}" fill="hold"><${pfx}:stCondLst>${conds}</${pfx}:stCondLst><${pfx}:childTnLst><${pfx}:par><${pfx}:cTn id="${ids()}" fill="hold"><${pfx}:stCondLst><${pfx}:cond delay="0"/></${pfx}:stCondLst><${pfx}:childTnLst>${effects}</${pfx}:childTnLst></${pfx}:cTn></${pfx}:par></${pfx}:childTnLst></${pfx}:cTn></${pfx}:par>`;
}

/** Dựng chuỗi <p:timing>…</p:timing> từ groups/builds đã chuẩn hoá. */
export function buildTimingXml(groups, builds = {}, prefix = OOXML_PREFIX) {
  const ids = idGen();
  let xml = `<${prefix}:timing><${prefix}:tnLst><${prefix}:par><${prefix}:cTn id="${ids()}" dur="indefinite" restart="never" nodeType="tmRoot"><${prefix}:childTnLst><${prefix}:seq concurrent="1" nextAc="seek"><${prefix}:cTn id="${ids()}" dur="indefinite" nodeType="mainSeq"><${prefix}:childTnLst>`;
  for (const g of groups) xml += buildGroupXml(prefix, ids, g);
  xml += `</${prefix}:childTnLst></${prefix}:cTn>`;
  for (const [token, evt] of [['prevCondLst', 'onPrev'], ['nextCondLst', 'onNext']]) {
    xml += `<${prefix}:${token}><${prefix}:cond evt="${evt}" delay="0"><${prefix}:tgtEl><${prefix}:sldTgt/></${prefix}:tgtEl></${prefix}:cond></${prefix}:${token}>`;
  }
  xml += `</${prefix}:seq></${prefix}:childTnLst></${prefix}:cTn></${prefix}:par></${prefix}:tnLst>`;
  const buildEntries = Object.entries(builds || {});
  if (buildEntries.length) {
    xml += `<${prefix}:bldLst>`;
    for (const [spid, b] of buildEntries) {
      if (b.kind === 'graphic') xml += `<${prefix}:bldGraphic spid="${a(spid)}" grpId="0"><${prefix}:bldAsOne/></${prefix}:bldGraphic>`;
      else xml += `<${prefix}:bldP spid="${a(spid)}" grpId="0"${b.animBg ? ' animBg="1"' : ''}/>`;
    }
    xml += `</${prefix}:bldLst>`;
  }
  xml += `</${prefix}:timing>`;
  return xml;
}

/** Dựng chuỗi <p:transition>…</p:transition> hoặc null. */
export function buildTransitionXml(spec, prefix = OOXML_PREFIX) {
  if (!spec) return null;
  if (typeof spec === 'string') spec = { type: spec };
  if (typeof spec !== 'object') throw new AnimationPlanError(`transition phải là object/string, nhận ${typeof spec}`);
  const ttype = spec.type ?? 'fade';
  const info = TRANSITIONS[ttype];
  if (!info) throw new AnimationPlanError(`transition không hỗ trợ ${JSON.stringify(ttype)} (hỗ trợ: ${Object.keys(TRANSITIONS).sort().join(', ')})`);
  const spd = spec.speed ?? spec.spd ?? 'med';
  if (!TRANSITION_SPEEDS.has(spd)) throw new AnimationPlanError(`transition speed không hợp lệ: ${JSON.stringify(spd)}`);
  let attrs = `spd="${a(spd)}"`;
  const advRaw = spec.advance_after_ms ?? spec.advTm;
  if (advRaw != null) {
    const adv = Math.trunc(Number(advRaw));
    if (!Number.isFinite(adv) || adv <= 0) throw new AnimationPlanError('advance_after_ms phải > 0');
    attrs += ` advTm="${adv}"`;
  }
  if (spec.advance_on_click === false) attrs += ' advClick="0"';
  let childAttrs = '';
  for (const [attr, allowed] of Object.entries(info.attrs)) {
    const val = spec[attr] ?? info.defaults?.[attr];
    if (val == null) continue;
    if (!allowed.includes(val)) throw new AnimationPlanError(`transition ${ttype}: ${attr}=${JSON.stringify(val)} không hợp lệ (cho phép ${allowed.join(', ')})`);
    childAttrs += ` ${attr}="${a(val)}"`;
  }
  return `<${prefix}:transition ${attrs}><${prefix}:${info.child}${childAttrs}/></${prefix}:transition>`;
}

/* ========================================================================== */
/* Slide / shape inspection                                                   */
/* ========================================================================== */

function nsOf(el) {
  return lookupNs(el, el.prefix || '');
}

function isNs(el, uri) {
  return nsOf(el) === uri;
}

const SHAPE_TAGS = new Set(['sp', 'pic', 'graphicFrame', 'cxnSp', 'grpSp']);

function normText(value) {
  if (!value) return '';
  return String(value).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}_\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

function shapeNvProps(shapeEl) {
  for (const c of elementChildren(shapeEl)) {
    if (/^nv[A-Za-z]*Pr$/.test(c.local)) return child(c, 'cNvPr');
  }
  return null;
}

function shapeText(shapeEl) {
  const tag = shapeEl.local;
  if (tag === 'sp') {
    const tx = child(shapeEl, 'txBody');
    if (!tx) return '';
    const paras = descendants(tx, 'p').filter((p) => p.local === 'p');
    const parts = paras.map((p) => descendants(p, 't').filter((t) => t.local === 't').map((t) => textOf(t)).join(''));
    if (parts.length) return parts.join('\n');
    return descendants(tx, 't').filter((t) => t.local === 't').map((t) => textOf(t)).join('');
  }
  if (tag === 'graphicFrame') {
    const tbl = firstDescendant(shapeEl, 'tbl');
    if (tbl) {
      const cells = [];
      for (const tc of descendants(tbl, 'tc')) {
        if (tc.local !== 'tc') continue;
        const tx = child(tc, 'txBody');
        if (!tx) continue;
        cells.push(descendants(tx, 't').filter((t) => t.local === 't').map((t) => textOf(t)).join(''));
      }
      return cells.join(' ');
    }
  }
  return '';
}

function shapeKind(shapeEl) {
  const tag = shapeEl.local;
  if (tag === 'pic') return 'pic';
  if (tag === 'graphicFrame') {
    if (firstDescendant(shapeEl, 'chart')) return 'chart';
    if (firstDescendant(shapeEl, 'tbl')) return 'table';
    return 'graphicFrame';
  }
  if (tag === 'sp') return shapeText(shapeEl).trim() ? 'text' : 'shape';
  return tag;
}

function shapeFilled(shapeEl) {
  const spPr = child(shapeEl, 'spPr');
  if (!spPr) return false;
  for (const c of elementChildren(spPr)) {
    if (['solidFill', 'gradFill', 'pattFill', 'blipFill', 'grpFill'].includes(c.local)) return true;
  }
  return false;
}

function shapeBBox(shapeEl, slideW, slideH) {
  const sw = Math.max(1, Number(slideW) || 1);
  const sh = Math.max(1, Number(slideH) || 1);
  let holder = null;
  if (shapeEl.local === 'graphicFrame') {
    holder = child(shapeEl, 'xfrm');
  } else {
    const pr = child(shapeEl, shapeEl.local === 'grpSp' ? 'grpSpPr' : 'spPr');
    holder = pr ? child(pr, 'xfrm') : null;
  }
  const off = holder ? child(holder, 'off') : null;
  const ext = holder ? child(holder, 'ext') : null;
  if (!off || !ext) return [0, 0, 0, 0];
  const num = (el, key) => {
    const n = Number(el.attrs[key] ?? 0);
    return Number.isFinite(n) ? n : 0;
  };
  return [
    Number((num(off, 'x') / sw).toFixed(4)),
    Number((num(off, 'y') / sh).toFixed(4)),
    Number((Math.max(0, num(ext, 'cx')) / sw).toFixed(4)),
    Number((Math.max(0, num(ext, 'cy')) / sh).toFixed(4))
  ];
}

function getSpTree(root) {
  const cSld = child(root, 'cSld');
  return cSld ? child(cSld, 'spTree') : null;
}

/** Gom toàn bộ cNvPr trong spTree (kể cả shape lồng trong group) để kiểm tra id. */
export function buildShapeIndex(spTree) {
  const idName = new Map();
  const idTag = new Map();
  const issues = [];
  if (!spTree) return { idName, idTag, issues: ['thiếu p:spTree'], shapes: [] };
  const shapes = [];
  for (const c of elementChildren(spTree)) {
    if (SHAPE_TAGS.has(c.local)) {
      const nv = shapeNvProps(c);
      if (!nv) continue;
      const rawId = nv.attrs.id;
      const sid = rawId != null && /^\d+$/.test(rawId) ? Number(rawId) : null;
      shapes.push({
        el: c, tag: c.local, spid: sid, name: nv.attrs.name ?? '',
        kind: shapeKind(c), text: shapeText(c), filled: c.local === 'sp' ? shapeFilled(c) : c.local === 'pic'
      });
    }
  }
  for (const cnv of descendants(spTree, 'cNvPr')) {
    if (cnv.local !== 'cNvPr') continue;
    const raw = cnv.attrs.id;
    if (raw == null || !/^\d+$/.test(raw)) {
      issues.push(`cNvPr id không hợp lệ: ${JSON.stringify(raw)}`);
      continue;
    }
    const sid = Number(raw);
    if (idName.has(sid)) issues.push(`trùng shape id ${sid} (${JSON.stringify(idName.get(sid))} / ${JSON.stringify(cnv.attrs.name ?? '')})`);
    idName.set(sid, cnv.attrs.name ?? '');
    const owner = cnv.parent?.parent;
    idTag.set(sid, owner ? owner.local : '?');
  }
  return { idName, idTag, issues, shapes };
}

export function shapeSignatures(shapes, slideW, slideH) {
  const out = [];
  for (const sh of shapes) {
    if (sh.spid == null) continue;
    const rawText = sh.text || '';
    out.push({
      name: sh.name,
      spid: sh.spid,
      kind: sh.kind,
      text_norm: normText(rawText).slice(0, 240),
      text_preview: rawText.trim().replace(/\n/g, ' ').slice(0, 80),
      bbox: shapeBBox(sh.el, slideW, slideH),
      tag: sh.tag,
      filled: sh.filled
    });
  }
  return out;
}

/* ========================================================================== */
/* Analyzer                                                                   */
/* ========================================================================== */

function parseChildList(el) {
  return el ? elementChildren(el) : [];
}

export function analyzeTransitionElement(tr, issues) {
  if (!tr) return null;
  const info = {
    type: null,
    speed: tr.attrs.spd ?? 'med',
    adv_tm: null,
    adv_click: !(tr.attrs.advClick === '0' || tr.attrs.advClick === 'false')
  };
  const kids = elementChildren(tr);
  if (kids.length !== 1) issues.push(`transition phải có đúng 1 hiệu ứng con, thấy ${kids.length}`);
  if (kids.length) {
    const k = kids[0];
    const ttype = k.local;
    info.type = ttype;
    const cfg = TRANSITIONS[ttype];
    if (!cfg) {
      issues.push(`transition type không hỗ trợ/không xác minh: ${ttype}`);
    } else {
      for (const [attr, allowed] of Object.entries(cfg.attrs)) {
        const val = k.attrs[attr];
        if (val != null && !allowed.includes(val)) issues.push(`transition ${ttype}: ${attr}=${JSON.stringify(val)} ngoài enum ${allowed.join(',')}`);
      }
      const extra = Object.keys(k.attrs).filter((name) => !(name in cfg.attrs));
      const filtered = cfg.child === 'fade' || cfg.child === 'cut' ? extra.filter((n) => n !== 'thruBlk') : extra;
      if (filtered.length) issues.push(`transition ${ttype}: thuộc tính lạ ${JSON.stringify(filtered.sort())}`);
    }
  }
  if (!TRANSITION_SPEEDS.has(info.speed)) issues.push(`transition spd không hợp lệ: ${JSON.stringify(info.speed)}`);
  if (tr.attrs.advTm != null) {
    if (!/^\d+$/.test(tr.attrs.advTm) || Number(tr.attrs.advTm) <= 0) issues.push(`transition advTm không hợp lệ: ${JSON.stringify(tr.attrs.advTm)}`);
    else info.adv_tm = tr.attrs.advTm;
  }
  return info;
}

function effectDuration(effectCtn) {
  const behaviors = [];
  let maxDur = 0;
  const list = child(effectCtn, 'childTnLst');
  if (!list) return { duration: 0, behaviors };
  for (const beh of elementChildren(list)) {
    const bname = beh.local;
    const durs = [];
    for (const ctn of descendants(beh, 'cTn')) {
      if (ctn.local !== 'cTn') continue;
      const d = ctn.attrs.dur;
      if (d && /^\d+$/.test(d)) durs.push(Number(d));
    }
    const bdur = durs.length ? Math.max(...durs) : 0;
    maxDur = Math.max(maxDur, bdur);
    const binfo = { type: bname, dur_ms: bdur };
    if (bname === 'animEffect') {
      binfo.transition = beh.attrs.transition ?? null;
      binfo.filter = beh.attrs.filter ?? null;
    } else if (bname === 'anim') {
      binfo.attrs = descendants(beh, 'attrName').filter((x) => x.local === 'attrName').map((x) => textOf(x)).filter(Boolean);
      binfo.tavs = [];
      for (const t of descendants(beh, 'tav')) {
        if (t.local !== 'tav') continue;
        const sv = firstDescendant(t, 'strVal');
        binfo.tavs.push({ tm: t.attrs.tm ?? null, val: sv ? sv.attrs.val ?? null : null });
      }
    } else if (bname === 'animScale') {
      const by = child(beh, 'by');
      binfo.by = by ? { x: by.attrs.x ?? null, y: by.attrs.y ?? null } : null;
      const cb = child(beh, 'cBhvr');
      const ctn = cb ? child(cb, 'cTn') : null;
      binfo.auto_rev = ctn ? ctn.attrs.autoRev === '1' || ctn.attrs.autoRev === 'true' : false;
    } else if (bname === 'animClr') {
      const by = child(beh, 'by');
      const rgb = by ? child(by, 'rgb') : null;
      binfo.by_rgb = rgb ? { r: rgb.attrs.r ?? null, g: rgb.attrs.g ?? null, b: rgb.attrs.b ?? null } : null;
    } else if (bname === 'animMotion') {
      binfo.path = beh.attrs.path ?? null;
      binfo.pts_types = beh.attrs.ptsTypes ?? null;
      binfo.origin = beh.attrs.origin ?? null;
      binfo.path_edit_mode = beh.attrs.pathEditMode ?? null;
    } else if (bname === 'set') {
      const an = firstDescendant(beh, 'attrName');
      const to = firstDescendant(beh, 'strVal');
      binfo.attr = an ? textOf(an) : null;
      binfo.to = to ? to.attrs.val ?? null : null;
    }
    behaviors.push(binfo);
  }
  return { duration: maxDur, behaviors };
}

function analyzeTimingElement(timing, idName, idTag, issues, warnings = []) {
  const info = {
    groups: 0, effects: 0, by_class: {}, by_node: {}, by_effect: {},
    effects_detail: [], builds: [], timeline_ms: 0, auto_groups: 0, clicks: 0, media_nodes: 0
  };
  let lastRank = -1;
  for (const ch of elementChildren(timing)) {
    const rank = TIMING_CHILD_ORDER[ch.local];
    if (rank == null) {
      issues.push(`timing có phần tử con lạ <${ch.local}>`);
      continue;
    }
    if (rank <= lastRank) issues.push(`timing: thứ tự con sai ở <${ch.local}>`);
    lastRank = rank;
  }
  const tn = child(timing, 'tnLst');
  if (!tn) {
    issues.push('timing thiếu tnLst');
    return info;
  }
  const allCtn = descendants(timing, 'cTn').filter((c) => c.local === 'cTn');
  const seenIds = new Map();
  for (const c of allCtn) {
    const cid = c.attrs.id;
    if (cid == null) { issues.push('cTn thiếu id'); continue; }
    if (seenIds.has(cid)) issues.push(`trùng cTn id ${cid}`);
    seenIds.set(cid, (seenIds.get(cid) || 0) + 1);
    const nt = c.attrs.nodeType;
    if (nt != null && !ALLOWED_NODE_TYPES.has(nt)) issues.push(`cTn id ${cid}: nodeType lạ ${JSON.stringify(nt)}`);
    const pc = c.attrs.presetClass;
    if (pc != null && !ALLOWED_PRESET_CLASSES.has(pc)) issues.push(`cTn id ${cid}: presetClass lạ ${JSON.stringify(pc)}`);
    const pid = c.attrs.presetID;
    if (pid != null && !/^-?\d+$/.test(pid)) issues.push(`cTn id ${cid}: presetID không phải số ${JSON.stringify(pid)}`);
  }
  const tnChildren = elementChildren(tn);
  const rootPar = tnChildren.find((c) => c.local === 'par');
  const rootCtn = rootPar ? elementChildren(rootPar).find((c) => c.local === 'cTn' && c.attrs.nodeType === 'tmRoot') : null;
  if (!rootCtn) issues.push('tnLst thiếu par/cTn nodeType=tmRoot');
  const mains = descendants(timing, 'cTn').filter((c) => c.attrs.nodeType === 'mainSeq');
  const mediaNodes = descendants(timing, 'cMediaNode').filter((c) => c.local === 'cMediaNode');
  info.media_nodes = mediaNodes.length;
  if (mains.length !== 1) {
    // Timing chỉ có audio/video (p:audio/p:video → p:cMediaNode) là hợp lệ, không có mainSeq.
    if (mains.length === 0 && mediaNodes.length > 0 && rootCtn) return info;
    issues.push(`cần đúng 1 mainSeq, thấy ${mains.length}`);
    return info;
  }
  const mainChildren = child(mains[0], 'childTnLst');
  const groups = mainChildren ? elementChildren(mainChildren) : [];

  let effIndex = 0;
  groups.forEach((gpar, gi) => {
    const gctn = gpar.local === 'par' ? child(gpar, 'cTn') : null;
    if (gpar.local !== 'par' || !gctn) {
      issues.push(`group #${gi}: cấu trúc lạ`);
      return;
    }
    const conds = descendants(gctn, 'cond').filter((c) => c.parent?.local === 'stCondLst' && c.parent?.parent === gctn);
    const isAuto = conds.some((c) => c.attrs.evt === 'onBegin') || (conds.length > 0 && conds[0].attrs.delay !== 'indefinite' && conds[0].attrs.delay != null);
    if (isAuto) info.auto_groups += 1;
    else info.clicks += 1;

    let effNodes = [];
    const gcl = child(gctn, 'childTnLst');
    if (gcl) {
      for (const p1 of elementChildren(gcl)) {
        if (p1.local !== 'par') continue;
        const c1 = child(p1, 'cTn');
        const l1 = c1 ? child(c1, 'childTnLst') : null;
        if (!l1) continue;
        for (const p2 of elementChildren(l1)) {
          if (p2.local !== 'par') continue;
          const c2 = child(p2, 'cTn');
          if (c2 && c2.attrs.presetClass != null) effNodes.push(c2);
        }
      }
    }
    if (!effNodes.length) issues.push(`group #${gi} (cTn id ${gctn.attrs.id}): không có effect`);
    let span = 0;
    for (const ectn of effNodes) {
      effIndex += 1;
      const pc = ectn.attrs.presetClass;
      const pid = Number.parseInt(ectn.attrs.presetID ?? '0', 10) || 0;
      const nt = ectn.attrs.nodeType;
      if (!ALLOWED_NODE_TYPES.has(nt)) issues.push(`effect cTn id ${ectn.attrs.id}: nodeType lạ ${JSON.stringify(nt)}`);
      const label = effectLabel(pc, pid);
      const scl = child(ectn, 'stCondLst');
      const firstCond = scl ? elementChildren(scl).find((c) => c.local === 'cond') : null;
      const delayRaw = firstCond ? firstCond.attrs.delay : null;
      let delay = 0;
      if (delayRaw != null) {
        if (/^-?\d+$/.test(delayRaw)) delay = Number(delayRaw);
        else issues.push(`effect cTn id ${ectn.attrs.id}: delay không phải số ${JSON.stringify(delayRaw)}`);
      }
      if (delay < 0) issues.push(`effect cTn id ${ectn.attrs.id}: delay âm`);
      const { duration, behaviors: behaviorList } = effectDuration(ectn);
      if (!behaviorList.length) issues.push(`effect cTn id ${ectn.attrs.id} (${label}): không có behavior`);
      const spids = [];
      for (const sp of descendants(ectn, 'spTgt')) {
        if (sp.local !== 'spTgt') continue;
        const v = sp.attrs.spid;
        if (v != null && !spids.includes(v)) spids.push(v);
      }
      if (!spids.length) issues.push(`effect cTn id ${ectn.attrs.id} (${label}): thiếu spTgt`);
      for (const sp of spids) {
        if (!/^\d+$/.test(sp) || !idName.has(Number(sp))) issues.push(`effect cTn id ${ectn.attrs.id} (${label}): spid ${sp} không có trên slide`);
      }
      const targets = spids.filter((sp) => /^\d+$/.test(sp)).map((sp) => idName.get(Number(sp)) ?? `?${sp}`);
      if (['appear', 'fade', 'wipe', 'fly-in'].includes(label)) {
        if (!behaviorList.some((b) => b.type === 'set' && b.attr === 'style.visibility' && b.to === 'visible')) issues.push(`effect ${label} (cTn ${ectn.attrs.id}): thiếu set visibility=visible`);
      }
      if (label === 'fade' && !behaviorList.some((b) => b.type === 'animEffect' && b.filter === 'fade' && b.transition === 'in')) issues.push(`effect fade (cTn ${ectn.attrs.id}): thiếu animEffect fade in`);
      if (label === 'wipe' && !behaviorList.some((b) => b.type === 'animEffect' && String(b.filter || '').startsWith('wipe('))) issues.push(`effect wipe (cTn ${ectn.attrs.id}): thiếu animEffect wipe(...)`);
      if (label === 'fly-in') {
        const attrs = new Set(behaviorList.filter((b) => b.type === 'anim').flatMap((b) => b.attrs || []));
        if (!(attrs.has('ppt_x') && attrs.has('ppt_y'))) issues.push(`effect fly-in (cTn ${ectn.attrs.id}): thiếu anim ppt_x/ppt_y`);
      }
      if (label === 'motion-path' && !behaviorList.some((b) => b.type === 'animMotion')) issues.push(`effect motion-path (cTn ${ectn.attrs.id}): thiếu animMotion`);
      if (label === 'grow' && !behaviorList.some((b) => b.type === 'animScale')) issues.push(`effect grow (cTn ${ectn.attrs.id}): thiếu animScale`);
      if (label === 'fill-color' && !behaviorList.some((b) => b.type === 'animClr')) issues.push(`effect fill-color (cTn ${ectn.attrs.id}): thiếu animClr`);
      if (pc === 'exit' && !behaviorList.some((b) => (b.type === 'animEffect' && b.transition === 'out') || (b.type === 'set' && b.to === 'hidden'))) issues.push(`effect exit (cTn ${ectn.attrs.id}): thiếu dấu hiệu thoát (animEffect out / set hidden)`);

      const detail = {
        n: effIndex, id: ectn.attrs.id, group: gi, node_type: nt,
        preset_class: pc, preset_id: pid, preset_subtype: Number.parseInt(ectn.attrs.presetSubtype ?? '0', 10) || 0,
        effect: label, delay_ms: delay, duration_ms: duration, spids, targets,
        grp_id: ectn.attrs.grpId ?? null, behaviors: behaviorList,
        accel: ectn.attrs.accel ?? null, decel: ectn.attrs.decel ?? null
      };
      info.effects_detail.push(detail);
      info.effects += 1;
      info.by_class[pc] = (info.by_class[pc] || 0) + 1;
      info.by_node[nt] = (info.by_node[nt] || 0) + 1;
      info.by_effect[label] = (info.by_effect[label] || 0) + 1;
      span = Math.max(span, delay + duration);
    }
    info.groups += 1;
    info.timeline_ms += span;
  });

  const bl = child(timing, 'bldLst');
  const bldIds = new Map();
  if (bl) {
    for (const ch of elementChildren(bl)) {
      const bname = ch.local;
      const raw = ch.attrs.spid;
      if (!['bldP', 'bldDgm', 'bldOleChart', 'bldGraphic'].includes(bname)) {
        issues.push(`bldLst: phần tử lạ <${bname}>`);
        continue;
      }
      if (raw == null || !/^\d+$/.test(raw) || !idName.has(Number(raw))) {
        issues.push(`bldLst <${bname}>: spid ${JSON.stringify(raw)} không tồn tại trên slide`);
        continue;
      }
      const sid = Number(raw);
      if (bldIds.has(sid)) issues.push(`bldLst: trùng spid ${sid}`);
      const entry = {
        spid: sid, name: idName.get(sid), tag: bname, grp_id: ch.attrs.grpId ?? null,
        anim_bg: ch.attrs.animBg === '1' || ch.attrs.animBg === 'true', build: ch.attrs.build ?? null
      };
      if (bname === 'bldGraphic') entry.as_one = child(ch, 'bldAsOne') != null;
      bldIds.set(sid, entry);
      info.builds.push(entry);
    }
  }
  const targetsUsed = new Map();
  for (const d of info.effects_detail) {
    for (const sp of d.spids) {
      if (/^\d+$/.test(sp) && !targetsUsed.has(Number(sp))) targetsUsed.set(Number(sp), d);
    }
  }
  for (const [sid, d] of targetsUsed) {
    const tag = idTag.get(sid) ?? '?';
    const entry = bldIds.get(sid);
    if (!entry) {
      // bldLst là tuỳ chọn; một số deck PowerPoint thật bỏ build entry cho shape vẫn hợp lệ khi mở.
      // Ghi cảnh báo thay vì lỗi cứng; vẫn báo lỗi nếu entry có nhưng sai loại/grpId hoặc spid không tồn tại.
      warnings.push(`target spid ${sid} (${idName.get(sid) ?? '?'}, <${tag}>) thiếu trong bldLst (tuỳ chọn theo OOXML)`);
      continue;
    }
    if (tag === 'graphicFrame' && entry.tag !== 'bldGraphic') issues.push(`spid ${sid} là graphicFrame nhưng bldLst dùng ${entry.tag} (cần bldGraphic)`);
    if (tag !== 'graphicFrame' && entry.tag === 'bldGraphic') issues.push(`spid ${sid} là ${tag} nhưng bldLst dùng bldGraphic`);
    if (d.grp_id != null && entry.grp_id !== d.grp_id) issues.push(`spid ${sid}: grpId lệch giữa effect (${d.grp_id}) và bldLst (${entry.grp_id})`);
  }
  return info;
}

/** Phân tích một slide XML (đã parse) — dùng chung cho analyzer & validator. */
export function analyzeSlideRoot(root, slideLabel = '') {
  const issues = [];
  const warnings = [];
  const srep = { slide: null, part: '', transition: null, timing: null, shapes: 0, issues, warnings };
  if (root.local !== 'sld') issues.push(`phần tử gốc <${root.name}> không phải p:sld`);
  if (nsOf(root) !== NS_P) issues.push(`namespace gốc không phải PresentationML: ${JSON.stringify(nsOf(root))}`);
  let last = -1;
  const seen = new Set();
  for (const ch of elementChildren(root)) {
    if (!isNs(ch, NS_P)) continue;
    const ln = ch.local;
    const rank = SLD_CHILD_ORDER[ln];
    if (rank == null) {
      issues.push(`<p:sld> có con lạ <p:${ln}>`);
      continue;
    }
    if (seen.has(ln)) issues.push(`<p:sld> trùng <p:${ln}>`);
    seen.add(ln);
    if (rank <= last) issues.push(`<p:sld>: thứ tự schema sai tại <p:${ln}>`);
    last = rank;
  }
  if (!seen.has('cSld')) issues.push('<p:sld> thiếu cSld');
  const spTree = getSpTree(root);
  const idx = buildShapeIndex(spTree);
  issues.push(...idx.issues);
  srep.shapes = idx.idName.size;
  srep.transition = analyzeTransitionElement(child(root, 'transition'), issues);
  const timing = child(root, 'timing');
  if (timing) srep.timing = analyzeTimingElement(timing, idx.idName, idx.idTag, issues, warnings);
  return { srep, shapeIndex: idx };
}

/* ========================================================================== */
/* Package helpers                                                            */
/* ========================================================================== */

export function resolveRelsTarget(relsName, target) {
  if (target.startsWith('/')) {
    return target.slice(1).split('/').reduce((acc, seg) => {
      if (!seg || seg === '.') return acc;
      if (seg === '..') { acc.pop(); return acc; }
      acc.push(seg);
      return acc;
    }, []).join('/');
  }
  const parts = relsName.split('/');
  const idx = parts.indexOf('_rels');
  const base = idx > 0 ? parts.slice(0, idx) : (idx === 0 ? [] : parts.slice(0, -1));
  const all = [...base, ...target.split('/')];
  const out = [];
  for (const seg of all) {
    if (!seg || seg === '.') continue;
    if (seg === '..') { out.pop(); continue; }
    out.push(seg);
  }
  return out.join('/');
}

function parseRels(entries) {
  const out = new Map();
  for (const e of entries) {
    if (!e.name.toLowerCase().endsWith('.rels')) continue;
    try {
      const root = parseXml(e.data.toString('utf8'));
      const map = new Map();
      for (const rel of elementChildren(root)) {
        if (rel.local !== 'Relationship') continue;
        const id = rel.attrs.Id || '';
        const mode = (rel.attrs.TargetMode || '').toLowerCase();
        map.set(id, { target: rel.attrs.Target || '', mode });
      }
      out.set(e.name, map);
    } catch { /* validator sẽ báo lỗi XML riêng */ }
  }
  return out;
}

/** Lấy danh sách slide theo đúng thứ tự p:sldIdLst (fallback: tên slideN.xml). */
export function listSlideParts(pkg) {
  const { entries, byName, rels } = pkg;
  const presEntry = byName.get('ppt/presentation.xml');
  const presRels = rels.get('ppt/_rels/presentation.xml.rels') || new Map();
  const slides = [];
  let slideW = 9144000;
  let slideH = 6858000;
  if (presEntry) {
    try {
      const pres = parseXml(presEntry.data.toString('utf8'));
      const sz = child(pres, 'sldSz');
      if (sz) {
        slideW = Number(sz.attrs.cx) || slideW;
        slideH = Number(sz.attrs.cy) || slideH;
      }
      const lst = child(pres, 'sldIdLst');
      if (lst) {
        for (const sldId of elementChildren(lst)) {
          if (sldId.local !== 'sldId') continue;
          const rid = attrNs(sldId, NS_R, 'id');
          const rel = rid ? presRels.get(rid) : null;
          if (!rel) continue;
          const part = resolveRelsTarget('ppt/_rels/presentation.xml.rels', rel.target);
          const entry = byName.get(part);
          if (entry) slides.push(entry);
        }
      }
    } catch { /* fallback bên dưới */ }
  }
  if (!slides.length) {
    const names = entries.map((e) => e.name).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
      .sort((x, y) => Number(x.match(/(\d+)\.xml$/)[1]) - Number(y.match(/(\d+)\.xml$/)[1]));
    for (const n of names) slides.push(byName.get(n));
  }
  return { slides, slideW, slideH };
}

export function openPptx(buffer) {
  const zip = readZip(buffer);
  const rels = parseRels(zip.entries);
  return { ...zip, rels };
}

function summarizeTotals(totals) {
  return `${totals.slides ?? 0} slide, ${totals.slides_with_timing ?? 0} có timing, ${totals.effects ?? 0} effect trong ${totals.groups ?? 0} group (${totals.clicks ?? 0} click + ${totals.auto_groups ?? 0} auto), ${totals.slides_with_transition ?? 0} transition, ${totals.builds ?? 0} build, thời lượng ước tính ${totals.timeline_ms ?? 0} ms`;
}

export function summarizeAnalysis(analysis) {
  const w = analysis.warnings?.length ?? 0;
  return `${summarizeTotals(analysis.totals || {})}, ${analysis.issues?.length ?? 0} lỗi${w ? `, ${w} cảnh báo` : ''}`;
}

/** Phân tích toàn bộ PPTX từ Buffer: cấu trúc animation/transition từng slide. */
export function analyzePptxBuffer(buffer) {
  const out = { ok: false, issues: [], warnings: [], slides: [], totals: {}, slideParts: [], slideW: 9144000, slideH: 6858000 };
  let pkg;
  try {
    pkg = openPptx(buffer);
  } catch (e) {
    out.issues.push(`không mở được zip: ${e.message}`);
    return out;
  }
  const { slides, slideW, slideH } = listSlideParts(pkg);
  out.slideW = slideW;
  out.slideH = slideH;
  if (!slides.length) out.issues.push('không có ppt/slides/slideN.xml');
  const totals = {
    slides: slides.length, slides_with_timing: 0, slides_with_transition: 0,
    effects: 0, groups: 0, clicks: 0, auto_groups: 0, timeline_ms: 0,
    by_effect: {}, by_class: {}, by_node: {}, transitions: {}, builds: 0
  };
  slides.forEach((entry, i) => {
    const srep = { slide: i + 1, part: entry.name, transition: null, timing: null, shapes: 0, issues: [], warnings: [] };
    let root;
    try {
      root = parseXml(entry.data.toString('utf8'));
    } catch (e) {
      srep.issues.push(`XML parse lỗi: ${e.message}`);
      out.slides.push(srep);
      out.issues.push(`slide ${i + 1}: XML parse lỗi: ${e.message}`);
      return;
    }
    const { srep: analyzed } = analyzeSlideRoot(root, entry.name);
    analyzed.slide = i + 1;
    analyzed.part = entry.name;
    srep.transition = analyzed.transition;
    srep.timing = analyzed.timing;
    srep.shapes = analyzed.shapes;
    srep.issues = analyzed.issues;
    srep.warnings = analyzed.warnings || [];
    out.slides.push(srep);
    out.slideParts.push(entry.name);
    if (srep.transition) {
      totals.slides_with_transition += 1;
      const t = srep.transition.type || '?';
      totals.transitions[t] = (totals.transitions[t] || 0) + 1;
    }
    const ti = srep.timing;
    if (ti) {
      totals.slides_with_timing += 1;
      totals.effects += ti.effects;
      totals.groups += ti.groups;
      totals.clicks += ti.clicks;
      totals.auto_groups += ti.auto_groups;
      totals.timeline_ms += ti.timeline_ms;
      totals.builds += ti.builds.length;
      for (const [k, v] of Object.entries(ti.by_effect)) totals.by_effect[k] = (totals.by_effect[k] || 0) + v;
      for (const [k, v] of Object.entries(ti.by_class)) totals.by_class[k] = (totals.by_class[k] || 0) + v;
      for (const [k, v] of Object.entries(ti.by_node)) totals.by_node[k] = (totals.by_node[k] || 0) + v;
    }
    for (const iss of srep.issues) out.issues.push(`slide ${i + 1}: ${iss}`);
    for (const w of srep.warnings) out.warnings.push(`slide ${i + 1}: ${w}`);
  });
  out.totals = totals;
  out.ok = out.issues.length === 0;
  return out;
}

/* ========================================================================== */
/* Plan normalization (mirror reference pptx_animations._normalize_slide)     */
/* ========================================================================== */

function normalizeEffect(raw, idx, slideNo, slideAuto, shapeCtx, idsPresent, builds) {
  if (!raw || typeof raw !== 'object') throw new AnimationPlanError(`slide ${slideNo} effect #${idx}: phải là object`);
  const name = raw.effect;
  const spec = EFFECTS[name];
  if (!spec) throw new AnimationPlanError(`slide ${slideNo} effect #${idx}: hiệu ứng không hỗ trợ ${JSON.stringify(name)} (hỗ trợ: ${Object.keys(EFFECTS).sort().join(', ')})`);
  const hasShape = raw.shape != null;
  const hasSpid = raw.spid != null;
  if (!hasShape && !hasSpid) throw new AnimationPlanError(`slide ${slideNo} effect #${idx}: thiếu 'shape' hoặc 'spid'`);
  let spid;
  let targetName;
  let shape = null;
  if (hasShape) {
    const wanted = String(raw.shape);
    if (!shapeCtx.byName.has(wanted)) {
      throw new AnimationPlanError(`slide ${slideNo} effect #${idx}: không tìm thấy shape tên ${JSON.stringify(wanted)} (có: ${[...shapeCtx.byName.keys()].sort().join(', ') || '—'})`);
    }
    shape = shapeCtx.byName.get(wanted);
    spid = shape.spid;
    targetName = wanted;
  } else {
    spid = Math.trunc(Number(raw.spid));
    if (!Number.isFinite(spid) || !idsPresent.has(spid)) throw new AnimationPlanError(`slide ${slideNo} effect #${idx}: spid ${JSON.stringify(raw.spid)} không tồn tại trên slide`);
    targetName = `id:${spid}`;
    shape = shapeCtx.bySpid.get(spid) || null;
  }
  const kind = shape && shape.tag === 'graphicFrame' ? 'graphic' : 'p';
  const animBg = shape ? Boolean(shape.tag === 'pic' || (shape.tag === 'sp' && shape.filled)) : false;
  if (!builds.has(spid)) builds.set(spid, { kind, animBg, name: targetName });

  let trig;
  if (raw.trigger == null) trig = idx === 0 && slideAuto ? 'auto' : idx === 0 ? 'click' : 'after';
  else {
    trig = NODE_TYPE_ALIASES[String(raw.trigger).trim().toLowerCase()];
    if (!trig) throw new AnimationPlanError(`slide ${slideNo} effect #${idx}: trigger không hợp lệ ${JSON.stringify(raw.trigger)} (click | with | after | auto)`);
  }
  const delay = Math.trunc(Number(raw.delay ?? 0)) || 0;
  if (delay < 0) throw new AnimationPlanError(`slide ${slideNo} effect #${idx}: delay < 0`);
  let durationMs;
  if (name === 'appear' || name === 'disappear') durationMs = 1;
  else {
    durationMs = Math.trunc(Number(raw.duration ?? spec.defaultDuration));
    if (!Number.isFinite(durationMs) || durationMs < 1 || durationMs > 600000) throw new AnimationPlanError(`slide ${slideNo} effect #${idx}: duration ${JSON.stringify(raw.duration)} không hợp lệ`);
  }
  let direction = null;
  let subtype;
  if (name === 'wipe' || name === 'fly-in') {
    direction = raw.direction ?? DEFAULT_DIRECTION[name];
    if (raw.direction == null && raw.direction !== undefined) direction = raw.direction;
    if (!(direction in spec.subtypes) || direction === 'default') throw new AnimationPlanError(`slide ${slideNo} effect #${idx}: ${name} direction ${JSON.stringify(direction)} không hợp lệ (cho phép: ${Object.keys(spec.subtypes).filter((k) => k !== 'default').join(', ')})`);
    subtype = spec.subtypes[direction];
  } else {
    subtype = Math.trunc(Number(raw.subtype ?? spec.subtypes.default));
    if (!Number.isFinite(subtype)) subtype = spec.subtypes.default;
  }
  const ef = { ...raw };
  Object.assign(ef, {
    index: idx, spid, target: targetName, effect: name, trigger: trig, delay,
    durationMs, subtype, direction, name: targetName,
    presetClass: spec.presetClass, presetId: spec.presetId
  });
  delete ef.shape;
  if (name === 'motion-path') {
    const mp = motionPathSpec({ dx: raw.dx ?? 0.1, dy: raw.dy ?? 0.0, ...raw });
    ef.path = mp.path;
    ef.ptsTypes = mp.ptsTypes;
  }
  if (name === 'fill-color') hexToPctRgb(ef.color ?? '#B4552F');
  return ef;
}

export function normalizeSlidePlan(slidePlan, slideNo, shapes, slideW, slideH) {
  const sigs = shapeSignatures(shapes, slideW, slideH);
  const byName = new Map();
  const bySpid = new Map();
  const idsPresent = new Set();
  for (const s of sigs) {
    if (byName.has(s.name)) throw new AnimationPlanError(`slide ${slideNo}: tên shape trùng ${JSON.stringify(s.name)}`);
    byName.set(s.name, s);
    bySpid.set(s.spid, s);
    idsPresent.add(s.spid);
  }
  const shapeCtx = { byName, bySpid };
  const builds = new Map();
  const slideAuto = Boolean(slidePlan.auto);
  const effects = [];
  const rawEffects = Array.isArray(slidePlan.effects) ? slidePlan.effects : [];
  rawEffects.forEach((raw, i) => {
    effects.push(normalizeEffect(raw, i, slideNo, slideAuto, shapeCtx, idsPresent, builds));
  });
  if (!effects.length) return { groups: [], builds, effects: [], sigs };
  const groups = [];
  let cur = null;
  let prev = null;
  for (const ef of effects) {
    const trig = ef.trigger;
    if (cur == null) {
      cur = { auto: trig === 'auto', effects: [] };
      groups.push(cur);
      ef.nodeType = cur.auto ? 'afterEffect' : 'clickEffect';
      ef.offsetMs = ef.delay;
    } else if (trig === 'click') {
      cur = { auto: false, effects: [] };
      groups.push(cur);
      ef.nodeType = 'clickEffect';
      ef.offsetMs = ef.delay;
    } else if (trig === 'auto') {
      ef.nodeType = 'afterEffect';
      ef.offsetMs = prev.offsetMs + prev.durationMs + ef.delay;
    } else if (trig === 'with') {
      ef.nodeType = 'withEffect';
      ef.offsetMs = prev.offsetMs + ef.delay;
    } else if (trig === 'after') {
      ef.nodeType = 'afterEffect';
      ef.offsetMs = prev.offsetMs + prev.durationMs + ef.delay;
    } else {
      throw new AnimationPlanError(`trigger không hỗ trợ: ${JSON.stringify(trig)}`);
    }
    ef.group = groups.length - 1;
    cur.effects.push(ef);
    prev = ef;
  }
  if (slideAuto && groups.length && !groups[0].auto) {
    groups[0].auto = true;
    groups[0].effects[0].nodeType = 'afterEffect';
  }
  groups.forEach((g, gi) => {
    let span = 0;
    for (const ef of g.effects) {
      ef.group = gi;
      span = Math.max(span, ef.offsetMs + ef.durationMs);
    }
    g.spanMs = span;
  });
  return { groups, builds, effects, sigs };
}

/* ========================================================================== */
/* Splice XML: thay <p:transition> / <p:timing> đúng chỗ                    */
/* ========================================================================== */

function reEsc(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function rootPresentationPrefix(root) {
  if (root.prefix && lookupNs(root, root.prefix) === NS_P) return root.prefix;
  const pfx = prefixForNs(root, NS_P);
  if (pfx) return pfx;
  throw new AnimationPlanError('slide XML không khai báo prefix cho namespace PresentationML (p:sld)');
}

function stripElement(xml, prefix, local) {
  const q = reEsc(`${prefix}:${local}`);
  const re = new RegExp(`<${q}(?:\\s[^>]*)?(?:/>|>[\\s\\S]*?</${q}>)`, 'g');
  return xml.replace(re, '');
}

function rootOpenEnd(xml, prefix) {
  const m = new RegExp(`<${reEsc(prefix)}:sld\\b[^>]*>`).exec(xml);
  if (!m) throw new AnimationPlanError('không tìm thấy thẻ mở <p:sld>');
  return m.index + m[0].length;
}

function rootCloseStart(xml, prefix) {
  const idx = xml.lastIndexOf(`</${prefix}:sld>`);
  if (idx < 0) throw new AnimationPlanError('không tìm thấy thẻ đóng </p:sld>');
  return idx;
}

function insertTransitionXml(xml, trXml, prefix) {
  const openEnd = rootOpenEnd(xml, prefix);
  const afterClr = xml.indexOf(`</${prefix}:clrMapOvr>`);
  if (afterClr >= 0) {
    const at = afterClr + `</${prefix}:clrMapOvr>`.length;
    return xml.slice(0, at) + trXml + xml.slice(at);
  }
  const afterCSld = xml.indexOf(`</${prefix}:cSld>`);
  if (afterCSld >= 0) {
    const at = afterCSld + `</${prefix}:cSld>`.length;
    return xml.slice(0, at) + trXml + xml.slice(at);
  }
  return xml.slice(0, openEnd) + trXml + xml.slice(openEnd);
}

function insertTimingXml(xml, timingXml, prefix) {
  const closeStart = rootCloseStart(xml, prefix);
  const extTag = `<${prefix}:extLst`;
  const extIdx = xml.lastIndexOf(extTag, closeStart);
  if (extIdx >= 0 && extIdx >= rootOpenEnd(xml, prefix)) return xml.slice(0, extIdx) + timingXml + xml.slice(extIdx);
  return xml.slice(0, closeStart) + timingXml + xml.slice(closeStart);
}

/** Chèn transition + timing vào slide XML thô; trả về XML mới + thống kê. */
export function applyPlanToSlideXml(slideXml, slidePlan, slideNo, slideW, slideH, opts = {}) {
  const root = parseXml(slideXml);
  const pfx = rootPresentationPrefix(root);
  const spTree = getSpTree(root);
  if (!spTree) throw new AnimationPlanError(`slide ${slideNo}: thiếu p:spTree`);
  const idx = buildShapeIndex(spTree);
  const ctx = {
    spTree,
    shapes: idx.shapes
  };
  const norm = normalizeSlidePlan(slidePlan || {}, slideNo, ctx.shapes, slideW, slideH);
  const trXml = slidePlan && slidePlan.transition ? buildTransitionXml(slidePlan.transition, pfx) : null;
  const timingXml = norm.groups.length ? buildTimingXml(norm.groups, Object.fromEntries(norm.builds), pfx) : null;
  const replace = opts.replace !== false;
  let xml = slideXml;
  if (replace) {
    xml = stripElement(xml, pfx, 'transition');
    xml = stripElement(xml, pfx, 'timing');
  } else {
    if (trXml && xml.includes(`<${pfx}:transition`)) return { xml: slideXml, skippedExisting: true, norm, trXml, timingXml };
    if (timingXml && xml.includes(`<${pfx}:timing`)) return { xml: slideXml, skippedExisting: true, norm, trXml, timingXml };
  }
  if (trXml) xml = insertTransitionXml(xml, trXml, pfx);
  if (timingXml) xml = insertTimingXml(xml, timingXml, pfx);
  return { xml, skippedExisting: false, norm, trXml, timingXml };
}

/* ========================================================================== */
/* Extract plan                                                               */
/* ========================================================================== */

function directionFromEffect(effectName, presetSubtype) {
  const spec = EFFECTS[effectName];
  if (!spec || (effectName !== 'wipe' && effectName !== 'fly-in')) return null;
  for (const [dname, code] of Object.entries(spec.subtypes)) {
    if (dname !== 'default' && code === presetSubtype) return dname;
  }
  return DEFAULT_DIRECTION[effectName] ?? null;
}

function nodeTypeToTrigger(nodeType, groupIdx, isFirstInGroup, isAutoGroup) {
  if (isFirstInGroup && isAutoGroup && groupIdx === 0) return 'auto';
  if (nodeType === 'clickEffect') return 'click';
  if (nodeType === 'withEffect') return 'with';
  if (nodeType === 'afterEffect') return 'after';
  return groupIdx === 0 && isFirstInGroup ? 'click' : 'after';
}

/** Trích animation plan di động (kèm fingerprint shape) từ PPTX có animation. */
export function extractPlanFromBuffer(buffer, sourceFile = '') {
  const analysis = analyzePptxBuffer(buffer);
  if (!analysis.ok) throw new AnimationPlanError(`Tệp nguồn không hợp lệ animation XML: ${analysis.issues.slice(0, 5).join('; ')}`);
  const pkg = openPptx(buffer);
  const { slides, slideW, slideH } = listSlideParts(pkg);
  const slidesOut = [];
  slides.forEach((entry, i) => {
    const srep = analysis.slides[i];
    const root = parseXml(entry.data.toString('utf8'));
    const idx = buildShapeIndex(getSpTree(root));
    const sigs = shapeSignatures(idx.shapes, slideW, slideH);
    const bySpid = new Map(sigs.map((s) => [s.spid, s]));
    let trSpec = null;
    const tr = srep.transition;
    if (tr && TRANSITIONS[tr.type]) {
      trSpec = { type: tr.type, speed: tr.speed || 'med' };
      if (tr.adv_tm) trSpec.advance_after_ms = Number(tr.adv_tm);
      if (tr.adv_click === false) trSpec.advance_on_click = false;
    }
    const effects = [];
    let autoFirst = false;
    const ti = srep.timing;
    if (ti) {
      autoFirst = ti.auto_groups > 0;
      let prevGroup = -1;
      let prevOffset = 0;
      let prevDur = 0;
      for (const det of ti.effects_detail) {
        const spids = det.spids || [];
        if (!spids.length) continue;
        const spid = Number(spids[0]);
        const sig = bySpid.get(spid) || null;
        const effName = det.effect;
        if (!EFFECTS[effName]) continue;
        const gi = det.group;
        const isFirst = gi !== prevGroup;
        const offset = det.delay_ms || 0;
        const dur = Math.max(1, det.duration_ms || EFFECTS[effName].defaultDuration);
        const trig = nodeTypeToTrigger(det.node_type, gi, isFirst, autoFirst);
        let relDelay;
        if (isFirst) relDelay = offset;
        else if (trig === 'with') relDelay = Math.max(0, offset - prevOffset);
        else relDelay = Math.max(0, offset - (prevOffset + prevDur));
        prevGroup = gi;
        prevOffset = offset;
        prevDur = dur;
        const entryOut = {
          shape: sig ? sig.name : `id:${spid}`,
          effect: effName,
          trigger: trig,
          delay: relDelay,
          duration: dur,
          fingerprint: sig ? {
            name: sig.name, spid: sig.spid, kind: sig.kind,
            text_norm: sig.text_norm, text_preview: sig.text_preview, bbox: sig.bbox
          } : { name: '', spid, kind: 'unknown', text_norm: '', text_preview: '', bbox: [0, 0, 0, 0] }
        };
        const direction = directionFromEffect(effName, det.preset_subtype || 0);
        if (direction) entryOut.direction = direction;
        const behaviors = det.behaviors || [];
        if (effName === 'motion-path') {
          const mo = behaviors.find((b) => b.type === 'animMotion' && b.path);
          if (mo) {
            entryOut.path = mo.path;
            if (mo.pts_types) entryOut.ptsTypes = mo.pts_types;
          }
        }
        if (effName === 'grow') {
          const sc = behaviors.find((b) => b.type === 'animScale');
          if (sc && sc.by) {
            if (sc.by.x != null) entryOut.scale_x = Number(sc.by.x) / 1000;
            if (sc.by.y != null) entryOut.scale_y = Number(sc.by.y) / 1000;
            entryOut.auto_rev = Boolean(sc.auto_rev);
          }
        }
        if (effName === 'fill-color') {
          const ac = behaviors.find((b) => b.type === 'animClr' && b.by_rgb);
          if (ac) entryOut.color = pctRgbToHex(ac.by_rgb.r ?? 0, ac.by_rgb.g ?? 0, ac.by_rgb.b ?? 0);
        }
        if (det.accel != null && det.accel !== '') entryOut.accel = Number(det.accel);
        if (det.decel != null && det.decel !== '') entryOut.decel = Number(det.decel);
        effects.push(entryOut);
      }
    }
    slidesOut.push({
      slide: i + 1,
      label: `Slide ${i + 1}`,
      auto: autoFirst,
      transition: trSpec,
      effects
    });
  });
  return {
    schema: PLAN_SCHEMA,
    source_file: sourceFile,
    separation_of_concerns: {
      content_layout_layer: 'Canva MCP / tác giả slide (nội dung, bố cục, xuất .pptx)',
      animation_ooxml_layer: 'web-studio post-processor (scripts/lib/pptx-animations.mjs) — trích & chèn lại p:timing/p:transition'
    },
    source_summary: summarizeAnalysis(analysis),
    slides: slidesOut
  };
}

/* ========================================================================== */
/* Shape matching + patch                                                     */
/* ========================================================================== */

function bboxIou(a1, b1) {
  const [ax, ay, aw, ah] = a1;
  const [bx, by, bw, bh] = b1;
  const ix1 = Math.max(ax, bx);
  const iy1 = Math.max(ay, by);
  const ix2 = Math.min(ax + aw, bx + bw);
  const iy2 = Math.min(ay + ah, by + bh);
  const inter = Math.max(0, ix2 - ix1) * Math.max(0, iy2 - iy1);
  if (inter <= 0) return 0;
  const union = aw * ah + bw * bh - inter;
  return union > 0 ? inter / union : 0;
}

function tokenJaccard(a1, b1) {
  const ta = new Set(String(a1).split(' ').filter(Boolean));
  const tb = new Set(String(b1).split(' ').filter(Boolean));
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter += 1;
  return inter / (ta.size + tb.size - inter);
}

function matchShape(eff, targetShapes, usedSpids) {
  const fp = eff.fingerprint || {};
  const wantName = eff.shape || fp.name || '';
  const wantText = fp.text_norm || '';
  const wantKind = fp.kind || '';
  const wantBbox = fp.bbox || [0, 0, 0, 0];
  if (wantName && !String(wantName).startsWith('id:')) {
    for (const cand of targetShapes) if (cand.name === wantName) return { cand, method: 'name', score: 1.0 };
  }
  if (wantText) {
    const exact = targetShapes.filter((c) => c.text_norm && c.text_norm === wantText);
    if (exact.length) {
      exact.sort((c1, c2) => {
        const k1 = [c1.kind === wantKind ? 0 : 1, usedSpids.has(c1.spid) ? 1 : 0, -bboxIou(wantBbox, c1.bbox)];
        const k2 = [c2.kind === wantKind ? 0 : 1, usedSpids.has(c2.spid) ? 1 : 0, -bboxIou(wantBbox, c2.bbox)];
        for (let i = 0; i < 3; i += 1) if (k1[i] !== k2[i]) return k1[i] - k2[i];
        return 0;
      });
      return { cand: exact[0], method: 'text_exact', score: 1.0 };
    }
  }
  if (wantText && wantText.length >= 4) {
    const fuzzy = [];
    for (const cand of targetShapes) {
      if (!cand.text_norm) continue;
      const j = tokenJaccard(wantText, cand.text_norm);
      if (j >= 0.6) fuzzy.push({ j, cand, kindRank: cand.kind === wantKind ? 0 : 1, usedRank: usedSpids.has(cand.spid) ? 1 : 0 });
    }
    if (fuzzy.length) {
      fuzzy.sort((x, y) => (y.j - x.j) || (x.kindRank - y.kindRank) || (x.usedRank - y.usedRank));
      return { cand: fuzzy[0].cand, method: 'text_fuzzy', score: Number(fuzzy[0].j.toFixed(3)) };
    }
  }
  if (wantBbox && Number(wantBbox[2]) > 0 && Number(wantBbox[3]) > 0) {
    const spatial = [];
    for (const cand of targetShapes) {
      if (wantKind && cand.kind !== wantKind) {
        const pair = new Set([wantKind, cand.kind]);
        if (!(pair.size === 1 || (pair.size === 2 && pair.has('text') && pair.has('shape')))) continue;
      }
      const iou = bboxIou(wantBbox, cand.bbox);
      if (iou >= 0.35) spatial.push({ iou, cand, usedRank: usedSpids.has(cand.spid) ? 1 : 0 });
    }
    if (spatial.length) {
      spatial.sort((x, y) => (y.iou - x.iou) || (x.usedRank - y.usedRank));
      return { cand: spatial[0].cand, method: 'bbox_iou', score: Number(spatial[0].iou.toFixed(3)) };
    }
  }
  return { cand: null, method: 'unmatched', score: 0 };
}

function planSlideNumber(sp, i) {
  const n = Number(sp?.slide ?? sp?.index ?? i + 1);
  if (!Number.isInteger(n) || n < 1) throw new AnimationPlanError(`slide ${n} ngoài phạm vi 1..N`);
  return n;
}

/**
 * Hậu xử lý PPTX đích (thường là bản export từ Canva MCP đã mất animation)
 * theo animation plan đã trích từ deck gốc.
 * @returns {{buffer: Buffer, report: object}}
 */
export function patchPptxBuffer(targetBuffer, plan, opts = {}) {
  const { autoFallback = false, replace = true, runValidate = true, validate } = opts;
  if (!plan || !Array.isArray(plan.slides)) throw new AnimationPlanError("Animation plan phải là object có mảng 'slides'");
  const before = analyzePptxBuffer(targetBuffer);
  const pkg = openPptx(targetBuffer);
  const { slides, slideW, slideH } = listSlideParts(pkg);
  const planBySlide = new Map();
  plan.slides.forEach((sp, i) => {
    if (!sp || typeof sp !== 'object') throw new AnimationPlanError("mỗi phần tử 'slides' phải là object");
    const no = planSlideNumber(sp, i);
    if (planBySlide.has(no)) throw new AnimationPlanError(`slide ${no} khai báo trùng trong plan`);
    planBySlide.set(no, sp);
  });
  const matchStats = { name: 0, text_exact: 0, text_fuzzy: 0, bbox_iou: 0, fallback_fade: 0, unmatched: 0 };
  const unmatchedEffects = [];
  const appliedSlides = [];
  const slideReports = [];
  const entryByName = new Map(pkg.entries.map((e) => [e.name, e]));

  slides.forEach((entry, i) => {
    const idx = i + 1;
    const sPlan = planBySlide.get(idx);
    if (!sPlan) return;
    const rawXml = entry.data.toString('utf8');
    const root = parseXml(rawXml);
    const spTree = getSpTree(root);
    if (!spTree) throw new AnimationPlanError(`slide ${idx}: thiếu p:spTree`);
    const shapeIdx = buildShapeIndex(spTree);
    const targetShapes = shapeSignatures(shapeIdx.shapes, slideW, slideH);
    const nameCounts = new Map();
    for (const ts of targetShapes) nameCounts.set(ts.name, (nameCounts.get(ts.name) || 0) + 1);
    const usedSpids = new Set();
    const mappedEffects = [];
    const sUnmatched = [];
    const rawEffects = Array.isArray(sPlan.effects) ? sPlan.effects : [];
    rawEffects.forEach((eff, eIdx) => {
      const { cand, method, score } = matchShape(eff, targetShapes, usedSpids);
      if (!cand) {
        matchStats.unmatched += 1;
        const info = {
          slide: idx, effect_index: eIdx, original_shape: eff.shape, effect: eff.effect,
          text_preview: eff.fingerprint?.text_preview ?? '', score
        };
        unmatchedEffects.push(info);
        sUnmatched.push(info);
        return;
      }
      matchStats[method] += 1;
      usedSpids.add(cand.spid);
      const clean = {
        effect: eff.effect,
        trigger: eff.trigger ?? (mappedEffects.length ? 'after' : 'click'),
        delay: Math.trunc(Number(eff.delay ?? 0)) || 0,
        duration: Math.max(1, Math.trunc(Number(eff.duration ?? EFFECTS[eff.effect]?.defaultDuration ?? 500)) || 1)
      };
      if (cand.name && nameCounts.get(cand.name) === 1) clean.shape = cand.name;
      else clean.spid = cand.spid;
      for (const k of ['direction', 'path', 'ptsTypes', 'scale', 'scale_x', 'scale_y', 'scaleX', 'scaleY', 'auto_rev', 'color', 'accel', 'decel', 'subtype', 'dx', 'dy', 'close']) {
        if (eff[k] != null) clean[k] = eff[k];
      }
      mappedEffects.push(clean);
    });
    if (autoFallback && mappedEffects.length === 0 && rawEffects.length > 0) {
      for (const cand of targetShapes) {
        if (!['text', 'pic', 'chart', 'table'].includes(cand.kind)) continue;
        const first = mappedEffects.length === 0;
        mappedEffects.push({
          spid: cand.spid, effect: 'fade', trigger: first ? 'auto' : 'after',
          delay: first ? 0 : 100, duration: 500
        });
        matchStats.fallback_fade += 1;
      }
    }
    const applied = { slide: idx, label: sPlan.label ?? `Slide ${idx}`, auto: Boolean(sPlan.auto), effects: mappedEffects };
    if (sPlan.transition) applied.transition = sPlan.transition;
    const res = applyPlanToSlideXml(rawXml, applied, idx, slideW, slideH, { replace });
    if (res.skippedExisting) {
      slideReports.push({ slide: idx, planned_effects: rawEffects.length, mapped_effects: 0, unmatched_count: sUnmatched.length, transition: sPlan.transition?.type ?? null, skipped_existing: true });
      return;
    }
    if (res.xml !== rawXml) setEntryData(entry, Buffer.from(res.xml, 'utf8'));
    appliedSlides.push(applied);
    slideReports.push({
      slide: idx, planned_effects: rawEffects.length, mapped_effects: mappedEffects.length,
      unmatched_count: sUnmatched.length, transition: sPlan.transition?.type ?? null,
      groups: res.norm.groups.length
    });
  });

  const outBuffer = writeZip(pkg.entries);
  const after = analyzePptxBuffer(outBuffer);
  let valReport = null;
  const validator = validate || opts.validator || null;
  if (runValidate && validator) {
    valReport = validator.validatePptxBuffer(outBuffer, { name: opts.outputName || 'output.pptx', requireAnimation: Boolean(after.totals.effects || after.totals.slides_with_transition) });
  }
  const skippedSlides = [...planBySlide.keys()].filter((k) => k > slides.length || k < 1).sort((x, y) => x - y);
  const structurallyValid = Boolean(after.ok && (valReport ? valReport.ok : true));
  const complete = unmatchedEffects.length === 0 && skippedSlides.length === 0;
  const ok = structurallyValid;
  const report = {
    schema: PLAN_SCHEMA,
    ok,
    complete,
    target_file: opts.targetFile || '',
    source_file: opts.sourceFile || '',
    output_file: opts.outputFile || '',
    separation_of_concerns: {
      content_layout_layer: 'PPTX đích (Canva MCP export hoặc deck đã có nội dung/bố cục)',
      animation_ooxml_layer: 'scripts/lib/pptx-animations.mjs → patchPptxBuffer()'
    },
    before: { summary: summarizeAnalysis(before), totals: before.totals },
    after: { summary: summarizeAnalysis(after), totals: after.totals, issues: after.issues },
    match_stats: matchStats,
    unmatched_effects: unmatchedEffects,
    skipped_plan_slides: skippedSlides,
    slides: slideReports,
    validation: valReport ? { ok: valReport.ok, summary: valReport.summary, errors: valReport.errors, warnings: valReport.warnings } : null
  };
  return { buffer: outBuffer, report };
}
