/* AI Graphic Studio — xuất tệp thật phía trình duyệt.
   - PNG: ảnh độ phân giải gốc (1080×1350, 1080×1620, 1920×1080).
   - PDF: ảnh raster (JPEG chất lượng cao) từng trang/slide, khổ tỉ lệ 1px = 0.5pt.
   - PPTX: shape + text box native cho toàn bộ slide (kèm speaker notes), font thay thế
     Georgia / Arial / Consolas. Thư viện jsPDF & PptxGenJS chỉ tải khi bấm xuất. */

import { totalPages, slugify } from './store.js';
import { buildScene, makeMeasurer } from './scenes.js';
import { renderScene, canvasToBlob } from './render.js';

const VENDOR = {
  jspdf: 'assets/vendor/jspdf.umd.min.js',
  pptx: 'assets/vendor/pptxgen.bundle.js'
};

const scriptPromises = new Map();
let measurer = null;

function getMeasurer() {
  if (!measurer) measurer = makeMeasurer();
  return measurer;
}

let fontsPromise = null;

/** Nạp đủ các mặt chữ cần cho canvas trước khi đo & vẽ (tránh đo bằng font dự phòng). */
export function ensureFonts() {
  if (fontsPromise) return fontsPromise;
  fontsPromise = (async () => {
    if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
    const specs = [
      '400 24px "Be Vietnam Pro"',
      '500 24px "Be Vietnam Pro"',
      '600 24px "Be Vietnam Pro"',
      '700 24px "Be Vietnam Pro"',
      'italic 400 24px "Be Vietnam Pro"',
      '400 24px "Playfair Display"',
      '500 24px "Playfair Display"',
      '600 24px "Playfair Display"',
      '700 24px "Playfair Display"',
      'italic 400 24px "Playfair Display"',
      'italic 600 24px "Playfair Display"',
      'italic 700 24px "Playfair Display"'
    ];
    const sample = 'Trà Mây sương núi 0123456789';
    try {
      await Promise.allSettled(specs.map((spec) => document.fonts.load(spec, sample)));
      await document.fonts.ready;
    } catch {
      /* font lỗi thì canvas dùng font dự phòng, không chặn xuất tệp */
    }
  })();
  return fontsPromise;
}

function loadVendor(key) {
  const src = VENDOR[key];
  if (!src) return Promise.reject(new Error('Thư viện xuất không hợp lệ.'));
  if (scriptPromises.has(key)) return scriptPromises.get(key);
  const existing = document.querySelector(`script[data-ags-vendor="${key}"]`);
  if (existing && existing.dataset.loaded === '1') {
    const done = Promise.resolve();
    scriptPromises.set(key, done);
    return done;
  }
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.agsVendor = key;
    script.onload = () => {
      script.dataset.loaded = '1';
      resolve();
    };
    script.onerror = () => {
      scriptPromises.delete(key);
      script.remove();
      reject(new Error(`Không tải được thư viện xuất ${key === 'jspdf' ? 'PDF' : 'PPTX'} (${src}).`));
    };
    document.head.appendChild(script);
  });
  scriptPromises.set(key, promise);
  return promise;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  /* Thu hồi URL sau khi trình duyệt kịp bắt đầu tải. */
  setTimeout(() => URL.revokeObjectURL(url), 20000);
}

function sceneCanvas(scene, scale = 1) {
  const canvas = document.createElement('canvas');
  return renderScene(scene, canvas, scale);
}

function stampNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function baseName(project) {
  return slugify(project.name || 'du-an');
}

export function exportFilename(project, kind, pageIndex = 0) {
  const base = baseName(project);
  if (kind === 'png') {
    const part = project.type === 'slides' ? `slide-${String(pageIndex + 1).padStart(2, '0')}` : project.type;
    return `${base}-${part}.png`;
  }
  if (kind === 'pdf') return `${base}.pdf`;
  if (kind === 'pptx') return `${base}.pptx`;
  return base;
}

/* ---------- PNG ---------- */

