/* Kiểm tra toàn vẹn tệp .pptx không cần PowerPoint/LibreOffice:
   ZIP/CRC → OPC parts & content types → relationships → XML well-formed →
   PresentationML slide shape id → transition/timing/bldLst.
   Những gì KHÔNG thể xác minh tự động được liệt kê rõ trong report. */
import {
  readZip, parseXml, elementChildren, child, lookupNs, attrNs
} from './ooxml.mjs';
import { analyzePptxBuffer, NS_P, NS_R } from './pptx-animations.mjs';

export const REPORT_SCHEMA = 'ai-graphic-studio.pptx-validation/1';
export const NS_CT = 'http://schemas.openxmlformats.org/package/2006/content-types';
export const NS_RELS = 'http://schemas.openxmlformats.org/package/2006/relationships';

export const REQUIRED_PARTS = [
  '[Content_Types].xml',
  '_rels/.rels',
  'ppt/presentation.xml',
  'ppt/_rels/presentation.xml.rels'
];

const REL_OFFICE_DOCUMENT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument';
const REL_SLIDE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide';
const CT_RELS = 'application/vnd.openxmlformats-package.relationships+xml';
const CT_PRESENTATION = /^application\/vnd\.openxmlformats-officedocument\.presentationml\.(presentation|template|slideshow)\.main\+xml$/;
const CT_SLIDE = 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml';

export const VERIFIED_AUTOMATICALLY = [
  'Toàn vẹn ZIP: đọc được central directory, giải nén từng entry, kích thước và CRC32 khớp, không entry trùng tên / path traversal / entry mã hoá',
  'Đủ part OPC bắt buộc: [Content_Types].xml, _rels/.rels, ppt/presentation.xml, ppt/_rels/presentation.xml.rels',
  'Toàn bộ part .xml/.rels là UTF-8 hợp lệ và XML well-formed (từ chối DOCTYPE/entity ngoài, thẻ lệch, nhiều root)',
  'Content types: Default/Override không trùng, part trong Override tồn tại, presentation + slide + rels có content type đúng',
  'Relationships: Id không trùng, Target nội bộ tồn tại trong gói, không thoát khỏi gốc gói, officeDocument → presentation',
  'PresentationML: p:sldSz hợp lệ, p:sldIdLst số/ID hợp lệ và ánh xạ tới slide part đúng thứ tự',
  'Mỗi slide: thứ tự con p:sld (cSld → clrMapOvr → transition → timing → extLst), shape cNvPr id duy nhất, thứ tự con p:timing đúng',
  'Animation: cTn id duy nhất, presetClass/nodeType/presetID thuộc danh mục hỗ trợ, delay/duration là số nguyên không âm, behavior bắt buộc theo từng hiệu ứng, spTgt trỏ tới shape có thật, bldLst khớp spid/loại shape/grpId'
];

export const REQUIRES_MANUAL_DESKTOP_CHECK = [
  'Phát lại animation thực tế trong PowerPoint desktop (bấm chuột, tự động chạy, thứ tự with/after, thời lượng cảm nhận)',
  'Phát lại trong LibreOffice Impress (một số hiệu ứng có thể bị bỏ qua hoặc diễn giải khác PowerPoint)',
  'Hiển thị trực quan: font thay thế, vị trí/bbox shape, crop ảnh, chart/table, màu sắc và chống tràn chữ',
  'Transition và âm thanh/video nhúng (nếu có) phát đúng trên máy đích',
  'Hành vi tương tác nâng cao: hyperlink, trigger, animation nâng cao ngoài danh mục, macro/ActiveX (không được xác minh bởi bộ kiểm tra này)'
];

function nsOf(el) {
  if (!el) return null;
  return lookupNs(el, el.prefix || '');
}

/** Resolve target nội bộ; cờ escaped=true nếu ".." vượt quá gốc gói. */
export function resolveOpcTarget(relsName, target) {
  let raw = String(target || '').split('#')[0].split('?')[0];
  try { raw = decodeURIComponent(raw); } catch { /* giữ nguyên nếu % không hợp lệ */ }
  raw = raw.replace(/\\/g, '/');
  const all = raw.startsWith('/') ? raw.slice(1).split('/') : (() => {
    const parts = relsName.split('/');
    const idx = parts.indexOf('_rels');
    const base = idx > 0 ? parts.slice(0, idx) : [];
    return [...base, ...raw.split('/')];
  })();
  const out = [];
  let escaped = false;
  for (const seg of all) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (out.length === 0) escaped = true;
      else out.pop();
      continue;
    }
    out.push(seg);
  }
  return { part: out.join('/'), escaped };
}

