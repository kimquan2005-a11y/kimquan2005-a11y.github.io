#!/usr/bin/env node
/* Test công cụ PPTX thuần Node (không cần PowerPoint/LibreOffice/Canva token):
   - scripts/lib/ooxml.mjs, pptx-animations.mjs, pptx-validate.mjs
   - scripts/validate-pptx.mjs, scripts/pptx-animation-postprocess.mjs
   Chạy: npm.cmd run test:pptx  (hoặc node tests/pptx-tools.test.mjs) */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readZip, writeZip, setEntryData } from '../scripts/lib/ooxml.mjs';
import {
  openPptx, listSlideParts, extractPlanFromBuffer, patchPptxBuffer, analyzePptxBuffer,
  PLAN_SCHEMA
} from '../scripts/lib/pptx-animations.mjs';
import { validatePptxBuffer } from '../scripts/lib/pptx-validate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KHO_PPTX = path.join(ROOT, 'src', 'kho', 'files', 'tra-may-bai-trinh-bay-5-slide.pptx');
const EXT = path.resolve(ROOT, '..', '..', '..', 'AI-GRAPHIC-STUDIO');
const REF_PPTX = path.join(EXT, 'exports', 'tra-may-motion', 'tra-may-motion-2026.pptx');
const MATRIX_PPTX = path.join(EXT, 'research', 'ooxml-animation', 'effect-matrix', 'effect-matrix.pptx');
const CANVA_EXPORT_PPTX = path.join(EXT, 'tests', 'canva-evidence', 'canva-export-template-copy-DAHeFeThEcQ.pptx');

const RE_TRANSITION = /<p:transition\b[^>]*(?:\/>|>[\s\S]*?<\/p:transition>)/g;
const RE_TIMING = /<p:timing\b[^>]*(?:\/>|>[\s\S]*?<\/p:timing>)/g;
const RE_TRANSITION_ONE = /<p:transition\b[^>]*>[\s\S]*?<\/p:transition>/;
const RE_TIMING_ONE = /<p:timing\b[^>]*>[\s\S]*?<\/p:timing>/;

const khoBuf = fs.readFileSync(KHO_PPTX);
const validator = { validatePptxBuffer };

function rewriteZip(buffer, fn) {
  const pkg = openPptx(buffer);
  const result = fn(pkg);
  return writeZip(Array.isArray(result) ? result : pkg.entries);
}

function rewriteSlideXml(buffer, slideNo, fn) {
  return rewriteZip(buffer, (pkg) => {
    const { slides } = listSlideParts(pkg);
    const entry = slides[slideNo - 1];
    assert.ok(entry, `slide ${slideNo} phải tồn tại`);
    const next = fn(entry.data.toString('utf8'));
    assert.equal(typeof next, 'string');
    setEntryData(entry, Buffer.from(next, 'utf8'));
  });
}

