// The comic-ink kit the big pictures (title and game over, in cover-lunge.js) are drawn with:
// smooth inked shapes, rim light, halftone dots, a torch flare, banknotes, heavy lettering.

const INK = '#0a0705';
const AMBER = '#ffb52e';
const CREAM = '#f6ecd4';
const CASH = '#3fd07e';
const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';

/** A closed smooth curve through the points (Catmull-Rom as Béziers). */
export function smooth(ctx, pts) {
  const n = pts.length;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  ctx.closePath();
}

export function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

/** Fill a shape, then ink its edge. */
export function inked(ctx, shape, fill, width = 6) {
  shape();
  ctx.fillStyle = fill;
  ctx.fill();
  if (width > 0) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

/** A rim of light along a shape's edge on the side the light comes from ((lx, ly) points to the light). */
export function rim(ctx, shape, lx, ly, width, color = AMBER) {
  ctx.save();
  shape();
  ctx.clip();
  ctx.translate(-lx * width, -ly * width);
  shape();
  ctx.translate(lx * width, ly * width);
  ctx.rect(-4000, -4000, 8000, 8000);
  ctx.fillStyle = color;
  ctx.fill('evenodd');
  ctx.restore();
}

/** Halftone dots over a box (inside the current clip), each of radius `size(x, y)`. */
export function dots(ctx, x0, y0, x1, y1, step, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let y = y0; y <= y1; y += step) {
    for (let x = x0 + (Math.round((y - y0) / step) % 2 ? step / 2 : 0); x <= x1; x += step) {
      const r = size(x, y);
      if (r <= 0.2) continue;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

/** A hot torch flare: a white star in an amber halo. */
export function flare(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
  g.addColorStop(0, 'rgba(255,255,245,1)');
  g.addColorStop(0.25, 'rgba(255,226,150,0.9)');
  g.addColorStop(1, 'rgba(255,170,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + 0.2;
    const d = i % 2 ? r * 0.22 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

/** A banknote sticking out, green with a pale band. */
export function note(ctx, x, y, w, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const h = w * 0.5;
  ctx.fillStyle = CASH;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(-w / 2, -h, w, h * 1.3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#eafff1';
  ctx.fillRect(-w * 0.1, -h, w * 0.2, h * 1.3);
  ctx.restore();
}

/** Heavy comic lettering: an ink drop, an ink edge, a fill, leaning forward. */
export function letters(ctx, text, x, y, size, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, -0.12, 1, 0, 0);
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.strokeText(text, size * 0.07, size * 0.08);
  ctx.fillText(text, size * 0.07, size * 0.08);
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function caption(ctx, text, x, y, size, fill = CREAM) {
  ctx.save();
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.28;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}
