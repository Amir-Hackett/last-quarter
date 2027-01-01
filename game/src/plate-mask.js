// The moon-phase plate mask, and the arrest photo: HALF front-on, lit from behind, hands up.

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

/** One inked part: tone, hard shadow past the terminator, hatching, halftone, ink, amber rim. */
function inkPart(ctx, part, light) {
  const { pts, tone, shade = 0.86, rim = true, details } = part;
  ctx.save();
  smooth(ctx, pts);
  ctx.fillStyle = tone;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  const [minX, minY, maxX, maxY] = bounds(pts);
  for (let y = minY; y < maxY; y += 7) {
    for (let x = minX + ((y / 7) % 2 ? 3.5 : 0); x < maxX; x += 7) {
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  terminatorPath(ctx, light.x0 + (part.shift ?? 0), light.slope, minY - 40, maxY + 40);
  ctx.fillStyle = `rgba(8,6,5,${shade})`;
  ctx.fill();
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
  smooth(ctx, pts);
  ctx.strokeStyle = INK;
  ctx.lineWidth = part.ink ?? 5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // The rim light: the edges whose outward normal faces the light, broken every few segments.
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

/** The plate: black half, white half, two eye slits. (cx, cy) centre, rx/ry size, `rot` turn. */
export function drawPlateMask(ctx, cx, cy, rx, ry, rot, phase = 'half', wear = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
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
  ctx.fillStyle = HOT;
  ctx.beginPath();
  ctx.arc(rx * 0.5, -ry * 0.13, Math.max(1.2, rx * 0.04), 0, Math.PI * 2);
  ctx.fill();
  if (wear) {
    // A working mask: a scratch across the white half, a chip out of its edge, a star in the slit.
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
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = Math.max(2, rx * 0.06);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.98, ry * 0.98, 0, -1.25, 0.55);
  ctx.stroke();
  ctx.restore();
}

/** The arrest photo, chest up, hands up; (x, y) is the base of the neck. */
export function drawArrestPhoto(ctx, x, y, s, caught) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const light = { x0: 30, slope: 0.18 };
  // A gloved finger: a capsule from its knuckle, two creases, back-lit amber on its outer edge.
  const finger = (side, x, y, a, len, w) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.roundRect(-w / 2, -len, w, len + w / 2, w / 2);
    ctx.fillStyle = '#1c1814';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.lineCap = 'round';
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(side * (w / 2 - 3), -len + w / 2);
    ctx.lineTo(side * (w / 2 - 3), -6);
    ctx.stroke();
    ctx.strokeStyle = '#4a3f36';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const k of [0.4, 0.7]) {
      ctx.moveTo(-w / 2 + 4, -len * k);
      ctx.lineTo(w / 2 - 4, -len * k);
    }
    ctx.stroke();
    ctx.restore();
  };
  for (const side of [-1, 1]) {
    inkPart(ctx, {
      pts: [[side * 150, 260], [side * 220, 150], [side * 236, 30], [side * 214, -60], [side * 178, -60], [side * 172, 30], [side * 120, 150], [side * 100, 260]],
      tone: '#5a4c40', shift: side > 0 ? 200 : -300,
    }, light);
    // Palm to us: thumb in toward the body, then index, middle, ring and little fanned out.
    finger(side, side * 178, -86, side * -1.0, 44, 20);
    for (let k = 0; k < 4; k += 1) finger(side, side * (186 + k * 16), -116, side * (-0.16 + k * 0.13), [50, 56, 52, 40][k], [18, 19, 18, 15][k]);
    inkPart(ctx, { pts: [[side * 172, -58], [side * 170, -100], [side * 182, -128], [side * 240, -128], [side * 248, -100], [side * 234, -56]], tone: '#1c1814', shift: side > 0 ? 200 : -300, ink: 5 }, light);
    ctx.strokeStyle = '#4a3f36';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(side * 186, -76);
    ctx.quadraticCurveTo(side * 200, -100, side * 230, -106);
    ctx.stroke();
  }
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
