// The crew's moon-phase plate mask, drawn the same in play, on the title and on the caught
// screen, and the arrest photo the caught screen is built round: HALF front-on in the hood and the
// plate under a hard flash, hands half raised. Inked in layers: tone, hard shadow past a jagged
// terminator, hatching along it, halftone, the ink edge, and an amber rim where it faces the light.

const INK = '#0b0807';
const AMBER = '#f5a623';
const HOT = '#fff4d2';
const LIGHT = norm(1, -0.28);

function norm(x, y) {
  const l = Math.hypot(x, y);
  return [x / l, y / l];
}

/** A closed smooth path through `pts` (curves through the midpoints, corners kept where `sharp`). */
function smooth(ctx, pts) {
  ctx.beginPath();
  const n = pts.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(pts[n - 1], pts[0]);
  ctx.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i += 1) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    if (p[2] === 1) {
      ctx.lineTo(p[0], p[1]);
      ctx.lineTo(m[0], m[1]);
    } else ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  ctx.closePath();
}

function signedArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

/** A tapered ink stroke from a to b through c: thick in the middle, thin at the ends. */
function taper(ctx, a, c, b, w, color = INK) {
  const nx = -(b[1] - a[1]);
  const ny = b[0] - a[0];
  const l = Math.hypot(nx, ny) || 1;
  const ox = (nx / l) * w;
  const oy = (ny / l) * w;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(c[0] + ox, c[1] + oy, b[0], b[1]);
  ctx.quadraticCurveTo(c[0] - ox, c[1] - oy, a[0], a[1]);
  ctx.fillStyle = color;
  ctx.fill();
}

/** The shadow side: everything left of a jagged line slanting down through x = `x0`. */
function terminatorPath(ctx, x0, slope, top, bottom) {
  ctx.beginPath();
  ctx.moveTo(-2000, top);
  let i = 0;
  for (let y = top; y <= bottom; y += 22) {
    const jag = i % 3 === 0 ? 14 : i % 3 === 1 ? -8 : 4;
    ctx.lineTo(x0 + (y - top) * slope + jag, y);
    i += 1;
  }
  ctx.lineTo(-2000, bottom);
  ctx.closePath();
}

function bounds(pts) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return [minX, minY, maxX, maxY];
}

/**
 * One inked part of a figure: tone fill, hard shadow on the far side of the terminator, hatching
 * along it, halftone on the lit plane, then the ink edge and a broken amber rim where it faces the light.
 */
