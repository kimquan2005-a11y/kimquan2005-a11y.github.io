#!/usr/bin/env node
/* Hậu xử lý OOXML animation cho PPTX xuất từ Canva MCP (hoặc bất kỳ deck nào bị mất timing).
   Tách rõ 2 lớp:
     - Nội dung/bố cục: Canva MCP / deck đích (file .pptx được patch giữ nguyên toàn bộ part khác)
     - Animation OOXML: kế hoạch trích từ deck nguồn (--source) hoặc file plan JSON (--plan),
       được chèn lại thành <p:transition> + <p:timing> đúng thứ tự schema.
   Lệnh:
     node scripts/pptx-animation-postprocess.mjs extract --source animated.pptx --out plan.json
     node scripts/pptx-animation-postprocess.mjs patch --target canva-export.pptx --plan plan.json --out patched.pptx [--report report.json] [--no-validate] [--no-replace]
     node scripts/pptx-animation-postprocess.mjs patch --target canva-export.pptx --source animated.pptx --out patched.pptx [--auto-fallback] ...
     node scripts/pptx-animation-postprocess.mjs inspect <file.pptx> [--json]
   Không cần PowerPoint, Canva token hay gói npm ngoài (chỉ node:zlib + node:fs). */
import fs from 'node:fs';
import path from 'node:path';
import {
  extractPlanFromBuffer, patchPptxBuffer, analyzePptxBuffer, PLAN_SCHEMA
} from './lib/pptx-animations.mjs';
import { validatePptxBuffer, formatValidationSummary } from './lib/pptx-validate.mjs';

function usage(code = 2) {
  console.error(`Dùng:
  node scripts/pptx-animation-postprocess.mjs extract --source <animated.pptx> --out <plan.json>
  node scripts/pptx-animation-postprocess.mjs patch --target <canva-export.pptx> (--plan <plan.json> | --source <animated.pptx>) --out <patched.pptx> [--report <report.json>] [--auto-fallback] [--no-replace] [--no-validate]
  node scripts/pptx-animation-postprocess.mjs inspect <file.pptx> [--json]

Ghi chú: script chỉ hậu xử lý OOXML animation; nội dung/bố cục do Canva MCP hoặc deck đích quyết định.`);
  process.exit(code);
}

function parse(argv) {
  const cmd = argv[0];
  const opts = { cmd, flags: new Set(), values: {}, positional: [] };
  for (let i = 1; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--json') opts.flags.add('json');
    else if (a === '--auto-fallback') opts.flags.add('auto-fallback');
    else if (a === '--no-replace') opts.flags.add('no-replace');
    else if (a === '--no-validate') opts.flags.add('no-validate');
    else if (a === '--help' || a === '-h') usage(0);
    else if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = argv[i + 1];
      if (val == null || val.startsWith('--')) { console.error(`Thiếu giá trị cho --${key}`); usage(2); }
      opts.values[key] = val;
      i += 1;
    } else opts.positional.push(a);
  }
  return opts;
}

function readFileOrDie(p, label) {
  const abs = path.resolve(p);
  if (!fs.existsSync(abs)) { console.error(`Không tìm thấy ${label}: ${abs}`); process.exit(2); }
  return { abs, buffer: fs.readFileSync(abs) };
}

