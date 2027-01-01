// The title screen: HALF faces us, chest up, the half-black half-white plate huge and the eyes
// alive in its slits, the hood solid black against an amber disc, one glove holding a banded brick
// of cash, the stuffed holdalls heaped behind. A guard in silhouette at the left swings his torch;
// the beam just misses the hood. LAST QUARTER on two lines, the hook, a 60-second line.

const INK = '#0a0705';
const INK2 = '#1c1410';
const AMBER = '#ffb52e';
const HOT = '#fff2cc';
const CREAM = '#f6ecd4';
const NIGHT = '#16203a';
const CASH = '#3fd07e';
const CASH_DARK = '#1f8a4e';
const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';

/** The guard's torch on the cover, and its beam (angle, half-width). */
const GUARD = { x: 120, y: 470, s: 1.05 };
const TORCH = { x: GUARD.x + 352 * GUARD.s, y: GUARD.y + 25 * GUARD.s, angle: -1.1, half: 0.15 };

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

/** A torch beam: a cream wedge from (x, y) along angle a, half-width h, length len, with halftone. */
function beam(ctx, x, y, a, h, len) {
  const pts = [[x, y], [x + Math.cos(a - h) * len, y + Math.sin(a - h) * len], [x + Math.cos(a + h) * len, y + Math.sin(a + h) * len]];
  ctx.save();
  poly(ctx, pts);
  const g = ctx.createRadialGradient(x, y, 4, x, y, len);
  g.addColorStop(0, 'rgba(255,255,248,1)');
  g.addColorStop(0.45, 'rgba(255,244,205,0.92)');
  g.addColorStop(1, 'rgba(255,214,130,0.55)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  dots(ctx, Math.min(x, pts[1][0], pts[2][0]) - 10, Math.min(y, pts[1][1], pts[2][1]) - 10, Math.max(x, pts[1][0], pts[2][0]) + 10, Math.max(y, pts[1][1], pts[2][1]) + 10, 13,
    (px, py) => { const d = Math.hypot(px - x, py - y) / len; return d < 0.25 ? 0 : 0.6 + 3.6 * (d - 0.25); }, 'rgba(160,80,10,0.35)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,236,180,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts[1][0], pts[1][1]);
  ctx.lineTo(x, y);
  ctx.lineTo(pts[2][0], pts[2][1]);
  ctx.stroke();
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

/** The night behind: a huge amber disc behind the head, halftone falling off from it. */
function backdrop(ctx, w, h, disc) {
  ctx.fillStyle = NIGHT;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(disc.x, disc.y, disc.r * 0.2, disc.x, disc.y, disc.r * 2.6);
  g.addColorStop(0, 'rgba(60,40,30,0)');
  g.addColorStop(1, 'rgba(5,6,14,0.9)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const d = ctx.createRadialGradient(disc.x - disc.r * 0.15, disc.y - disc.r * 0.2, disc.r * 0.1, disc.x, disc.y, disc.r);
  d.addColorStop(0, '#ffcf6a');
  d.addColorStop(0.55, '#f9a227');
  d.addColorStop(1, '#d9700c');
  ctx.fillStyle = d;
  ctx.beginPath();
  ctx.arc(disc.x, disc.y, disc.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(disc.x, disc.y, disc.r, 0, Math.PI * 2);
  ctx.clip();
  dots(ctx, disc.x - disc.r, disc.y - disc.r, disc.x + disc.r, disc.y + disc.r, 14,
    (x, y) => { const k = Math.hypot(x - disc.x, y - disc.y) / disc.r; return k < 0.45 ? 0 : (k - 0.45) * 7; }, 'rgba(170,70,0,0.45)');
  ctx.restore();
  dots(ctx, 0, 0, w, h, 16, (x, y) => { const k = Math.hypot(x - disc.x, y - disc.y) / disc.r; return k < 1.04 ? 0 : Math.min(2.6, (k - 1) * 2.2); }, 'rgba(255,181,46,0.10)');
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

/**
 * A long stuffed holdall seen from the side: a fat body with rounded ends, an end cap, a zip
 * burst with notes, two handles over the top. `light` points to the light.
 */
export function holdall(ctx, x, y, rx, ry, rot, light, notes = 3) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = 'round';
  for (const [color, width] of [[INK, 16], ['#7a5a3a', 7]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (const k of [-0.3, 0.3]) {
      ctx.beginPath();
      ctx.ellipse(rx * k, -ry * 0.7, rx * 0.2, ry * 0.55, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
  }
  const body = () => smooth(ctx, [[-rx, 0], [-rx * 0.92, -ry * 0.78], [-rx * 0.5, -ry * 0.98], [rx * 0.5, -ry * 0.96], [rx * 0.92, -ry * 0.8], [rx, 0], [rx * 0.92, ry * 0.8], [rx * 0.4, ry], [-rx * 0.4, ry], [-rx * 0.92, ry * 0.8]]);
  inked(ctx, body, '#4a3526', 6);
  ctx.save();
  body();
  ctx.clip();
  dots(ctx, -rx, -ry, rx, ry, 9, (px, py) => Math.max(0, (py + ry * 0.1) / ry) * 2.4, 'rgba(10,6,4,0.6)');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (const k of [-0.55, -0.1, 0.4]) {
    ctx.beginPath();
    ctx.moveTo(rx * k, ry * 0.95);
    ctx.quadraticCurveTo(rx * (k + 0.12), ry * 0.35, rx * (k + 0.02), -ry * 0.25);
    ctx.stroke();
  }
  ctx.restore();
  rim(ctx, body, light[0], light[1], Math.max(7, ry * 0.12));
  const cap = () => { ctx.beginPath(); ctx.ellipse(rx * 0.86, 0, rx * 0.14, ry * 0.86, 0, 0, Math.PI * 2); };
  inked(ctx, cap, '#6a4c34', 5);
  rim(ctx, cap, light[0], light[1], 5, '#ffc861');
  ctx.beginPath();
  ctx.moveTo(-rx * 0.75, -ry * 0.72);
  ctx.quadraticCurveTo(0, -ry * 1.02, rx * 0.7, -ry * 0.74);
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c9a060';
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < notes; i += 1) {
    const t = (i + 0.5) / notes;
    note(ctx, -rx * 0.5 + rx * t, -ry * 0.91 - Math.sin(t * Math.PI) * ry * 0.12, ry * 0.62, (t - 0.5) * 1.1);
  }
  ctx.restore();
}

/** The cash brick in the glove: a fat banded stack. */
function cashBrick(ctx, x, y, w, h, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const side = () => poly(ctx, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 + w * 0.08, -h / 2 - h * 0.28], [-w / 2 + w * 0.08, -h / 2 - h * 0.28]]);
  inked(ctx, side, '#c9f2d6', 5);
  ctx.strokeStyle = 'rgba(20,90,50,0.6)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i += 1) {
    const yy = -h / 2 - (h * 0.28 * i) / 6;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + (w * 0.08 * i) / 6, yy);
    ctx.lineTo(w / 2 + (w * 0.08 * i) / 6, yy);
    ctx.stroke();
  }
  const face = () => { ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); };
  inked(ctx, face, CASH, 6);
  ctx.save();
  face();
  ctx.clip();
  ctx.strokeStyle = CASH_DARK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.18, h * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16);
  ctx.restore();
  const band = () => { ctx.beginPath(); ctx.rect(-w * 0.13, -h / 2 - h * 0.28, w * 0.26, h * 1.28); };
  inked(ctx, band, '#fff4d8', 4);
  ctx.fillStyle = INK;
  ctx.font = `900 ${Math.round(h * 0.42)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', 0, h * 0.04);
  ctx.restore();
}

/** Four gloved fingers wrapped round the front of the brick, the cuff below. */
function gloveGrip(ctx, x, y, hand) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(hand, 1);
  inked(ctx, () => smooth(ctx, [[-70, 40], [-60, -10], [40, -24], [86, 10], [80, 110], [-60, 120]]), '#16100c', 7);
  for (let k = 0; k < 4; k += 1) {
    const fx = -64 + k * 36;
    const top = -50 - (k === 1 || k === 2 ? 6 : 0);
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(fx, top, 34, 70, 15); }, '#16100c', 6);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#5a4636';
    ctx.beginPath();
    ctx.moveTo(fx + 6, -18);
    ctx.lineTo(fx + 28, -18);
    ctx.stroke();
    ctx.strokeStyle = AMBER;
    ctx.beginPath();
    ctx.moveTo(fx + 6, top + 6);
    ctx.lineTo(fx + 26, top + 6);
    ctx.stroke();
  }
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-74, 70, 166, 46, 10); }, '#2c221a', 6);
  ctx.restore();
}

/**
 * The plate, front on: our left half ink black, our right half bone white, two hard slits with
 * living eyes looking `look` (-1 to 1) to the side, a hairline crack and a chip. Shared with the
 * game-over portrait.
 */
export function drawFrontMask(ctx, cx, cy, rx, ry, look) {
  ctx.save();
  ctx.translate(cx, cy);
  const plate = () => {
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 1.04, -ry, rx * 1.04, ry * 0.4, rx * 0.36, ry * 0.92);
    ctx.quadraticCurveTo(0, ry * 1.08, -rx * 0.36, ry * 0.92);
    ctx.bezierCurveTo(-rx * 1.04, ry * 0.4, -rx * 1.04, -ry, 0, -ry);
    ctx.closePath();
  };
  plate();
  const g = ctx.createLinearGradient(0, -ry, rx, ry);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#f4ecda');
  g.addColorStop(1, '#cfc4ae');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  plate();
  ctx.clip();
  ctx.fillStyle = '#060404';
  ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 1.2, ry * 2.4);
  ctx.strokeStyle = 'rgba(255,200,120,0.28)';
  ctx.lineWidth = rx * 0.05;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.8, ry * 0.86, 0, Math.PI * 1.08, Math.PI * 1.4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,96,70,0.28)';
  ctx.beginPath();
  ctx.moveTo(rx * 0.02, -ry * 0.25);
  ctx.lineTo(rx * 0.2, ry * 0.32);
  ctx.lineTo(rx * 0.02, ry * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,24,0.8)';
  ctx.lineWidth = rx * 0.022;
  ctx.beginPath();
  ctx.moveTo(rx * 1.0, ry * 0.12);
  ctx.lineTo(rx * 0.78, ry * 0.2);
  ctx.lineTo(rx * 0.7, ry * 0.36);
  ctx.moveTo(rx * 0.78, ry * 0.2);
  ctx.lineTo(rx * 0.62, ry * 0.18);
  ctx.stroke();
  ctx.restore();
  plate();
  ctx.lineWidth = rx * 0.07;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Light catching the black half's rim, so the plate reads whole against the hood.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-rx * 1.2, -ry * 1.2, rx * 1.2, ry * 2.4);
  ctx.clip();
  ctx.strokeStyle = '#ffc861';
  ctx.lineWidth = rx * 0.035;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.93, ry * 0.95, 0, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  // Inner corner low and sharp, outer corner raised: a hard, wide-awake stare.
  for (const side of [-1, 1]) {
    const ex = side * rx * 0.42;
    const ey = -ry * 0.1;
    const slit = () => {
      ctx.beginPath();
      ctx.moveTo(ex - side * rx * 0.28, ey + ry * 0.02);
      ctx.quadraticCurveTo(ex - side * rx * 0.02, ey - ry * 0.2, ex + side * rx * 0.3, ey - ry * 0.1);
      ctx.quadraticCurveTo(ex + side * rx * 0.06, ey + ry * 0.16, ex - side * rx * 0.28, ey + ry * 0.02);
      ctx.closePath();
    };
    slit();
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.save();
    slit();
    ctx.clip();
    ctx.fillStyle = '#fbf1da';
    ctx.beginPath();
    ctx.ellipse(ex, ey - ry * 0.03, rx * 0.27, ry * 0.11, -side * 0.18, 0, Math.PI * 2);
    ctx.fill();
    const ix = ex + look * rx * 0.11;
    const iy = ey - ry * 0.035;
    ctx.fillStyle = '#6b3a10';
    ctx.beginPath();
    ctx.arc(ix, iy, rx * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(ix, iy, rx * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ix + rx * 0.032, iy - ry * 0.03, rx * 0.026, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    slit();
    ctx.lineWidth = rx * 0.035;
    ctx.strokeStyle = side < 0 ? 'rgba(255,181,46,0.8)' : INK;
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(rx * 0.9, -ry * 0.46);
  ctx.lineTo(rx * 0.74, -ry * 0.38);
  ctx.lineTo(rx * 0.82, -ry * 0.26);
  ctx.lineTo(rx * 1.02, -ry * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * HALF, front on, chest up. (x, y) is the centre of the mask; s scales the whole figure (1: the
 * mask 248 px wide). `light` points to the key light behind; `hand` +1 raises the glove on our
 * right; `look` turns the eyes.
 */
function drawHalfFront(ctx, x, y, s, light, hand, look, arrest = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // The pile rises behind the glove's shoulder, leaving the hood's top against the light.
  if (!arrest) {
    holdall(ctx, hand * 250, -250, 150, 74, hand * 0.12, light, 3);
    holdall(ctx, hand * 300, -110, 165, 80, -hand * 0.1, light, 4);
    holdall(ctx, hand * 290, 40, 160, 80, hand * 0.16, light, 3);
  } else {
    // Both arms up from the shoulders, gloves open beside the hood.
    for (const side of [-1, 1]) {
      const arm = () => smooth(ctx, [[side * 200, 230], [side * 330, 200], [side * 420, 40], [side * 410, -150], [side * 300, -150], [side * 300, 20], [side * 230, 120]]);
      inked(ctx, arm, INK2, 8);
      rim(ctx, arm, side, -0.5, 9);
      openGlove(ctx, side * 352, -214, side);
    }
  }
  // Shoulders and chest: one black mass, cut off by the frame.
  const torso = () => smooth(ctx, [[-150, 120], [-300, 200], [-390, 330], [-430, 600], [430, 600], [390, 330], [300, 200], [150, 120], [0, 150]]);
  inked(ctx, torso, INK2, 8);
  rim(ctx, torso, light[0] * 0.3 - 0.6, -0.8, 10);
  rim(ctx, torso, -light[0] * 0.3 + 0.6, -0.8, 10);
  ctx.save();
  torso();
  ctx.clip();
  dots(ctx, -440, 120, 440, 600, 12, (px, py) => Math.max(0, 2.4 - Math.abs(py - 230) / 60), 'rgba(255,181,46,0.25)');
  ctx.strokeStyle = '#3a2e26';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const [a, b, c] of [[[-260, 260], [-220, 380], [-250, 520]], [[260, 260], [220, 380], [250, 520]], [[-120, 300], [-90, 420], [-110, 560]], [[120, 300], [95, 420], [110, 560]]]) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]);
    ctx.stroke();
  }
  ctx.strokeStyle = '#5b4a3c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(8, 170);
  ctx.lineTo(14, 600);
  ctx.stroke();
  ctx.restore();
  // Straps from each shoulder down across the chest, buckled in the middle.
  for (const side of [-1, 1]) {
    const strap = () => poly(ctx, [[side * 190, 150], [side * 245, 170], [side * 40, 460], [side * -10, 430]]);
    inked(ctx, strap, '#8a6a3a', 5);
    rim(ctx, strap, -side * 0.7, -0.7, 5, '#e8b866');
  }
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-38, 408, 76, 52, 8); }, '#c9a060', 5);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-20, 420, 40, 28, 4); }, INK2, 4);
  // The hood: solid black, hanging round the plate to the shoulders, rimmed by the disc.
  const hood = () => smooth(ctx, [[0, -205], [120, -188], [182, -100], [196, 30], [170, 150], [92, 205], [0, 220], [-92, 205], [-170, 150], [-196, 30], [-182, -100], [-120, -188]]);
  inked(ctx, hood, INK, 8);
  rim(ctx, hood, light[0], light[1], 12);
  rim(ctx, hood, light[0], light[1], 4, HOT);
  // The hood's warm dark lining, so the plate's black half stands off it.
  ctx.fillStyle = '#2e241d';
  smooth(ctx, [[0, -172], [100, -158], [150, -80], [160, 30], [130, 130], [60, 178], [0, 186], [-60, 178], [-130, 130], [-160, 30], [-150, -80], [-100, -158]]);
  ctx.fill();
  drawFrontMask(ctx, 0, 0, 124, 158, look);
  if (arrest) {
    ctx.restore();
    return;
  }
  // The forearm up from below the frame, the glove holding the brick by the face.
  const arm = () => smooth(ctx, [[hand * 250, 600], [hand * 230, 330], [hand * 255, 170], [hand * 345, 160], [hand * 380, 330], [hand * 400, 600]]);
  inked(ctx, arm, INK2, 8);
  rim(ctx, arm, hand * 0.8, -0.6, 9);
  cashBrick(ctx, hand * 300, 40, 190, 110, hand * -0.16);
  gloveGrip(ctx, hand * 300, 80, hand);
  ctx.restore();
}

/** A glove raised open, palm to us, fingers splayed: (x, y) the palm's centre, side -1 our left. */
function openGlove(ctx, x, y, side) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.rotate(0.14);
  const palm = () => { ctx.beginPath(); ctx.roundRect(-54, -26, 112, 96, 26); };
  [78, 100, 96, 76].forEach((len, k) => {
    const fx = -50 + k * 27;
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(fx, -len - 10, 26, len + 30, 13); }, '#1d1510', 6);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fx + 6, -len - 2);
    ctx.lineTo(fx + 20, -len - 2);
    ctx.stroke();
  });
  inked(ctx, () => poly(ctx, [[-50, 30], [-96, -20], [-84, -40], [-40, -4]]), '#1d1510', 6);
  inked(ctx, palm, '#1d1510', 6);
  rim(ctx, palm, 0, -1, 5);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-50, 64, 104, 40, 8); }, '#2c221a', 6);
  ctx.restore();
}

/**
 * The arrest: HALF front on under the flash, hands up, a guard's dark shape behind with its torch
 * flaring past HALF's shoulder. (x, y) is the centre of the mask, s the scale (1: mask 248 px wide).
 */
export function drawArrest(ctx, x, y, s, look) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // The guard looms behind, front on: shoulders wider than HALF's raised arms, the cap's peak
  // over a hard brow, the torch up at the shoulder.
  const coat = '#0c0d14';
  ctx.translate(-30, 40);
  ctx.scale(0.88, 0.88);
  const body = () => smooth(ctx, [[-130, -300], [-380, -250], [-560, -120], [-600, 300], [600, 300], [560, -120], [380, -250], [130, -300], [0, -290]]);
  inked(ctx, body, coat, 7);
  rim(ctx, body, 0, -1, 10);
  const head = () => smooth(ctx, [[-84, -300], [-96, -380], [-88, -450], [0, -470], [88, -450], [96, -380], [84, -300], [40, -270], [-40, -270]]);
  inked(ctx, head, coat, 7);
  rim(ctx, head, 0, -1, 8);
  ctx.fillStyle = HOT;
  for (const side of [-1, 1]) poly(ctx, [[side * 20, -406], [side * 66, -414], [side * 60, -398], [side * 22, -396]]);
  ctx.fill();
  const cap = () => poly(ctx, [[-96, -446], [-110, -540], [110, -540], [96, -446], [150, -420], [-150, -420]]);
  inked(ctx, cap, '#10121c', 7);
  rim(ctx, cap, 0, -1, 7);
  ctx.fillStyle = AMBER;
  poly(ctx, [[-16, -526], [16, -526], [20, -488], [0, -474], [-20, -488]]);
  ctx.fill();
  ctx.restore();
  drawHalfFront(ctx, x, y, s, [0, -1], 1, look, true);
  flare(ctx, x + 250 * s, y - 330 * s, 90 * s);
}

/** A guard in black silhouette, in profile facing right, torch held out ahead. (x, y) is the neck. */
function guardSilhouette(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const coat = '#0c0d14';
  const body = () => smooth(ctx, [[-20, 10], [-130, 40], [-185, 150], [-200, 430], [200, 430], [185, 160], [130, 50], [40, 10]]);
  inked(ctx, body, coat, 6);
  rim(ctx, body, 1, -0.3, 9);
  inked(ctx, () => poly(ctx, [[-60, -6], [-30, 40], [10, 60], [60, 36], [70, -14], [30, 10], [-20, 12]]), '#151826', 5);
  ctx.fillStyle = AMBER;
  for (const by of [110, 170, 230]) {
    ctx.beginPath();
    ctx.arc(70, by, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Heavy brow, broken nose, hard square jaw; the torch's spill lights the front of the face.
  const head = () => poly(ctx, [[-44, -14], [-58, -70], [-46, -112], [44, -112], [58, -92], [66, -80], [88, -60], [72, -52], [76, -38], [70, -30], [72, -14], [50, -2], [20, 4], [-10, 14]]);
  inked(ctx, head, coat, 6);
  rim(ctx, head, 1, 0.4, 9, AMBER);
  rim(ctx, head, 1, 0.4, 3, HOT);
  ctx.fillStyle = HOT;
  poly(ctx, [[40, -86], [58, -82], [42, -78]]);
  ctx.fill();
  // The cap: a square crown, a badge, a long peak.
  const cap = () => poly(ctx, [[-62, -96], [-58, -150], [40, -160], [62, -112], [128, -104], [118, -88], [-50, -88]]);
  inked(ctx, cap, '#10121c', 6);
  rim(ctx, cap, 0.2, -1, 6);
  ctx.fillStyle = AMBER;
  poly(ctx, [[10, -146], [30, -146], [32, -122], [20, -114], [8, -122]]);
  ctx.fill();
  const arm = () => smooth(ctx, [[80, 70], [190, 40], [290, 14], [300, 50], [200, 96], [100, 130]]);
  inked(ctx, arm, coat, 6);
  rim(ctx, arm, 0.4, -1, 6);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(282, 8, 70, 34, 8); }, '#2a2a30', 5);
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

/** The still picture, painted once per eye direction and kept. */
const painted = new Map();
function paintCover(w, h, look) {
  if (painted.has(look)) return painted.get(look);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  backdrop(ctx, w, h, { x: 930, y: 290, r: 360 });
  beam(ctx, TORCH.x, TORCH.y, TORCH.angle, TORCH.half, 900);
  guardSilhouette(ctx, GUARD.x, GUARD.y, GUARD.s);
  drawHalfFront(ctx, 880, 320, 0.98, [0, -1], 1, look);
  letters(ctx, 'LAST', 40, 150, 150, '#fff3dc');
  letters(ctx, 'QUARTER', 40, 285, 132, AMBER);
  caption(ctx, 'EVERY BAG PAYS MORE AND SLOWS YOU DOWN.', 40, 650, 25);
  caption(ctx, 'A 60-SECOND HEIST', 40, 702, 27, AMBER);
  painted.set(look, c);
  return c;
}

/**
 * The cover at time t: HALF watches the guard, glancing back at us now and then; the torch flare
 * flickers. The key prompt is drawn on top by the renderer (centred at 200, 560).
 */
export function drawFaceTitle(ctx, w, h, t) {
  const glance = t % 5 > 4.2 ? 0.2 : -1;
  ctx.drawImage(paintCover(w, h, glance), 0, 0);
  flare(ctx, TORCH.x, TORCH.y, 42 + Math.sin(t * 13) * 3 + Math.sin(t * 7.3) * 2);
}