function inkPart(ctx, part, light) {
  const { pts, tone, shade = 0.86, rim = true, details } = part;
  ctx.save();
  smooth(ctx, pts);
  ctx.fillStyle = tone;
  ctx.fill();
  ctx.clip();
  // Halftone dots on the lit side.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  const [minX, minY, maxX, maxY] = bounds(pts);
  for (let y = minY; y < maxY; y += 7) {
    for (let x = minX + ((y / 7) % 2 ? 3.5 : 0); x < maxX; x += 7) {
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Hard shadow.
  terminatorPath(ctx, light.x0 + (part.shift ?? 0), light.slope, minY - 40, maxY + 40);
  ctx.fillStyle = `rgba(8,6,5,${shade})`;
  ctx.fill();
  // Hatching where shadow meets light.
  ctx.strokeStyle = 'rgba(8,6,5,0.7)';
  ctx.lineWidth = 1.6;
  for (let y = minY - 20; y < maxY + 20; y += 6) {
    const x = light.x0 + (part.shift ?? 0) + (y - minY + 40) * light.slope;
    ctx.beginPath();
    ctx.moveTo(x - 2, y);
    ctx.lineTo(x + 26, y - 12);
    ctx.stroke();
  }
  if (details) details(ctx);
  ctx.restore();
  // The ink edge.
  smooth(ctx, pts);
  ctx.strokeStyle = INK;
  ctx.lineWidth = part.ink ?? 5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // The rim light: the edges whose outward normal faces the torch, broken every few segments.
  if (!rim) return;
  const ccw = signedArea(pts) < 0;
  ctx.strokeStyle = AMBER;
  ctx.lineCap = 'round';
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    let nx = q[1] - p[1];
    let ny = -(q[0] - p[0]);
    if (ccw) {
      nx = -nx;
      ny = -ny;
    }
    const l = Math.hypot(nx, ny) || 1;
    const facing = (nx / l) * LIGHT[0] + (ny / l) * LIGHT[1];
    if (facing < 0.3 || i % 7 === 5) continue;
    ctx.lineWidth = 1.5 + facing * 2;
    ctx.beginPath();
    ctx.moveTo(p[0] - (nx / l) * 3 + (q[0] - p[0]) * 0.12, p[1] - (ny / l) * 3 + (q[1] - p[1]) * 0.12);
    ctx.lineTo(q[0] - (nx / l) * 3 - (q[0] - p[0]) * 0.12, q[1] - (ny / l) * 3 - (q[1] - p[1]) * 0.12);
    ctx.stroke();
  }
}

/**
 * The moon-phase mask as a hard blank plate: black half, white half, two narrow eye slits with a
 * glint. No eyes, no brows, no mouth. (cx, cy) centre, rx/ry its size, `rot` its turn.
 */
export function drawPlateMask(ctx, cx, cy, rx, ry, rot, phase = 'half', wear = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  // The plate: a slightly pointed oval, the chin narrower than the brow.
  const plate = () => {
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 1.05, -ry, rx * 1.02, ry * 0.35, rx * 0.35, ry * 0.92);
    ctx.quadraticCurveTo(0, ry * 1.08, -rx * 0.35, ry * 0.92);
    ctx.bezierCurveTo(-rx * 1.02, ry * 0.35, -rx * 1.05, -ry, 0, -ry);
    ctx.closePath();
  };
  plate();
  const g = ctx.createLinearGradient(-rx, 0, rx, 0);
  g.addColorStop(0, '#d8d2c6');
  g.addColorStop(0.6, '#fbf7ee');
  g.addColorStop(1, '#ffffff');
  ctx.fillStyle = phase === 'new' ? '#15161a' : g;
  ctx.fill();
  ctx.save();
  plate();
  ctx.clip();
  ctx.fillStyle = INK;
  if (phase === 'half') ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 1.2 + rx * 0.04, ry * 2.4);
  if (phase === 'crescent') {
    ctx.beginPath();
    ctx.ellipse(-rx * 0.55, 0, rx * 1.05, ry * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // A ridge down the nose: a cool shadow on the white side.
  ctx.fillStyle = 'rgba(80,70,60,0.22)';
  ctx.beginPath();
  ctx.moveTo(rx * 0.04, -ry * 0.3);
  ctx.lineTo(rx * 0.2, ry * 0.25);
  ctx.lineTo(rx * 0.04, ry * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  plate();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(3, rx * 0.09);
  ctx.stroke();
  // Eye slits: narrow, angled, dark on both halves (rimmed on the black half so they read).
  for (const side of [-1, 1]) {
    const ex = side * rx * 0.42;
    const ey = -ry * 0.12;
    ctx.beginPath();
    ctx.moveTo(ex - rx * 0.3, ey - ry * 0.02 * side);
    ctx.quadraticCurveTo(ex, ey - ry * 0.1, ex + rx * 0.3, ey + ry * 0.03 * side);
    ctx.quadraticCurveTo(ex, ey + ry * 0.06, ex - rx * 0.3, ey - ry * 0.02 * side);
    ctx.closePath();
    ctx.fillStyle = '#000000';
    ctx.fill();
    if (side < 0 && phase !== 'full') {
      ctx.strokeStyle = 'rgba(245,166,35,0.55)';
      ctx.lineWidth = Math.max(1, rx * 0.025);
      ctx.stroke();
    }
  }
  // A single glint in the lit slit.
  ctx.fillStyle = HOT;
  ctx.beginPath();
  ctx.arc(rx * 0.5, -ry * 0.13, Math.max(1.2, rx * 0.04), 0, Math.PI * 2);
  ctx.fill();
  if (wear) {
    // A working mask: a scratch dragged across the white half, a chip out of its edge, and the
    // torch caught hard in the lit slit as a four-point star.
    ctx.save();
    plate();
    ctx.clip();
    ctx.strokeStyle = 'rgba(40,34,30,0.8)';
    ctx.lineWidth = Math.max(1.5, rx * 0.035);
    ctx.beginPath();
    ctx.moveTo(rx * 0.12, ry * 0.12);
    ctx.lineTo(rx * 0.5, ry * 0.3);
    ctx.lineTo(rx * 0.86, ry * 0.36);
    ctx.moveTo(rx * 0.34, ry * 0.2);
    ctx.lineTo(rx * 0.44, ry * 0.42);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(rx * 0.86, -ry * 0.5);
    ctx.lineTo(rx * 0.74, -ry * 0.42);
    ctx.lineTo(rx * 0.8, -ry * 0.3);
    ctx.lineTo(rx * 1.02, -ry * 0.36);
    ctx.closePath();
    ctx.fill();
    const gx = rx * 0.5;
    const gy = -ry * 0.13;
    const r = rx * 0.34;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const d = i % 2 ? r * 0.16 : r;
      ctx.lineTo(gx + Math.cos(a) * d, gy + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
  }
  // Rim light on the torch side.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = Math.max(2, rx * 0.06);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.98, ry * 0.98, 0, -1.25, 0.55);
  ctx.stroke();
  ctx.restore();
}

/**
 * The arrest photo: HALF front-on in the hood and the plate, chest up, under a hard flash against
 * a height chart, hands half raised in thick gloves. (x, y) is the base of the neck.
 */
export function drawArrestPhoto(ctx, x, y, s, caught) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const light = { x0: 30, slope: 0.18 };
  // Hands half raised, either side of the head.
  for (const side of [-1, 1]) {
    inkPart(ctx, {
      pts: [[side * 150, 260], [side * 220, 150], [side * 236, 30], [side * 214, -60], [side * 178, -60], [side * 172, 30], [side * 120, 150], [side * 100, 260]].map(([a, b]) => [a, b]),
      tone: '#5a4c40', shift: side > 0 ? 200 : -300,
    }, light);
    inkPart(ctx, { pts: [[side * 170, -60], [side * 176, -112], [side * 214, -124], [side * 240, -104], [side * 232, -56]], tone: '#1c1814', shift: side > 0 ? 200 : -300, ink: 5 }, light);
    // Splayed gloved fingers, open palms toward the camera.
    for (let k = 0; k < 4; k += 1) {
      const bx = side * (180 + k * 16);
      const tip = [side * (170 + k * 22), -150 - (k === 1 || k === 2 ? 22 : 8)];
      ctx.strokeStyle = INK;
      ctx.lineCap = 'round';
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(bx, -112);
      ctx.lineTo(tip[0], tip[1]);
      ctx.stroke();
      ctx.strokeStyle = '#1c1814';
      ctx.lineWidth = 10;
      ctx.stroke();
    }
    // The thumb, out to the side.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(side * 176, -80);
    ctx.lineTo(side * 150, -112);
    ctx.stroke();
  }
  // Shoulders and jacket, chest up, cropped by the frame.
  inkPart(ctx, {
    pts: [[-60, -30], [-160, 10], [-200, 120], [-210, 300], [210, 300], [200, 120], [160, 10], [60, -30]],
    tone: '#5d4f42',
    details: (c) => {
      taper(c, [0, -10], [8, 150], [4, 300], 4);
      taper(c, [-150, 60], [-130, 160], [-150, 280], 3);
      taper(c, [150, 60], [130, 160], [150, 280], 3);
      c.fillStyle = '#17130f';
      c.beginPath();
      c.moveTo(-140, 20);
      c.lineTo(-110, 20);
      c.lineTo(160, 280);
      c.lineTo(120, 300);
      c.closePath();
      c.fill();
      c.strokeStyle = AMBER;
      c.lineWidth = 3;
      c.strokeRect(-20, 120, 30, 26);
    },
  }, light);
  inkPart(ctx, { pts: [[-70, -50], [-40, -90], [40, -90], [70, -50], [40, -16], [-40, -16]], tone: '#4d4238' }, light);
  inkPart(ctx, { pts: [[-80, -70], [-92, -150], [-60, -215], [0, -235], [60, -215], [92, -150], [80, -70], [0, -50]], tone: '#3e352e', shade: 0.85 }, light);
  drawPlateMask(ctx, 0, -138, 62, 78, caught ? -0.06 : 0.04, 'half');
  ctx.restore();
}
