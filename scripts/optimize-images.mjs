// Tối ưu ảnh mẫu thật từ AI-GRAPHIC-STUDIO (chỉ đọc nguồn) -> WebP nhiều kích thước.
// Chạy: npm run optimize:images
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const studioRoot = process.env.STUDIO_ROOT || path.resolve(projectRoot, '../../../AI-GRAPHIC-STUDIO');
const outDir = path.join(projectRoot, 'src/assets/img');
const evidenceDir = path.join(projectRoot, 'docs/evidence');

const C = path.join(studioRoot, 'projects/tra-may-campaign/exports');
const M = path.join(studioRoot, 'projects/tra-may-motion/work/previews');

const jobs = [
  // Poster
  { src: path.join(C, 'poster-1080x1350.png'), out: 'poster-tra-may-1400.webp', width: 1400, quality: 84 },
  { src: path.join(C, 'poster-1080x1350.png'), out: 'poster-tra-may-800.webp', width: 800, quality: 82 },
  // Banner
  { src: path.join(C, 'facebook-banner-1200x628.png'), out: 'banner-tra-may-1600.webp', width: 1600, quality: 84 },
  { src: path.join(C, 'facebook-banner-1200x628.png'), out: 'banner-tra-may-900.webp', width: 900, quality: 82 },
  // Infographic
  { src: path.join(C, 'infographic-1080x1620.png'), out: 'infographic-tra-may-1080.webp', width: 1080, quality: 82 },
  { src: path.join(C, 'infographic-1080x1620.png'), out: 'infographic-tra-may-640.webp', width: 640, quality: 80 },
  // Brand identity
  { src: path.join(C, 'brand-identity-sheet.png'), out: 'brand-sheet-1200.webp', width: 1200, quality: 86 },
  { src: path.join(C, 'brand-identity-sheet.png'), out: 'brand-sheet-800.webp', width: 800, quality: 84 },
  { src: path.join(C, 'logo-light-on-pine-2080.png'), out: 'logo-on-pine-1200.webp', width: 1200, quality: 88 },
  { src: path.join(C, 'logo-primary-1800.png'), out: 'logo-primary-1000.webp', width: 1000, quality: 88 },
  // Catalogue
  { src: path.join(C, 'catalogue-page-1.png'), out: 'catalogue-1-1200.webp', width: 1200, quality: 82 },
  { src: path.join(C, 'catalogue-page-1.png'), out: 'catalogue-1-720.webp', width: 720, quality: 80 },
  { src: path.join(C, 'catalogue-page-3.png'), out: 'catalogue-3-1200.webp', width: 1200, quality: 82 },
  { src: path.join(C, 'catalogue-page-3.png'), out: 'catalogue-3-720.webp', width: 720, quality: 80 },
  // Presentation
  { src: path.join(C, 'slide-01.png'), out: 'slide-cover-1600.webp', width: 1600, quality: 84 },
  { src: path.join(C, 'slide-01.png'), out: 'slide-cover-900.webp', width: 900, quality: 82 },
  { src: path.join(C, 'slide-04.png'), out: 'slide-chart-1600.webp', width: 1600, quality: 84 },
  { src: path.join(C, 'slide-04.png'), out: 'slide-chart-900.webp', width: 900, quality: 82 },
  // Motion deck
  { src: path.join(M, 'slide-01.png'), out: 'motion-cover-1600.webp', width: 1600, quality: 84 },
  { src: path.join(M, 'slide-01.png'), out: 'motion-cover-900.webp', width: 900, quality: 82 },
  { src: path.join(M, 'slide-07.png'), out: 'motion-quote-1600.webp', width: 1600, quality: 84 },
  { src: path.join(M, 'slide-07.png'), out: 'motion-quote-900.webp', width: 900, quality: 82 },
];

await mkdir(outDir, { recursive: true });
await mkdir(evidenceDir, { recursive: true });

const manifest = [];
let totalBytes = 0;
for (const job of jobs) {
  const dest = path.join(outDir, job.out);
  const info = await sharp(job.src)
    .rotate()
    .resize({ width: job.width, withoutEnlargement: true })
    .webp({ quality: job.quality, effort: 5, smartSubsample: true })
    .toFile(dest);
  const st = await sharp(dest).metadata();
  totalBytes += info.size;
  manifest.push({
    output: `src/assets/img/${job.out}`,
    source: path.relative(studioRoot, job.src).replaceAll('\\', '/'),
    width: st.width,
    height: st.height,
    format: st.format,
    bytes: info.size,
  });
  console.log(`${job.out.padEnd(32)} ${String(st.width).padStart(4)}x${String(st.height).padEnd(4)} ${(info.size / 1024).toFixed(1)} KB`);
}

// Ảnh mark trong suốt cho phần nhận diện (giữ alpha)
const markOut = 'logo-mark-480.webp';
const markInfo = await sharp(path.join(C, 'logo-mark-960.png'))
  .resize({ width: 480, withoutEnlargement: true })
  .webp({ quality: 88, alphaQuality: 100 })
  .toFile(path.join(outDir, markOut));
const markMeta = await sharp(path.join(outDir, markOut)).metadata();
totalBytes += markInfo.size;
manifest.push({
  output: `src/assets/img/${markOut}`,
  source: 'projects/tra-may-campaign/exports/logo-mark-960.png',
  width: markMeta.width,
  height: markMeta.height,
  format: markMeta.format,
  bytes: markInfo.size,
});
console.log(`${markOut.padEnd(32)} ${String(markMeta.width).padStart(4)}x${String(markMeta.height).padEnd(4)} ${(markInfo.size / 1024).toFixed(1)} KB`);

await writeFile(
  path.join(evidenceDir, 'image-optimization.json'),
  JSON.stringify({ generated_at: new Date().toISOString(), studioRoot, total_bytes: totalBytes, outputs: manifest }, null, 2),
  'utf8'
);
console.log(`Tổng: ${manifest.length} ảnh WebP, ${(totalBytes / 1024).toFixed(1)} KB`);