function stripAnimations(buffer, { renumber = 0, renamePrefix = '' } = {}) {
  return rewriteZip(buffer, (pkg) => {
    const { slides } = listSlideParts(pkg);
    slides.forEach((entry, si) => {
      let xml = entry.data.toString('utf8');
      xml = xml.replace(RE_TRANSITION, '').replace(RE_TIMING, '');
      if (renumber) {
        xml = xml.replace(/(<p:cNvPr\b[^>]*\bid=")(\d+)(")/g, (_, a, n, c) => a + (Number(n) + renumber) + c);
      }
      if (renamePrefix) {
        let k = 0;
        xml = xml.replace(/(<p:cNvPr\b[^>]*\bname=")([^"]*)(")/g, (_, a, _n, c) => `${a}${renamePrefix}_${si + 1}_${(k += 1)}${c}`);
      }
      setEntryData(entry, Buffer.from(xml, 'utf8'));
    });
  });
}

function getSlideXml(buffer, slideNo = 1) {
  const pkg = openPptx(buffer);
  return listSlideParts(pkg).slides[slideNo - 1].data.toString('utf8');
}

function syntheticPlan() {
  // Dùng shape thật trên slide 1 của file Kho PptxGenJS; bao phủ 9 loại hiệu ứng + 3 trigger + 3 group.
  return {
    schema: PLAN_SCHEMA,
    slides: [{
      slide: 1,
      label: 'Slide 1',
      auto: true,
      transition: { type: 'fade', speed: 'slow' },
      effects: [
        { shape: 'Shape 8', effect: 'fade', trigger: 'auto', delay: 0, duration: 500 },
        { shape: 'Text 13', effect: 'fly-in', trigger: 'with', delay: 100, duration: 500, direction: 'bottom' },
        { shape: 'Text 14', effect: 'wipe', trigger: 'after', delay: 0, duration: 400, direction: 'left' },
        { shape: 'Shape 18', effect: 'grow', trigger: 'with', delay: 50, duration: 300, scale_x: 120, scale_y: 110 },
        { shape: 'Text 15', effect: 'appear', trigger: 'click', delay: 0 },
        { shape: 'Text 16', effect: 'disappear', trigger: 'with', delay: 50 },
        { shape: 'Text 17', effect: 'motion-path', trigger: 'after', delay: 0, duration: 600, dx: 0.05, dy: 0.02 },
        { shape: 'Text 19', effect: 'fill-color', trigger: 'click', delay: 0, duration: 400, color: '#B4552F' },
        { shape: 'Text 20', effect: 'fade-out', trigger: 'with', delay: 100, duration: 300 }
      ]
    }]
  };
}

function buildAnimatedKho() {
  const res = patchPptxBuffer(khoBuf, syntheticPlan(), {
    targetFile: 'kho.pptx', sourceFile: 'synthetic-plan', outputFile: 'animated-kho.pptx', validator
  });
  assert.equal(res.report.ok, true, `patch synthetic lỗi: ${JSON.stringify(res.report.validation?.errors)}`);
  assert.equal(res.report.validation.ok, true);
  return res.buffer;
}

function runCli(script, args) {
  return spawnSync(process.execPath, [path.join(ROOT, 'scripts', script), ...args], {
    cwd: ROOT, encoding: 'utf8', timeout: 120000
  });
}

const results = [];
let passed = 0;
let failed = 0;
let skipped = 0;
async function test(name, fn) {
  try {
    const out = await fn();
    passed += 1;
    results.push(`PASS  ${name}${out ? ` — ${out}` : ''}`);
    console.log(results.at(-1));
  } catch (e) {
    failed += 1;
    results.push(`FAIL  ${name} — ${e.message}`);
    console.error(results.at(-1));
  }
}
function skip(name, reason) {
  skipped += 1;
  results.push(`SKIP  ${name} — ${reason}`);
  console.log(results.at(-1));
}

/* ========================================================================== */

await test('validator chấp nhận PPTX Kho thật (PptxGenJS) + cảnh báo Override mồ côi + --require-animation', () => {
  const rep = validatePptxBuffer(khoBuf, { name: 'kho.pptx' });
  assert.equal(rep.ok, true, rep.errors.join('; '));
  assert.equal(rep.summary.slides, 5);
  assert.equal(rep.summary.timing_slides, 0);
  assert.equal(rep.summary.transition_slides, 0);
  assert.equal(rep.animation.ok, true);
  assert.equal(rep.animation.totals.effects, 0);
  assert.ok(rep.warnings.some((w) => w.includes('content_types.override_missing') && w.includes('slideMaster2.xml')));
  assert.equal(rep.checks.find((c) => c.id === 'content_types.override_missing')?.status, 'warn');
  assert.ok(rep.verified_automatically.length >= 8 && rep.requires_manual_desktop_check.length >= 5);
  const strict = validatePptxBuffer(khoBuf, { name: 'kho.pptx', strict: true });
  assert.equal(strict.ok, false);
  assert.ok(strict.errors.some((e) => e.startsWith('[strict]')));
  const req = validatePptxBuffer(khoBuf, { name: 'kho.pptx', requireAnimation: true });
  assert.equal(req.ok, false);
  assert.ok(req.checks.some((c) => c.id === 'animation.required' && c.status === 'fail'));
  return '5 slide, 0 timing, 1 cảnh báo Override, strict/require-animation báo đúng';
});

await test('validator từ chối ZIP hỏng: cắt cụt, CRC sai, trùng tên, path traversal', () => {
  const trunc = validatePptxBuffer(khoBuf.subarray(0, khoBuf.length - 300), { name: 'trunc.pptx' });
  assert.equal(trunc.ok, false);
  assert.ok(trunc.errors.some((e) => e.includes('zip.integrity')));

  const simple = writeZip([{ name: 'a.txt', data: Buffer.from('hello world'), changed: true }]);
  const tampered = Buffer.from(simple);
  const cd = tampered.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  assert.ok(cd > 0);
  tampered[cd + 16] ^= 0xff; // phá CRC trong central directory
  const crcRep = validatePptxBuffer(tampered, { name: 'crc.pptx' });
  assert.equal(crcRep.ok, false);
  assert.ok(crcRep.errors.some((e) => /CRC|zip\.integrity/.test(e)), crcRep.errors.join('; '));

  const dup = writeZip([
    { name: 'dup.txt', data: Buffer.from('a'), changed: true },
    { name: 'dup.txt', data: Buffer.from('b'), changed: true }
  ]);
  assert.throws(() => readZip(dup), /trùng tên/);
  const traversal = writeZip([{ name: '../evil.txt', data: Buffer.from('x'), changed: true }]);
  assert.throws(() => readZip(traversal), /path traversal/);
  assert.throws(() => readZip(Buffer.alloc(10)), /quá nhỏ|ZIP/);
  return 'CRC, cắt cụt, trùng tên, traversal đều bị chặn';
});

await test('validator từ chối thiếu part bắt buộc, XML vỡ, DOCTYPE và relationship gãy', () => {
  const missingPres = rewriteZip(khoBuf, (pkg) => pkg.entries.filter((e) => e.name !== 'ppt/presentation.xml'));
  const r1 = validatePptxBuffer(missingPres, { name: 'missing.pptx' });
  assert.equal(r1.ok, false);
  assert.ok(r1.errors.some((e) => e.includes('opc.required_parts') && e.includes('ppt/presentation.xml')));

  const badXml = rewriteSlideXml(khoBuf, 1, (xml) => xml.replace('</p:sld>', '</p:sld'));
  const r2 = validatePptxBuffer(badXml, { name: 'badxml.pptx' });
  assert.equal(r2.ok, false);
  assert.ok(r2.errors.some((e) => e.includes('xml.wellformed') && e.includes('slide1.xml')));

  const doctype = rewriteSlideXml(khoBuf, 1, (xml) => '<!DOCTYPE foo [<!ENTITY xxe "x">]>\n' + xml.replace(/^<\?xml[^>]*\?>\s*/, ''));
  const r3 = validatePptxBuffer(doctype, { name: 'doctype.pptx' });
  assert.equal(r3.ok, false);
  assert.ok(r3.errors.some((e) => e.includes('xml.wellformed') && /DOCTYPE|ENTITY/i.test(e)));

  const missingSlide = rewriteZip(khoBuf, (pkg) => pkg.entries.filter((e) => e.name !== 'ppt/slides/slide5.xml'));
  const r4 = validatePptxBuffer(missingSlide, { name: 'missingslide.pptx' });
  assert.equal(r4.ok, false);
  assert.ok(r4.errors.some((e) => e.includes('rels.integrity') && e.includes('slide5.xml')));
  assert.ok(r4.errors.some((e) => e.includes('presentation.slide_list')));
  return 'missing part, XML vỡ, DOCTYPE, rel gãy đều bị bắt';
});

let animatedKho = null;
await test('patch tạo animation hợp lệ trên PPTX Kho: 9 hiệu ứng, đúng thứ tự transition → timing, validate PASS', () => {
  animatedKho = buildAnimatedKho();
  const rep = validatePptxBuffer(animatedKho, { name: 'animated-kho.pptx', requireAnimation: true });
  assert.equal(rep.ok, true, rep.errors.join('; '));
  assert.equal(rep.summary.timing_slides, 1);
  assert.equal(rep.summary.transition_slides, 1);
  assert.equal(rep.summary.effects, 9);
  assert.equal(rep.animation.totals.groups, 3);
  assert.equal(rep.animation.totals.auto_groups, 1);
  assert.equal(rep.animation.totals.clicks, 2);
  assert.equal(rep.animation.totals.builds, 9);
  assert.deepEqual(rep.animation.totals.by_effect, {
    fade: 1, 'fly-in': 1, wipe: 1, grow: 1, appear: 1, disappear: 1, 'motion-path': 1, 'fill-color': 1, 'fade-out': 1
  });
  assert.equal(rep.animation.totals.transitions.fade, 1);
  assert.equal(rep.warnings.filter((w) => w.includes('content_types.override_missing')).length, 1, 'không phát sinh cảnh báo animation');
  const xml = getSlideXml(animatedKho, 1);
  const trAt = xml.indexOf('<p:transition');
  const tiAt = xml.indexOf('<p:timing');
  const clrAt = xml.indexOf('</p:clrMapOvr>');
  assert.ok(clrAt > 0 && clrAt < trAt && trAt < tiAt && tiAt < xml.indexOf('</p:sld>'), 'thứ tự phải là clrMapOvr → transition → timing');
  const analysis = analyzePptxBuffer(animatedKho);
  assert.equal(analysis.ok, true, analysis.issues.join('; '));
  assert.equal(analysis.warnings.length, 0);
  return `9 effect/3 group/1 transition, 0 lỗi animation`;
});

await test('validator bắt lỗi cấu trúc animation: sai thứ tự, spTgt lạ, trùng cTn id', () => {
  assert.ok(animatedKho, 'cần animatedKho từ test trước');
  // 1) Đảo timing lên trước transition
  const swapped = rewriteSlideXml(animatedKho, 1, (xml) => {
    const tr = xml.match(RE_TRANSITION_ONE)?.[0];
    const ti = xml.match(RE_TIMING_ONE)?.[0];
    assert.ok(tr && ti);
    const removed = xml.replace(RE_TRANSITION, '').replace(RE_TIMING, '');
    const close = removed.lastIndexOf('</p:sld>');
    return removed.slice(0, close) + ti + tr + removed.slice(close);
  });
  const r1 = validatePptxBuffer(swapped, { name: 'swapped.pptx' });
  assert.equal(r1.ok, false);
  assert.ok(r1.errors.some((e) => e.includes('slides.structure_animation') && e.includes('thứ tự schema sai')), r1.errors.join('; '));

  // 2) spTgt trỏ tới spid không tồn tại
  const badTarget = rewriteSlideXml(animatedKho, 1, (xml) => {
    assert.match(xml, /<p:spTgt spid="\d+"\/>/);
    return xml.replace(/<p:spTgt spid="\d+"\/>/, '<p:spTgt spid="99999"/>');
  });
  const r2 = validatePptxBuffer(badTarget, { name: 'badtarget.pptx' });
  assert.equal(r2.ok, false);
  assert.ok(r2.errors.some((e) => e.includes('slides.structure_animation') && e.includes('spid 99999')), r2.errors.join('; '));

  // 3) trùng cTn id (id 2 → 1)
  const dupId = rewriteSlideXml(animatedKho, 1, (xml) => {
    assert.match(xml, /<p:cTn id="2"/);
    return xml.replace(/<p:cTn id="2"/, '<p:cTn id="1"');
  });
  const r3 = validatePptxBuffer(dupId, { name: 'dupid.pptx' });
  assert.equal(r3.ok, false);
  assert.ok(r3.errors.some((e) => e.includes('trùng cTn id')), r3.errors.join('; '));

  // 4) Xoá timing + transition → require-animation fail
  const stripped = stripAnimations(animatedKho);
  const r4 = validatePptxBuffer(stripped, { name: 'stripped.pptx', requireAnimation: true });
  assert.equal(r4.ok, false);
  assert.ok(r4.checks.some((c) => c.id === 'animation.required' && c.status === 'fail'));
  return 'thứ tự, spTgt lạ, cTn trùng, thiếu animation đều bị bắt';
});

await test('extract → strip → patch round-trip: giữ đủ 9 hiệu ứng, trigger, hướng và thời lượng', () => {
  const plan = extractPlanFromBuffer(animatedKho, 'animated-kho.pptx');
  assert.equal(plan.schema, PLAN_SCHEMA);
  assert.equal(plan.slides.length, 5);
  const s1 = plan.slides[0];
  assert.equal(s1.auto, true);
  assert.deepEqual(s1.transition, { type: 'fade', speed: 'slow' });
  assert.equal(s1.effects.length, 9);
  assert.deepEqual(new Set(s1.effects.map((e) => e.effect)), new Set(['fade', 'fly-in', 'wipe', 'grow', 'appear', 'disappear', 'motion-path', 'fill-color', 'fade-out']));
  const wipe = s1.effects.find((e) => e.effect === 'wipe');
  const fly = s1.effects.find((e) => e.effect === 'fly-in');
  const grow = s1.effects.find((e) => e.effect === 'grow');
  const color = s1.effects.find((e) => e.effect === 'fill-color');
  const motion = s1.effects.find((e) => e.effect === 'motion-path');
  assert.equal(wipe.direction, 'left');
  assert.equal(fly.direction, 'bottom');
  assert.equal(grow.scale_x, 120);
  assert.equal(grow.scale_y, 110);
  assert.equal(color.color, '#B4552F');
  assert.match(motion.path, /^M 0 0 L /);

  const before = analyzePptxBuffer(animatedKho).totals;
  const stripped = stripAnimations(animatedKho, { renumber: 7000 });
  const st = validatePptxBuffer(stripped, { name: 'stripped.pptx' });
  assert.equal(st.ok, true);
  assert.equal(st.summary.effects, 0);
  const res = patchPptxBuffer(stripped, plan, { validator, targetFile: 'stripped.pptx', outputFile: 'patched.pptx' });
  assert.equal(res.report.ok, true);
  assert.equal(res.report.complete, true);
  assert.equal(res.report.validation.ok, true);
  assert.equal(res.report.match_stats.name, 9);
  assert.equal(res.report.unmatched_effects.length, 0);
  const after = analyzePptxBuffer(res.buffer).totals;
  assert.equal(after.effects, before.effects);
  assert.deepEqual(after.by_effect, before.by_effect);
  assert.deepEqual(after.by_node, before.by_node);
  assert.equal(after.timeline_ms, before.timeline_ms);
  assert.deepEqual(after.transitions, before.transitions);
  const finalRep = validatePptxBuffer(res.buffer, { name: 'patched.pptx', requireAnimation: true });
  assert.equal(finalRep.ok, true, finalRep.errors.join('; '));
  assert.equal(finalRep.summary.effects, 9);
  return `spid đổi +7000 vẫn khớp theo tên; timeline ${after.timeline_ms} ms giữ nguyên`;
});

await test('patch khớp shape khi Canva đổi tên shape: text_exact + bbox_iou, không unmatched', () => {
  const plan = extractPlanFromBuffer(animatedKho, 'animated-kho.pptx');
  const renamed = stripAnimations(animatedKho, { renumber: 3000, renamePrefix: 'Canva_Object' });
  const res = patchPptxBuffer(renamed, plan, { validator, targetFile: 'canva-like.pptx', outputFile: 'patched-names.pptx' });
  assert.equal(res.report.ok, true, JSON.stringify(res.report.validation?.errors));
  assert.equal(res.report.match_stats.name, 0);
  assert.ok(res.report.match_stats.text_exact > 0, JSON.stringify(res.report.match_stats));
  assert.ok(res.report.match_stats.bbox_iou > 0, JSON.stringify(res.report.match_stats));
  assert.equal(res.report.match_stats.unmatched, 0);
  assert.equal(res.report.complete, true);
  const after = analyzePptxBuffer(res.buffer);
  assert.equal(after.ok, true, after.issues.join('; '));
  assert.equal(after.totals.effects, 9);
  assert.equal(after.totals.by_effect.appear, 1);
  return JSON.stringify(res.report.match_stats);
});

await test('patch xử lý unmatched, auto-fallback và slide vượt quá deck đích trung thực', () => {
  const missPlan = {
    schema: PLAN_SCHEMA,
    slides: [{
      slide: 1, auto: true, transition: { type: 'fade', speed: 'med' },
      effects: [
        { shape: 'MissingShape', effect: 'wipe', trigger: 'auto', delay: 0, duration: 400, direction: 'up', fingerprint: { name: 'MissingShape', kind: 'text', text_norm: 'khong he ton tai', bbox: [0.9, 0.9, 0.05, 0.05] } },
        { shape: 'MissingShape2', effect: 'fade', trigger: 'with', delay: 100, duration: 300, fingerprint: { name: 'MissingShape2', kind: 'shape', text_norm: '', bbox: [0.9, 0.9, 0.05, 0.05] } }
      ]
    }, {
      slide: 99, effects: [{ shape: 'X', effect: 'fade', trigger: 'click', fingerprint: { name: 'X', kind: 'shape', text_norm: '', bbox: [0, 0, 0, 0] } }]
    }]
  };
  const r1 = patchPptxBuffer(khoBuf, missPlan, { validator, targetFile: 'kho.pptx' });
  assert.equal(r1.report.ok, true, JSON.stringify(r1.report.validation?.errors));
  assert.equal(r1.report.complete, false);
  assert.equal(r1.report.match_stats.unmatched, 2);
  assert.equal(r1.report.unmatched_effects.length, 2);
  assert.deepEqual(r1.report.skipped_plan_slides, [99]);
  assert.equal(r1.report.after.totals.effects, 0); // transition fade vẫn được áp
  assert.equal(r1.report.after.totals.slides_with_transition, 1);
  const v1 = validatePptxBuffer(r1.buffer, { name: 'miss.pptx' });
  assert.equal(v1.ok, true, v1.errors.join('; '));

  const r2 = patchPptxBuffer(khoBuf, missPlan, { validator, autoFallback: true, targetFile: 'kho.pptx' });
  assert.equal(r2.report.ok, true, JSON.stringify(r2.report.validation?.errors));
  assert.equal(r2.report.match_stats.unmatched, 2);
  assert.ok(r2.report.match_stats.fallback_fade > 0);
  assert.ok(r2.report.after.totals.effects >= r2.report.match_stats.fallback_fade);
  assert.equal(r2.report.complete, false);
  const v2 = validatePptxBuffer(r2.buffer, { name: 'fallback.pptx', requireAnimation: true });
  assert.equal(v2.ok, true, v2.errors.join('; '));
  // fallback chỉ chạy trên slide 1 (slide 99 không tồn tại), không đụng slide 2..5
  assert.equal(v2.summary.timing_slides, 1);
  return `unmatched=2, fallback_fade=${r2.report.match_stats.fallback_fade}, skipped=[99]`;
});

await test('plan lỗi/không hợp lệ bị từ chối rõ ràng; shape không khớp được báo unmatched', () => {
  assert.throws(() => patchPptxBuffer(khoBuf, null, { validator }), /mảng 'slides'/);
  const missing = patchPptxBuffer(khoBuf, { slides: [{ slide: 1, effects: [{ shape: 'Không có', effect: 'fade' }] }] }, { validator });
  assert.equal(missing.report.ok, true);
  assert.equal(missing.report.complete, false);
  assert.equal(missing.report.match_stats.unmatched, 1);
  assert.equal(missing.report.after.totals.effects, 0);
  assert.throws(() => patchPptxBuffer(khoBuf, { slides: [{ slide: 1, effects: [{ shape: 'Text 14', effect: 'khong-ho-tro' }] }] }, { validator }), /hiệu ứng không hỗ trợ/);
  assert.throws(() => patchPptxBuffer(khoBuf, { slides: [{ slide: 1, transition: { type: 'fade', speed: 'turbo' }, effects: [] }] }, { validator }), /speed không hợp lệ/);
  return 'null plan/effect lạ/speed lạ throw; shape lạ → unmatched trung thực';
});

await test('CLI: validate-pptx, extract, patch, inspect — mã thoát và file bằng chứng đúng', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pptx-tools-'));
  try {
    const animatedPath = path.join(tmp, 'animated.pptx');
    fs.writeFileSync(animatedPath, animatedKho);
    const strippedPath = path.join(tmp, 'stripped.pptx');
    fs.writeFileSync(strippedPath, stripAnimations(animatedKho, { renumber: 500 }));
    const planPath = path.join(tmp, 'plan.json');
    const patchedPath = path.join(tmp, 'patched.pptx');
    const reportPath = path.join(tmp, 'patch-report.json');
    const valReportPath = path.join(tmp, 'val-report.json');

    let r = runCli('validate-pptx.mjs', [KHO_PPTX, '--json', '--out', valReportPath]);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const valJson = JSON.parse(r.stdout);
    assert.equal(valJson.ok, true);
    assert.equal(JSON.parse(fs.readFileSync(valReportPath, 'utf8')).summary.slides, 5);
    assert.equal(runCli('validate-pptx.mjs', [KHO_PPTX, '--require-animation']).status, 1);
    assert.equal(runCli('validate-pptx.mjs', [KHO_PPTX, '--strict']).status, 1);
    assert.equal(runCli('validate-pptx.mjs', [animatedPath, '--require-animation']).status, 0);
    assert.equal(runCli('validate-pptx.mjs', [animatedPath, '--out', path.join(tmp, 'nested', 'dir', 'rep.json')]).status, 0);
    assert.ok(fs.existsSync(path.join(tmp, 'nested', 'dir', 'rep.json')));
    const brokenPath = path.join(tmp, 'broken.pptx');
    fs.writeFileSync(brokenPath, animatedKho.subarray(0, 500));
    assert.equal(runCli('validate-pptx.mjs', [brokenPath]).status, 1);

    r = runCli('pptx-animation-postprocess.mjs', ['extract', '--source', animatedPath, '--out', planPath]);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const planFile = JSON.parse(fs.readFileSync(planPath, 'utf8'));
    assert.equal(planFile.schema, PLAN_SCHEMA);
    assert.equal(planFile.slides[0].effects.length, 9);

    const sameOut = runCli('pptx-animation-postprocess.mjs', ['patch', '--target', strippedPath, '--plan', planPath, '--out', strippedPath]);
    assert.equal(sameOut.status, 2);

    r = runCli('pptx-animation-postprocess.mjs', ['patch', '--target', strippedPath, '--plan', planPath, '--out', patchedPath, '--report', reportPath]);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.match(r.stdout, /Match shape: name=9/);
    const patchRep = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    assert.equal(patchRep.ok, true);
    assert.equal(patchRep.complete, true);
    assert.equal(patchRep.validation.ok, true);
    assert.equal(runCli('validate-pptx.mjs', [patchedPath, '--require-animation']).status, 0);

    const patched2 = path.join(tmp, 'patched-from-source.pptx');
    r = runCli('pptx-animation-postprocess.mjs', ['patch', '--target', strippedPath, '--source', animatedPath, '--out', patched2]);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.equal(runCli('validate-pptx.mjs', [patched2, '--require-animation']).status, 0);

    r = runCli('pptx-animation-postprocess.mjs', ['inspect', patchedPath, '--json']);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const insp = JSON.parse(r.stdout);
    assert.equal(insp.validation.ok, true);
    assert.equal(insp.analysis.ok, true);
    assert.equal(insp.analysis.totals.effects, 9);
    assert.equal(insp.analysis.totals.slides_with_timing, 1);

    // extract deck không animation vẫn thành công (plan 0 effect) và patch không làm hỏng đích
    const emptyPlan = path.join(tmp, 'empty-plan.json');
    r = runCli('pptx-animation-postprocess.mjs', ['extract', '--source', KHO_PPTX, '--out', emptyPlan]);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.equal(JSON.parse(fs.readFileSync(emptyPlan, 'utf8')).slides.length, 5);
    return 'validate/extract/patch/inspect + các mã thoát 0/1/2 đúng';
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

/* ---------- Tích hợp với deck thật ngoài repo (bỏ qua nếu không có) ---------- */

if (fs.existsSync(REF_PPTX)) {
  await test('REF thật tra-may-motion-2026.pptx: validator PASS strict, 70 effect/10 slide; strip → patch giữ nguyên totals', () => {
    const refBuf = fs.readFileSync(REF_PPTX);
    const vr = validatePptxBuffer(refBuf, { name: 'tra-may-motion-2026.pptx', requireAnimation: true, strict: true });
    assert.equal(vr.ok, true, vr.errors.slice(0, 5).join('; '));
    assert.equal(vr.summary.slides, 10);
    assert.equal(vr.summary.timing_slides, 10);
    assert.equal(vr.summary.transition_slides, 10);
    assert.equal(vr.summary.effects, 70);
    assert.equal(vr.summary.builds, 68);
    assert.equal(vr.warnings.length, 0);
    const refTotals = analyzePptxBuffer(refBuf).totals;
    const plan = extractPlanFromBuffer(refBuf, 'tra-may-motion-2026.pptx');
    assert.equal(plan.slides.reduce((n, s) => n + s.effects.length, 0), 70);

    const stripped = stripAnimations(refBuf, { renumber: 1000 });
    const v0 = validatePptxBuffer(stripped, { name: 'stripped-ref.pptx' });
    assert.equal(v0.ok, true);
    assert.equal(v0.summary.effects, 0);
    const res = patchPptxBuffer(stripped, plan, { validator, targetFile: 'stripped-ref.pptx', sourceFile: 'tra-may-motion-2026.pptx' });
    assert.equal(res.report.ok, true, JSON.stringify(res.report.validation?.errors));
    assert.equal(res.report.validation.ok, true);
    assert.equal(res.report.complete, true);
    assert.equal(res.report.match_stats.name, 70);
    assert.equal(res.report.match_stats.unmatched, 0);
    const outTotals = analyzePptxBuffer(res.buffer).totals;
    assert.equal(outTotals.effects, refTotals.effects);
    assert.deepEqual(outTotals.by_effect, refTotals.by_effect);
    assert.deepEqual(outTotals.by_class, refTotals.by_class);
    assert.deepEqual(outTotals.by_node, refTotals.by_node);
    assert.deepEqual(outTotals.transitions, refTotals.transitions);
    assert.equal(outTotals.timeline_ms, refTotals.timeline_ms);
    assert.equal(outTotals.builds, refTotals.builds);
    const vf = validatePptxBuffer(res.buffer, { name: 'patched-ref.pptx', requireAnimation: true, strict: true });
    assert.equal(vf.ok, true, vf.errors.slice(0, 5).join('; '));
    return `70 effect khớp 100% theo tên; ${outTotals.timeline_ms} ms; strict PASS`;
  });

  await test('REF thật bị đổi tên toàn bộ shape: vẫn khớp 70/70 nhờ text/bbox, totals không đổi', () => {
    const refBuf = fs.readFileSync(REF_PPTX);
    const plan = extractPlanFromBuffer(refBuf, 'tra-may-motion-2026.pptx');
    const before = analyzePptxBuffer(refBuf).totals;
    const renamed = stripAnimations(refBuf, { renumber: 2000, renamePrefix: 'Canva_Export' });
    const res = patchPptxBuffer(renamed, plan, { validator, targetFile: 'renamed-ref.pptx' });
    assert.equal(res.report.ok, true, JSON.stringify(res.report.validation?.errors));
    assert.equal(res.report.match_stats.name, 0);
    assert.equal(res.report.match_stats.unmatched, 0);
    assert.equal(res.report.match_stats.text_exact + res.report.match_stats.text_fuzzy + res.report.match_stats.bbox_iou, 70);
    const after = analyzePptxBuffer(res.buffer).totals;
    assert.equal(after.effects, before.effects);
    assert.deepEqual(after.by_effect, before.by_effect);
    assert.equal(after.timeline_ms, before.timeline_ms);
    return JSON.stringify(res.report.match_stats);
  });
} else {
  skip('REF thật tra-may-motion-2026.pptx', 'không có thư mục AI-GRAPHIC-STUDIO cạnh repo');
}

if (fs.existsSync(MATRIX_PPTX)) {
  await test('REF effect-matrix.pptx: round-trip đủ 9 loại hiệu ứng (27 effect) + tất cả transition', () => {
    const buf = fs.readFileSync(MATRIX_PPTX);
    const plan = extractPlanFromBuffer(buf, 'effect-matrix.pptx');
    const before = analyzePptxBuffer(buf).totals;
    const res = patchPptxBuffer(stripAnimations(buf, { renumber: 500 }), plan, { validator });
    assert.equal(res.report.ok, true, JSON.stringify(res.report.validation?.errors));
    assert.equal(res.report.match_stats.unmatched, 0);
    const after = analyzePptxBuffer(res.buffer).totals;
    assert.deepEqual(after.by_effect, before.by_effect);
    assert.deepEqual(after.transitions, before.transitions);
    assert.equal(after.effects, 27);
    assert.deepEqual(new Set(Object.keys(after.by_effect)), new Set(['appear', 'fade', 'wipe', 'fly-in', 'grow', 'fill-color', 'fade-out', 'disappear', 'motion-path']));
    return `9 loại hiệu ứng, ${Object.keys(after.transitions).length} loại transition giữ nguyên`;
  });
} else {
  skip('REF effect-matrix.pptx', 'không có file mẫu ngoài repo');
}

if (fs.existsSync(CANVA_EXPORT_PPTX)) {
  await test('Bằng chứng Canva export thật: validator PASS nhưng 0 timing/0 transition (đúng hạn chế đã ghi)', () => {
    const buf = fs.readFileSync(CANVA_EXPORT_PPTX);
    const rep = validatePptxBuffer(buf, { name: 'canva-export-template.pptx' });
    assert.equal(rep.ok, true, rep.errors.slice(0, 5).join('; '));
    assert.equal(rep.summary.slides, 2);
    assert.equal(rep.summary.timing_slides, 0);
    assert.equal(rep.summary.transition_slides, 0);
    assert.equal(rep.summary.effects, 0);
    return '2 slide Canva gốc: 0 timing/0 transition → cần post-processor';
  });
} else {
  skip('Canva export thật', 'không có file mẫu ngoài repo');
}

console.log(`\nTổng: ${passed} pass, ${failed} fail, ${skipped} skip`);
process.exit(failed ? 1 : 0);