function writeJson(p, data) {
  if (!p) return;
  const abs = path.resolve(p);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function ensureOutDir(p) {
  const abs = path.resolve(p);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  return abs;
}

const opts = parse(process.argv.slice(2));
if (!opts.cmd) usage(2);

if (opts.cmd === 'extract') {
  const srcPath = opts.values.source;
  const outPath = opts.values.out;
  if (!srcPath || !outPath) { console.error('extract cần --source và --out'); usage(2); }
  const { abs, buffer } = readFileOrDie(srcPath, 'tệp nguồn');
  let plan;
  try {
    plan = extractPlanFromBuffer(buffer, path.basename(abs));
  } catch (e) {
    console.error(`Không trích được animation plan: ${e.message}`);
    process.exit(1);
  }
  writeJson(outPath, plan);
  const eff = plan.slides.reduce((n, s) => n + s.effects.length, 0);
  console.log(`Đã trích plan: ${plan.slides.length} slide, ${eff} effect → ${outPath}`);
  console.log(`  ${plan.source_summary}`);
  if (eff === 0) console.log('  CẢNH BÁO: nguồn không có effect nào (chỉ có thể có transition hoặc deck không animation).');
  process.exit(0);
}

if (opts.cmd === 'inspect') {
  const file = opts.positional[0];
  if (!file) usage(2);
  const { abs, buffer } = readFileOrDie(file, 'tệp PPTX');
  const analysis = analyzePptxBuffer(buffer);
  const validation = validatePptxBuffer(buffer, { name: file });
  if (opts.flags.has('json')) {
    process.stdout.write(JSON.stringify({ file, analysis, validation }, null, 2) + '\n');
  } else {
    console.log(formatValidationSummary(validation));
    console.log(`  Phân tích: ok=${analysis.ok}, ${analysis.totals.slides} slide, ${analysis.totals.effects} effect, ${analysis.totals.groups} group, timeline ${analysis.totals.timeline_ms} ms`);
    for (const s of validation.slides) {
      console.log(`  Slide ${s.slide}: ${s.shapes} shape, transition=${s.transition?.type ?? '—'}, timing effect=${s.timing?.effects ?? 0}, groups=${s.timing?.groups ?? 0}, issues=${s.issues.length}`);
    }
  }
  process.exit(validation.ok ? 0 : 1);
}

if (opts.cmd === 'patch') {
  const targetPath = opts.values.target;
  const outPath = opts.values.out;
  const planPath = opts.values.plan;
  const sourcePath = opts.values.source;
  const reportPath = opts.values.report;
  if (!targetPath || !outPath || (!planPath && !sourcePath)) {
    console.error('patch cần --target, --out và (--plan hoặc --source)');
    usage(2);
  }
  if (planPath && sourcePath) { console.error('Chỉ truyền một trong --plan hoặc --source'); usage(2); }
  const target = readFileOrDie(targetPath, 'tệp đích');
  if (path.resolve(outPath) === target.abs) {
    console.error('--out không được trùng --target (giữ nguyên tệp gốc Canva để đối chiếu)');
    process.exit(2);
  }
  let plan;
  let sourceFile = '';
  if (planPath) {
    const raw = readFileOrDie(planPath, 'plan JSON');
    try {
      plan = JSON.parse(raw.buffer.toString('utf8'));
    } catch (e) {
      console.error(`Plan JSON không hợp lệ: ${e.message}`);
      process.exit(2);
    }
    sourceFile = plan.source_file || path.basename(raw.abs);
  } else {
    const src = readFileOrDie(sourcePath, 'tệp nguồn animation');
    try {
      plan = extractPlanFromBuffer(src.buffer, path.basename(src.abs));
    } catch (e) {
      console.error(`Không trích được plan từ nguồn: ${e.message}`);
      process.exit(1);
    }
    sourceFile = path.basename(src.abs);
  }
  if (plan.schema && plan.schema !== PLAN_SCHEMA) {
    console.error(`Schema plan không hỗ trợ: ${JSON.stringify(plan.schema)} (cần ${PLAN_SCHEMA})`);
    process.exit(2);
  }
  let result;
  try {
    result = patchPptxBuffer(target.buffer, plan, {
      autoFallback: opts.flags.has('auto-fallback'),
      replace: !opts.flags.has('no-replace'),
      targetFile: path.basename(target.abs),
      sourceFile,
      outputFile: path.basename(outPath),
      runValidate: !opts.flags.has('no-validate'),
      validator: { validatePptxBuffer },
      validateOpts: {
        requireAnimation: !opts.flags.has('no-validate') && plan.slides?.some?.((s) => (s.effects?.length || 0) > 0 || s.transition)
      }
    });
  } catch (e) {
    console.error(`Hậu xử lý thất bại: ${e.message}`);
    if (e.stack && process.env.DEBUG) console.error(e.stack);
    process.exit(1);
  }
  const outAbs = ensureOutDir(outPath);
  fs.writeFileSync(outAbs, result.buffer);
  const report = result.report;
  if (reportPath) writeJson(reportPath, report);
  console.log(`Đã ghi PPTX hậu xử lý: ${outPath} (${result.buffer.length} bytes)`);
  console.log(`  Trước: ${report.before.summary}`);
  console.log(`  Sau:   ${report.after.summary}`);
  const matchLine = Object.entries(report.match_stats).map(([k, v]) => `${k}=${v}`).join(', ');
  console.log(`  Match shape: ${matchLine}${report.complete ? '' : ' — KHÔNG ĐẦY ĐỦ (có effect/slide không map được)'}`);
  if (report.unmatched_effects.length) {
    console.log(`  CẢNH BÁO: ${report.unmatched_effects.length} effect không khớp shape đích (bỏ qua${opts.flags.has('auto-fallback') ? ' hoặc fallback fade' : ''}):`);
    for (const u of report.unmatched_effects.slice(0, 10)) console.log(`    - slide ${u.slide} #${u.effect_index}: ${u.effect} trên shape "${u.original_shape}" (${u.text_preview || 'không chữ'})`);
  }
  if (report.skipped_plan_slides.length) console.log(`  CẢNH BÁO: slide trong plan vượt quá số slide đích: ${report.skipped_plan_slides.join(', ')}`);
  if (report.validation) {
    console.log(`  Validate sau patch: ${report.validation.ok ? 'PASS' : 'FAIL'} — ${report.validation.summary.checks_passed} pass / ${report.validation.summary.checks_failed} fail`);
    for (const e of report.validation.errors) console.log(`    ERROR ${e}`);
  } else {
    console.log('  Validate sau patch: bỏ qua (--no-validate)');
  }
  if (reportPath) console.log(`  Báo cáo JSON: ${reportPath}`);
  process.exit(report.ok ? 0 : 1);
}

console.error(`Lệnh không hỗ trợ: ${opts.cmd}`);
usage(2);