/**
 * Validate một buffer .pptx.
 * @param {Buffer|Uint8Array} buffer
 * @param {{name?: string, requireAnimation?: boolean}} [opts]
 */
export function validatePptxBuffer(buffer, opts = {}) {
  const name = opts.name || '';
  const requireAnimation = Boolean(opts.requireAnimation);
  const strict = Boolean(opts.strict);
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || []);
  const errors = [];
  const warnings = [];
  const checks = [];
  const pass = (id, detail) => { checks.push({ id, status: 'pass', detail }); };
  const fail = (id, detail) => { checks.push({ id, status: 'fail', detail }); errors.push(`[${id}] ${detail}`); };
  const warn = (id, detail) => { checks.push({ id, status: 'warn', detail }); warnings.push(`[${id}] ${detail}`); };
  const expect = (id, ok, okDetail, failDetail) => {
    if (ok) pass(id, okDetail);
    else fail(id, failDetail);
    return Boolean(ok);
  };

  const summary = {
    parts: 0, xml_parts: 0, rel_parts: 0, media_files: 0, size_bytes: buf.length,
    slides: 0, slide_parts_in_presentation: 0, timing_slides: 0, transition_slides: 0,
    effects: 0, groups: 0, clicks: 0, auto_groups: 0, builds: 0, timeline_ms: 0,
    by_effect: {}, by_class: {}, transitions: {}
  };
  let analysis = null;
  let xmlRoots = new Map();
  let rels = new Map();
  let contentTypes = null;
  let structuralReady = false;

  const finalize = (zipInfo = null) => {
    const promoted = strict && warnings.length > 0 ? warnings.map((w) => `[strict] ${w}`) : [];
    const allErrors = [...errors, ...promoted];
    const ok = allErrors.length === 0;
    return {
      schema: REPORT_SCHEMA,
      file: name || null,
      generated_at: new Date().toISOString(),
      strict,
      ok,
      summary: { ...summary, checks: checks.length, checks_passed: checks.filter((c) => c.status === 'pass').length, checks_failed: checks.filter((c) => c.status === 'fail').length, checks_warned: checks.filter((c) => c.status === 'warn').length },
      errors: allErrors,
      warnings,
      checks,
      animation: analysis ? { ok: analysis.ok, totals: analysis.totals, issues: analysis.issues, warnings: analysis.warnings || [], slides: analysis.slides } : null,
      zip: zipInfo ? { entries: zipInfo.entries.length, comment: Boolean(zipInfo.comment) } : null,
      verified_automatically: VERIFIED_AUTOMATICALLY,
      requires_manual_desktop_check: REQUIRES_MANUAL_DESKTOP_CHECK
    };
  };

  /* ---------- 1. ZIP ---------- */
  let zip;
  try {
    zip = readZip(buf);
    pass('zip.integrity', `${zip.entries.length} entry, CRC32 + kích thước giải nén khớp toàn bộ`);
  } catch (e) {
    fail('zip.integrity', e.message);
    return finalize();
  }
  const entries = zip.entries;
  const byName = zip.byName;
  summary.parts = entries.length;
  summary.media_files = entries.filter((e) => e.name.startsWith('ppt/media/') && !e.name.endsWith('/')).length;
  // readZip đã từ chối entry trùng/tuyệt đối/..; kiểm tra thêm tên rỗng và entry thư mục giả.
  const emptyName = entries.find((e) => !e.name);
  expect('zip.names', !emptyName, 'Tên entry hợp lệ, không trùng, không path traversal', 'Có entry tên rỗng');

  /* ---------- 2. Required OPC parts ---------- */
  const missing = REQUIRED_PARTS.filter((p) => !byName.has(p));
  expect('opc.required_parts', missing.length === 0,
    `Đủ ${REQUIRED_PARTS.length} part bắt buộc`,
    `Thiếu part bắt buộc: ${missing.join(', ')}`);

  /* ---------- 3. XML well-formed (UTF-8) ---------- */
  const xmlEntries = entries.filter((e) => !e.name.endsWith('/') && /\.(xml|rels)$/i.test(e.name));
  summary.xml_parts = xmlEntries.length;
  summary.rel_parts = entries.filter((e) => /\.rels$/i.test(e.name)).length;
  let xmlIssues = [];
  for (const e of xmlEntries) {
    let text;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(e.data);
    } catch {
      xmlIssues.push(`${e.name}: không phải UTF-8 hợp lệ`);
      continue;
    }
    try {
      xmlRoots.set(e.name, parseXml(text));
    } catch (err) {
      const hint = /DOCTYPE|ENTITY/i.test(String(err.message)) ? ' (DOCTYPE/ENTITY bị từ chối)' : '';
      xmlIssues.push(`${e.name}: ${err.message}${hint}`);
    }
  }
  expect('xml.wellformed', xmlIssues.length === 0,
    `${xmlEntries.length} part XML/RELS đều well-formed`,
    `${xmlIssues.length} part XML lỗi: ${xmlIssues.slice(0, 8).join(' | ')}${xmlIssues.length > 8 ? ' …' : ''}`);
  /* ---------- 4. Content types ---------- */
  const ctRoot = xmlRoots.get('[Content_Types].xml');
  if (ctRoot) {
    const ctNs = nsOf(ctRoot);
    expect('content_types.root', ctRoot.local === 'Types' && ctNs === NS_CT,
      'Root <Types> đúng namespace Content Types',
      `Root content types sai: <${ctRoot.name}> ns=${JSON.stringify(ctNs)}`);
    const defaults = new Map();
    const overrides = new Map();
    const ctIssues = [];
    const missingOverrideParts = [];
    for (const ch of elementChildren(ctRoot)) {
      if (ch.local === 'Default') {
        const ext = String(ch.attrs.Extension || '').toLowerCase();
        const ct = ch.attrs.ContentType || '';
        if (!ext || !ct) ctIssues.push('Default thiếu Extension/ContentType');
        else if (defaults.has(ext)) ctIssues.push(`Default trùng extension "${ext}"`);
        else defaults.set(ext, ct);
      } else if (ch.local === 'Override') {
        const part = String(ch.attrs.PartName || '').replace(/^\/+/, '');
        const ct = ch.attrs.ContentType || '';
        if (!part || !ct) ctIssues.push('Override thiếu PartName/ContentType');
        else if (overrides.has(part)) ctIssues.push(`Override trùng PartName "${part}"`);
        else {
          overrides.set(part, ct);
          // PptxGenJS 4.0.1 ghi thừa Override cho slideMaster2..N dù chỉ tạo 1 master.
          // PowerPoint/LibreOffice bỏ qua các override mồ côi này; coi là cảnh báo (--strict → lỗi).
          if (!byName.has(part)) missingOverrideParts.push(part);
        }
      } else {
        ctIssues.push(`phần tử con lạ <${ch.name}>`);
      }
    }
    const contentTypeFor = (part) => {
      if (overrides.has(part)) return overrides.get(part);
      const base = part.split('/').pop() || '';
      const dot = base.lastIndexOf('.');
      const ext = dot >= 0 ? base.slice(dot + 1).toLowerCase() : '';
      return defaults.get(ext) || null;
    };
    contentTypes = { defaults, overrides, contentTypeFor, issues: ctIssues };
    expect('content_types.entries', ctIssues.length === 0,
      `${defaults.size} Default + ${overrides.size} Override hợp lệ`,
      `Content types lỗi: ${ctIssues.slice(0, 8).join(' | ')}`);
    if (missingOverrideParts.length) {
      warn('content_types.override_missing', `${missingOverrideParts.length} Override trỏ tới part không tồn tại (thường do PptxGenJS; PowerPoint bỏ qua được, --strict sẽ báo lỗi): ${missingOverrideParts.slice(0, 8).join(', ')}${missingOverrideParts.length > 8 ? ' …' : ''}`);
    } else {
      pass('content_types.overrides_exist', 'Mọi Override/@PartName tồn tại trong gói');
    }
    const noCt = [];
    for (const e of entries) {
      if (e.name.endsWith('/') || e.name === '[Content_Types].xml') continue;
      if (!contentTypeFor(e.name)) noCt.push(e.name);
    }
    expect('content_types.coverage', noCt.length === 0,
      'Mọi part (trừ [Content_Types].xml) đều có content type',
      `Part thiếu content type: ${noCt.slice(0, 8).join(', ')}${noCt.length > 8 ? ' …' : ''}`);
    const relEntries = entries.filter((e) => /\.rels$/i.test(e.name));
    const badRelsCt = relEntries.filter((e) => contentTypeFor(e.name) !== CT_RELS).map((e) => e.name);
    expect('content_types.rels', badRelsCt.length === 0,
      `${relEntries.length} part .rels có content type relationships`,
      `Part .rels sai content type: ${badRelsCt.join(', ')}`);
    const presCt = contentTypeFor('ppt/presentation.xml');
    expect('content_types.presentation', Boolean(presCt && CT_PRESENTATION.test(presCt)),
      `presentation.xml content type: ${presCt || '—'}`,
      `presentation.xml content type không hợp lệ: ${JSON.stringify(presCt)}`);
  } else {
    fail('content_types.root', 'Thiếu hoặc không parse được [Content_Types].xml');
  }

  /* ---------- 5. Relationships ---------- */
  const relIssues = [];
  for (const e of entries) {
    if (!/\.rels$/i.test(e.name)) continue;
    const root = xmlRoots.get(e.name);
    if (!root) { relIssues.push(`${e.name}: không parse được XML`); continue; }
    if (root.local !== 'Relationships' || nsOf(root) !== NS_RELS) {
      relIssues.push(`${e.name}: root phải là <Relationships> ns ${NS_RELS}`);
      continue;
    }
    const map = new Map();
    for (const rel of elementChildren(root)) {
      if (rel.local !== 'Relationship') { relIssues.push(`${e.name}: con lạ <${rel.name}>`); continue; }
      const id = rel.attrs.Id || '';
      const type = rel.attrs.Type || '';
      const target = rel.attrs.Target || '';
      const mode = rel.attrs.TargetMode || 'Internal';
      if (!id) relIssues.push(`${e.name}: Relationship thiếu Id`);
      else if (map.has(id)) relIssues.push(`${e.name}: trùng Relationship Id "${id}"`);
      if (!type) relIssues.push(`${e.name}: ${id || '?'} thiếu Type`);
      if (!target) relIssues.push(`${e.name}: ${id || '?'} thiếu Target`);
      if (!['Internal', 'External'].includes(mode)) relIssues.push(`${e.name}: ${id || '?'} TargetMode lạ ${JSON.stringify(mode)}`);
      let resolved = null;
      if (mode === 'Internal' && target) {
        resolved = resolveOpcTarget(e.name, target);
        if (resolved.escaped) relIssues.push(`${e.name}: ${id || '?'} Target "${target}" thoát khỏi gốc gói`);
        else if (!byName.has(resolved.part)) relIssues.push(`${e.name}: ${id || '?'} Target "${target}" → "${resolved.part}" không tồn tại`);
      }
      if (id && !map.has(id)) map.set(id, { id, type, target, mode, resolvedPart: resolved?.part ?? null });
    }
    rels.set(e.name, map);
  }
  expect('rels.integrity', relIssues.length === 0,
    `${rels.size} part .rels: Id duy nhất, target nội bộ tồn tại, không thoát gói`,
    `${relIssues.length} lỗi relationships: ${relIssues.slice(0, 8).join(' | ')}${relIssues.length > 8 ? ' …' : ''}`);

  const rootRels = rels.get('_rels/.rels');
  if (rootRels) {
    const officeRels = [...rootRels.values()].filter((r) => r.type === REL_OFFICE_DOCUMENT);
    const bad = officeRels.filter((r) => r.mode !== 'Internal' || r.resolvedPart !== 'ppt/presentation.xml');
    expect('rels.office_document', officeRels.length >= 1 && bad.length === 0,
      `officeDocument → ppt/presentation.xml (${officeRels.length} rel)`,
      officeRels.length === 0
        ? 'Thiếu relationship officeDocument trong _rels/.rels'
        : `officeDocument target phải là ppt/presentation.xml (thấy: ${officeRels.map((r) => `${r.target}/${r.mode}`).join(', ')})`);
  } else {
    fail('rels.office_document', 'Không có _rels/.rels');
  }

  /* ---------- 6. presentation.xml ---------- */
  const presRoot = xmlRoots.get('ppt/presentation.xml');
  let orderedSlideParts = [];
  const presRels = rels.get('ppt/_rels/presentation.xml.rels');
  let slideW = 9144000;
  let slideH = 6858000;
  if (presRoot) {
    expect('presentation.root', presRoot.local === 'presentation' && nsOf(presRoot) === NS_P,
      'Root <p:presentation> đúng namespace PresentationML',
      `Root presentation sai: <${presRoot.name}> ns=${JSON.stringify(nsOf(presRoot))}`);
    const sz = child(presRoot, 'sldSz');
    const cx = Number(sz?.attrs.cx);
    const cy = Number(sz?.attrs.cy);
    const szOk = Boolean(sz && Number.isFinite(cx) && Number.isFinite(cy) && cx > 0 && cy > 0);
    if (szOk) { slideW = cx; slideH = cy; }
    expect('presentation.slide_size', szOk,
      `p:sldSz ${cx}×${cy} EMU`,
      `p:sldSz thiếu hoặc không hợp lệ: ${JSON.stringify(sz?.attrs ?? null)}`);
    const sldIdLst = child(presRoot, 'sldIdLst');
    const sldIds = sldIdLst ? elementChildren(sldIdLst).filter((c) => c.local === 'sldId') : [];
    const foreign = sldIdLst ? elementChildren(sldIdLst).filter((c) => c.local !== 'sldId') : [];
    const idIssues = [];
    const slideIdSeen = new Set();
    const ridSeen = new Set();
    if (foreign.length) idIssues.push(`sldIdLst có con lạ <${foreign[0].name}>`);
    if (!sldIdLst) idIssues.push('thiếu p:sldIdLst');
    else if (!sldIds.length) idIssues.push('p:sldIdLst rỗng (0 slide)');
    for (const sld of sldIds) {
      const rawId = sld.attrs.id;
      if (rawId == null || !/^\d+$/.test(rawId)) idIssues.push(`sldId id không hợp lệ: ${JSON.stringify(rawId)}`);
      else if (slideIdSeen.has(rawId)) idIssues.push(`sldId trùng id ${rawId}`);
      else slideIdSeen.add(rawId);
      const rid = attrNs(sld, NS_R, 'id');
      if (!rid) { idIssues.push('sldId thiếu r:id'); continue; }
      if (ridSeen.has(rid)) idIssues.push(`sldId trùng r:id ${rid}`);
      ridSeen.add(rid);
      const rel = presRels?.get(rid);
      if (!rel) { idIssues.push(`r:id ${rid} không có trong presentation.xml.rels`); continue; }
      if (rel.type !== REL_SLIDE) idIssues.push(`r:id ${rid} không phải relationship slide (${rel.type})`);
      const entry = rel.resolvedPart ? byName.get(rel.resolvedPart) : null;
      if (!entry) { idIssues.push(`r:id ${rid} → part "${rel.resolvedPart ?? rel.target}" không tồn tại`); continue; }
      if (contentTypes && contentTypes.contentTypeFor(entry.name) !== CT_SLIDE) {
        idIssues.push(`${entry.name} content type không phải slide (${contentTypes.contentTypeFor(entry.name)})`);
      }
      if (!orderedSlideParts.includes(entry.name)) orderedSlideParts.push(entry.name);
    }
    summary.slide_parts_in_presentation = orderedSlideParts.length;
    expect('presentation.slide_list', idIssues.length === 0,
      `${sldIds.length} p:sldId → slide part hợp lệ, id/r:id duy nhất`,
      `${idIssues.length} lỗi sldIdLst: ${idIssues.slice(0, 8).join(' | ')}`);
  } else if (byName.has('ppt/presentation.xml')) {
    fail('presentation.root', 'Không parse được ppt/presentation.xml');
  }

  /* ---------- 7. Slide-level analysis (shapes, transition, timing) ---------- */
  const slideEntries = orderedSlideParts.map((p) => byName.get(p));
  summary.slides = slideEntries.length;
  let slideParseOk = true;
  for (const entry of slideEntries) {
    if (!xmlRoots.has(entry.name)) slideParseOk = false;
  }
  expect('slides.present', slideEntries.length > 0, `${slideEntries.length} slide theo p:sldIdLst`, 'Không có slide nào để kiểm tra');

  if (slideEntries.length && slideParseOk) {
    try {
      analysis = analyzePptxBuffer(buf);
    } catch (e) {
      analysis = null;
      fail('slides.analysis', `Không phân tích được animation: ${e.message}`);
    }
    if (analysis) {
      const t = analysis.totals;
      summary.timing_slides = t.slides_with_timing;
      summary.transition_slides = t.slides_with_transition;
      summary.effects = t.effects;
      summary.groups = t.groups;
      summary.clicks = t.clicks;
      summary.auto_groups = t.auto_groups;
      summary.builds = t.builds;
      summary.timeline_ms = t.timeline_ms;
      summary.by_effect = t.by_effect;
      summary.by_class = t.by_class;
      summary.transitions = t.transitions;
      const relevant = analysis.issues.filter((s) => !/XML parse lỗi/.test(s));
      expect('slides.structure_animation', relevant.length === 0,
        `${t.slides} slide: ${t.slides_with_timing} có timing (${t.effects} effect/${t.builds} build), ${t.slides_with_transition} có transition; cấu trúc hợp lệ`,
        `${relevant.length} lỗi slide/animation: ${relevant.slice(0, 8).join(' | ')}${relevant.length > 8 ? ' …' : ''}`);
      for (const w of analysis.warnings || []) warn('slides.animation_warning', w);
    }
  } else if (slideEntries.length) {
    warn('slides.structure_animation', 'Bỏ qua phân tích animation vì có slide XML không parse được');
  }

  if (requireAnimation) {
    const animated = Boolean(analysis && (analysis.totals.slides_with_timing > 0 || analysis.totals.slides_with_transition > 0));
    expect('animation.required', animated,
      `Có animation: ${analysis?.totals.slides_with_timing ?? 0} slide timing + ${analysis?.totals.slides_with_transition ?? 0} slide transition`,
      'Yêu cầu --require-animation nhưng không tìm thấy <p:timing> hoặc <p:transition> nào');
  }

  // Tham chiếu slide mồ côi (có part slide nhưng không nằm trong sldIdLst) — cảnh báo, không phá ok.
  if (orderedSlideParts.length) {
    const orderedSet = new Set(orderedSlideParts);
    const orphan = entries.map((e) => e.name).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n) && !orderedSet.has(n));
    if (orphan.length) warn('slides.orphan_parts', `Slide part không được p:sldIdLst tham chiếu: ${orphan.join(', ')}`);
  }

  return finalize(zip);
}