export async function exportPNG(project, pageIndex = 0, { download = true } = {}) {
  await ensureFonts();
  const pages = totalPages(project);
  const index = Math.max(0, Math.min(pageIndex, pages - 1));
  const scene = buildScene(project, index, getMeasurer());
  const canvas = sceneCanvas(scene, 1);
  const blob = await canvasToBlob(canvas, 'image/png');
  const filename = exportFilename(project, 'png', index);
  if (download) downloadBlob(blob, filename);
  return { filename, bytes: blob.size, pages: 1, width: canvas.width, height: canvas.height, mime: 'image/png', blob };
}

/* ---------- PDF (raster) ---------- */

export async function exportPDF(project, { download = true } = {}) {
  await ensureFonts();
  await loadVendor('jspdf');
  const jsPDF = window.jspdf && window.jspdf.jsPDF;
  if (typeof jsPDF !== 'function') throw new Error('Thư viện PDF đã tải nhưng không khởi tạo được.');

  const pages = totalPages(project);
  const first = buildScene(project, 0, getMeasurer());
  const PT = 0.5;
  const wPt = +(first.width * PT).toFixed(2);
  const hPt = +(first.height * PT).toFixed(2);
  const orientation = wPt > hPt ? 'landscape' : 'portrait';
  const doc = new jsPDF({ orientation, unit: 'pt', format: [wPt, hPt], compress: true });

  for (let i = 0; i < pages; i += 1) {
    const scene = i === 0 ? first : buildScene(project, i, getMeasurer());
    const canvas = sceneCanvas(scene, 1);
    const jpeg = canvas.toDataURL('image/jpeg', 0.92);
    if (i > 0) doc.addPage([wPt, hPt], orientation);
    doc.addImage(jpeg, 'JPEG', 0, 0, wPt, hPt, `trang-${i + 1}`, 'FAST');
  }
  try {
    doc.setProperties({ title: project.name.slice(0, 120), subject: 'AI Graphic Studio', creator: 'AI Graphic Studio' });
  } catch {
    /* metadata không bắt buộc */
  }
  const blob = doc.output('blob');
  const filename = exportFilename(project, 'pdf');
  if (download) downloadBlob(blob, filename);
  return { filename, bytes: blob.size, pages, width: first.width, height: first.height, mime: 'application/pdf', blob };
}

/* ---------- PPTX (native shapes + text, kèm notes) ---------- */

const FONT_PPTX = { display: 'Georgia', sans: 'Arial', mono: 'Consolas' };
const PT_PER_PX = 0.5; /* 1920px = 960pt = 13,333in; 1px = 0.5pt */
const IN_PER_PX = PT_PER_PX / 72;

function hex(color) {
  return String(color || '#000000').replace('#', '').toUpperCase();
}

function addLineRect(slide, pptx, p) {
  const width = Math.max(0.5, p.width || 1);
  const dx = p.x2 - p.x1;
  const dy = p.y2 - p.y1;
  const len = Math.hypot(dx, dy);
  if (!len) return;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (Math.abs(dy) < 0.001 || Math.abs(dx) < 0.001) {
    /* ngang/dọc: hình chữ nhật mảnh, khớp đầu nét butt của canvas */
    let left;
    let top;
    let w;
    let h;
    if (Math.abs(dy) < 0.001) {
      left = Math.min(p.x1, p.x2);
      top = p.y1 - width / 2;
      w = Math.abs(dx);
      h = width;
    } else {
      left = p.x1 - width / 2;
      top = Math.min(p.y1, p.y2);
      w = width;
      h = Math.abs(dy);
    }
    slide.addShape(pptx.ShapeType.rect, {
      x: left * IN_PER_PX,
      y: top * IN_PER_PX,
      w: Math.max(w * IN_PER_PX, 0.005),
      h: Math.max(h * IN_PER_PX, 0.005),
      fill: { color: hex(p.color) },
      line: { type: 'none' }
    });
    return;
  }
  slide.addShape(pptx.ShapeType.rect, {
    x: Math.min(p.x1, p.x2) * IN_PER_PX,
    y: Math.min(p.y1, p.y2) * IN_PER_PX,
    w: (len * IN_PER_PX),
    h: (width * IN_PER_PX),
    rotate: angle,
    fill: { color: hex(p.color) },
    line: { type: 'none' }
  });
}

