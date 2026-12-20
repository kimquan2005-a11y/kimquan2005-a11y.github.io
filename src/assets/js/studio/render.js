/* AI Graphic Studio — trình vẽ cảnh (scene graph) ra canvas 2D.
   Dùng chung cho xem trước, ảnh thu nhỏ, PNG và từng trang PDF. */

import { fontCss } from './scenes.js';

function drawText(ctx, p) {
  const text = p.text == null ? '' : String(p.text);
  if (!text) return;
  ctx.font = fontCss({ font: p.font, weight: p.weight, italic: p.italic, size: p.size });
  ctx.fillStyle = p.color;
  ctx.textBaseline = 'alphabetic';
  const baseline = p.y + (p.h - p.size) / 2 + p.size * 0.8;
  const spacing = p.spacing || 0;
  const align = p.align || 'left';

  if (!spacing) {
    ctx.textAlign = align;
    const x = align === 'center' ? p.x + p.w / 2 : align === 'right' ? p.x + p.w : p.x;
    ctx.fillText(text, x, baseline);
    return;
  }

  /* Giãn chữ thủ công để giống nhau giữa các trình duyệt (canvas letterSpacing còn khác biệt). */
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, chars.length - 1);
  let x = align === 'center' ? p.x + p.w / 2 - total / 2 : align === 'right' ? p.x + p.w - total : p.x;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], x, baseline);
    x += widths[i] + spacing;
  }
}

/**
 * Vẽ scene lên context đã cho. Transform của context phải là scale thuần (scale, 0, 0, scale, 0, 0).
 */
export function drawScene(ctx, scene, scale = 1) {
  const W = scene.width;
  const H = scene.height;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = scene.background;
  ctx.fillRect(0, 0, W, H);

  for (const p of scene.prims) {
    switch (p.type) {
      case 'rect': {
        if (p.rotate) {
          ctx.save();
          ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
          ctx.rotate((p.rotate * Math.PI) / 180);
          ctx.fillStyle = p.fill;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        } else {
          ctx.fillStyle = p.fill;
          ctx.fillRect(p.x, p.y, p.w, p.h);
        }
        break;
      }
      case 'line': {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.width || 1;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(p.x1, p.y1);
        ctx.lineTo(p.x2, p.y2);
        ctx.stroke();
        break;
      }
      case 'circle': {
        ctx.beginPath();
        ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
        if (p.fill) {
          ctx.fillStyle = p.fill;
          ctx.fill();
        }
        if (p.stroke) {
          ctx.strokeStyle = p.stroke;
          ctx.lineWidth = p.strokeWidth || 1;
          ctx.stroke();
        }
        break;
      }
      case 'text': {
        drawText(ctx, p);
        break;
      }
      default:
        break;
    }
  }
  ctx.restore();
}

/**
 * Vẽ scene vào canvas (đặt lại kích thước pixel theo scale). Trả về canvas.
 */
export function renderScene(scene, canvas, scale = 1) {
  const pixelW = Math.max(1, Math.round(scene.width * scale));
  const pixelH = Math.max(1, Math.round(scene.height * scale));
  if (canvas.width !== pixelW) canvas.width = pixelW;
  if (canvas.height !== pixelH) canvas.height = pixelH;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, pixelW, pixelH);
  ctx.restore();
  drawScene(ctx, scene, scale);
  return canvas;
}

export function canvasToBlob(canvas, type = 'image/png', quality) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Trình duyệt không tạo được tệp từ canvas.'));
        },
        type,
        quality
      );
    } catch (error) {
      reject(error);
    }
  });
}