/** Tiện ích đọc nhanh tổng kết để in text. */
export function formatValidationSummary(report) {
  const lines = [];
  lines.push(`${report.ok ? 'PASS' : 'FAIL'} — ${report.file || '(buffer)'} — ${report.summary.size_bytes} bytes, ${report.summary.parts} part, ${report.summary.slides} slide`);
  lines.push(`  XML: ${report.summary.xml_parts} part, rels: ${report.summary.rel_parts}, media: ${report.summary.media_files}`);
  if (report.animation) {
    const t = report.summary;
    lines.push(`  Animation: ${t.timing_slides}/${t.slides} slide có timing, ${t.effects} effect, ${t.builds} build, ${t.transition_slides} slide có transition, timeline ${t.timeline_ms} ms`);
    if (Object.keys(t.by_effect).length) lines.push(`  Hiệu ứng: ${Object.entries(t.by_effect).map(([k, v]) => `${k}×${v}`).join(', ')}`);
    if (Object.keys(t.transitions).length) lines.push(`  Transition: ${Object.entries(t.transitions).map(([k, v]) => `${k}×${v}`).join(', ')}`);
  } else {
    lines.push('  Animation: chưa phân tích (slide XML lỗi hoặc thiếu slide)');
  }
  lines.push(`  Checks: ${report.summary.checks_passed} pass / ${report.summary.checks_failed} fail / ${report.warnings.length} warning${report.strict ? ' (strict)' : ''}`);
  for (const e of report.errors) lines.push(`  ERROR ${e}`);
  for (const w of report.warnings) lines.push(`  WARN  ${w}`);
  lines.push('  Đã xác minh tự động: ZIP/CRC, OPC parts, content types, relationships, XML well-formed, PresentationML shape/timing/transition/bldLst.');
  lines.push('  Cần kiểm tra thủ công trên PowerPoint desktop/LibreOffice Impress: phát lại animation, hiển thị font/bbox, transition/audio/video, tương tác nâng cao.');
  return lines.join('\n');
}