function addSceneToSlide(pptx, slide, scene) {
  for (const p of scene.prims) {
    switch (p.type) {
      case 'rect': {
        slide.addShape(pptx.ShapeType.rect, {
          x: p.x * IN_PER_PX,
          y: p.y * IN_PER_PX,
          w: p.w * IN_PER_PX,
          h: p.h * IN_PER_PX,
          fill: { color: hex(p.fill) },
          line: { type: 'none' },
          rotate: p.rotate || 0
        });
        break;
      }
      case 'line': {
        addLineRect(slide, pptx, p);
        break;
      }
      case 'circle': {
        const opts = {
          x: (p.cx - p.r) * IN_PER_PX,
          y: (p.cy - p.r) * IN_PER_PX,
          w: p.r * 2 * IN_PER_PX,
          h: p.r * 2 * IN_PER_PX,
          fill: p.fill ? { color: hex(p.fill) } : { type: 'none' },
          line: p.stroke
            ? { color: hex(p.stroke), width: Math.max(0.25, (p.strokeWidth || 1) * PT_PER_PX) }
            : { type: 'none' }
        };
        slide.addShape(pptx.ShapeType.ellipse, opts);
        break;
      }
      case 'text': {
        const text = p.text == null ? '' : String(p.text);
        if (!text) break;
        const opts = {
          x: p.x * IN_PER_PX,
          y: p.y * IN_PER_PX,
          w: p.w * IN_PER_PX,
          h: Math.max(p.h * IN_PER_PX, (p.size * PT_PER_PX * 1.25) / 72),
          fontFace: FONT_PPTX[p.font] || 'Arial',
          fontSize: +(p.size * PT_PER_PX).toFixed(2),
          color: hex(p.color),
          bold: (p.weight || 400) >= 600,
          italic: Boolean(p.italic),
          align: p.align || 'left',
          valign: 'top',
          margin: 0,
          wrap: false,
          fit: 'none',
          isTextBox: true,
          line: { type: 'none' },
          fill: { type: 'none' },
          lang: 'vi-VN',
          breakLine: false
        };
        if (p.spacing) opts.charSpacing = +(p.spacing * PT_PER_PX).toFixed(2);
        slide.addText(text, opts);
        break;
      }
      default:
        break;
    }
  }
}

export async function exportPPTX(project, { download = true } = {}) {
  await ensureFonts();
  await loadVendor('pptx');
  const PptxGenJS = window.PptxGenJS;
  if (typeof PptxGenJS !== 'function') throw new Error('Thư viện PPTX đã tải nhưng không khởi tạo được.');

  const pages = totalPages(project);
  const first = buildScene(project, 0, getMeasurer());
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'AGS_CUSTOM', width: first.width * IN_PER_PX, height: first.height * IN_PER_PX });
  pptx.layout = 'AGS_CUSTOM';
  pptx.author = 'AI Graphic Studio';
  pptx.company = 'AI Graphic Studio';
  pptx.subject = project.name.slice(0, 120);
  pptx.theme = { headFontFace: 'Georgia', bodyFontFace: 'Arial' };

  for (let i = 0; i < pages; i += 1) {
    const scene = i === 0 ? first : buildScene(project, i, getMeasurer());
    const slide = pptx.addSlide();
    slide.background = { color: hex(scene.background) };
    addSceneToSlide(pptx, slide, scene);
    if (scene.notes && scene.notes.trim()) slide.addNotes(scene.notes);
  }

  const output = await pptx.write({ outputType: 'blob' });
  const blob =
    output instanceof Blob
      ? output
      : new Blob([output], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  const filename = exportFilename(project, 'pptx');
  if (download) downloadBlob(blob, filename);
  return {
    filename,
    bytes: blob.size,
    pages,
    width: first.width,
    height: first.height,
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    blob
  };
}

/* Ảnh xem trước JPEG cho Kho sản phẩm: vẽ đúng scene của trang/slide được chọn ở bề rộng ~560px. */

export async function makeThumbJpeg(project, pageIndex = 0, width = 560) {
  await ensureFonts();
  const pages = totalPages(project);
  const index = Math.max(0, Math.min(pageIndex, pages - 1));
  const scene = buildScene(project, index, getMeasurer());
  const scale = Math.min(1, Math.max(0.05, width / scene.width));
  const canvas = sceneCanvas(scene, scale);
  return canvasToBlob(canvas, 'image/jpeg', 0.84);
}

export { downloadBlob, stampNow };
