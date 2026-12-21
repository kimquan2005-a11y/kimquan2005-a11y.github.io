#!/usr/bin/env node
/* Kiểm tra tự động tệp .pptx: ZIP/CRC, OPC, relationships, XML well-formed,
   PresentationML shape id, transition/timing/bldLst.
   Dùng:
     node scripts/validate-pptx.mjs <file.pptx> [--require-animation] [--json] [--out report.json]
   Exit code 0 = không lỗi cấu trúc; 1 = có lỗi (hoặc không đọc được tệp). */
import fs from 'node:fs';
import path from 'node:path';
import { validatePptxBuffer, formatValidationSummary } from './lib/pptx-validate.mjs';

const args = process.argv.slice(2);
let file = null;
let asJson = false;
let outFile = null;
let requireAnimation = false;
let strict = false;
for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a === '--json') asJson = true;
  else if (a === '--require-animation') requireAnimation = true;
  else if (a === '--strict') strict = true;
  else if (a === '--out') { outFile = args[i + 1] || null; i += 1; }
  else if (a === '--help' || a === '-h') {
    console.log('Dùng: node scripts/validate-pptx.mjs <file.pptx> [--require-animation] [--strict] [--json] [--out report.json]');
    process.exit(0);
  } else if (a.startsWith('--out=')) outFile = a.slice(6);
  else if (a.startsWith('-')) { console.error(`Tham số lạ: ${a}`); process.exit(2); }
  else if (!file) file = a;
  else { console.error(`Tham số vị trí thừa: ${a}`); process.exit(2); }
}
if (!file) {
  console.error('Thiếu đường dẫn tệp .pptx. Dùng: node scripts/validate-pptx.mjs <file.pptx> [--require-animation] [--strict] [--json] [--out report.json]');
  process.exit(2);
}
const abs = path.resolve(file);
if (!fs.existsSync(abs)) {
  console.error(`Không tìm thấy tệp: ${abs}`);
  process.exit(2);
}
let report;
try {
  const buffer = fs.readFileSync(abs);
  report = validatePptxBuffer(buffer, { name: file, requireAnimation, strict });
} catch (e) {
  console.error(`Lỗi khi kiểm tra: ${e.message}`);
  process.exit(2);
}
if (outFile) {
  const outAbs = path.resolve(outFile);
  fs.mkdirSync(path.dirname(outAbs), { recursive: true });
  fs.writeFileSync(outAbs, JSON.stringify(report, null, 2) + '\n', 'utf8');
}
if (asJson) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
else console.log(formatValidationSummary(report) + (outFile ? `\n  Đã ghi báo cáo JSON: ${outFile}` : ''));
process.exit(report.ok ? 0 : 1);
