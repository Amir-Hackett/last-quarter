// The title screen's cover art, drawn in code as a comic-book cover: HALF from mid-thigh up,
// twisting away from a guard's torch with a stuffed duffel on the shoulder; the guard a tall
// silhouette in a lit doorway behind; the vault door far back with FULL on the drill and sparks.
// Ink is built in layers: black silhouette, two or three dark planes, hard angular shadow over
// the side away from the torch, hatching where shadow meets light, halftone in the half-tones,
// and a thin broken amber rim on the edges that face the torch. No outlines in white.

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
 * The moon-phase mask as a hard blank plate: black half, white half, two narrow eye slits with a
 * glint. No eyes, no brows, no mouth. (cx, cy) centre, rx/ry its size, `rot` its turn.
 */
export function drawPlateMask(ctx, cx, cy, rx, ry, rot, phase = 'half') {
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
  // Rim light on the torch side.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = Math.max(2, rx * 0.06);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.98, ry * 0.98, 0, -1.25, 0.55);
  ctx.stroke();
  ctx.restore();
}

/**
 * HALF, from mid-thigh up, in figure space (origin at the base of the neck, the torch to the
 * right). Drawn back to front: the duffel on the left shoulder, the legs, the far arm, the
 * jacket, the strap and webbing, the near arm reaching back, the hood and the plate mask.
 */
export function drawCoverRobber(ctx, x, y, scale, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const light = { x0: 18, slope: 0.12 };
  const sway = Math.sin(t * 1.3) * 2;
  // The duffel, stuffed, slung on the left shoulder and hanging behind.
  inkPart(ctx, {
    pts: [[-60, -6], [-150, -20], [-250, 20], [-305, 95], [-300, 170], [-250, 215], [-150, 210], [-80, 160], [-55, 80]],
    tone: '#6b5a43', shift: -90,
    details: (c) => {
      // Open zip with banded notes spilling out.
      for (const [bx, by, r] of [[-230, 30, -0.5], [-190, 5, -0.3], [-150, -5, -0.1]]) {
        c.save();
        c.translate(bx, by);
        c.rotate(r);
        c.fillStyle = '#c9b778';
        c.fillRect(-24, -16, 48, 28);
        c.strokeStyle = INK;
        c.lineWidth = 3;
        c.strokeRect(-24, -16, 48, 28);
        c.fillStyle = AMBER;
        c.fillRect(-6, -16, 12, 28);
        c.restore();
      }
      c.strokeStyle = '#0b0807';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-285, 70);
      c.quadraticCurveTo(-200, 40, -90, 30);
      c.stroke();
      c.strokeStyle = 'rgba(245,166,35,0.6)';
      c.lineWidth = 2;
      c.setLineDash([5, 6]);
      c.beginPath();
      c.moveTo(-290, 150);
      c.quadraticCurveTo(-190, 190, -95, 150);
      c.stroke();
      c.setLineDash([]);
    },
  }, light);
  // Back leg (right), striding back toward the light; front leg (left) stepping away.
  inkPart(ctx, { pts: [[10, 250], [95, 240], [150, 360], [175, 480], [70, 490], [45, 370]], tone: '#4a4138' }, light);
  inkPart(ctx, { pts: [[-95, 245], [20, 255], [5, 360], [-30, 490], [-150, 490], [-130, 360]], tone: '#433b33', shift: -30,
    details: (c) => {
      taper(c, [-60, 300], [-75, 350], [-95, 420], 3, 'rgba(0,0,0,0.8)');
      taper(c, [-20, 320], [-10, 380], [-40, 460], 2.5, 'rgba(0,0,0,0.8)');
    } }, light);
  // Far arm (left, in shadow): shoulder down to the elbow, forearm up to the hand on the strap.
  inkPart(ctx, { pts: [[-150, 20], [-95, 10], [-105, 120], [-60, 105], [-25, 85], [-35, 135], [-110, 175], [-170, 150], [-175, 80]], tone: '#4f4338', shift: -80 }, light);
  // The jacket: broad shoulders, raised collar, hem at the hip.
  inkPart(ctx, {
    pts: [[-40, -38], [-95, -5], [-150, 22], [-160, 110], [-125, 200], [-115, 275], [0, 290], [105, 278], [120, 190], [150, 110], [145, 28], [95, 0], [50, -35]],
    tone: '#5d4f42',
    details: (c) => {
      // Zip, seams and the armpit fold, as tapered strokes.
      taper(c, [5, -10], [15, 140], [10, 285], 3.5);
      taper(c, [-120, 60], [-100, 140], [-110, 230], 3);
      taper(c, [110, 60], [95, 130], [100, 200], 3);
      taper(c, [-60, 200], [0, 214], [70, 205], 2.5);
      // Wrinkles pulled by the strap and the twist, on the lit side.
      taper(c, [30, 40], [55, 70], [90, 80], 2.5);
      taper(c, [40, 95], [70, 110], [105, 112], 2);
      taper(c, [25, 230], [55, 245], [95, 240], 2);
      taper(c, [60, 180], [85, 170], [112, 176], 2);
      // Webbing: a chest harness strap with a buckle.
      c.fillStyle = '#17130f';
      c.beginPath();
      c.moveTo(-150, 150);
      c.lineTo(150, 128);
      c.lineTo(152, 150);
      c.lineTo(-148, 174);
      c.closePath();
      c.fill();
      c.strokeStyle = AMBER;
      c.lineWidth = 3;
      c.strokeRect(14, 132, 30, 24);
    },
  }, light);
  // The duffel strap across the chest, over the left shoulder.
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(-95, -8);
  ctx.quadraticCurveTo(-40, 60, 60, 210);
  ctx.stroke();
  ctx.strokeStyle = '#4a3f33';
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(245,166,35,0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-85, -4);
  ctx.quadraticCurveTo(-30, 58, 68, 204);
  ctx.stroke();
  // The far hand, gloved, gripping the strap.
  inkPart(ctx, { pts: [[-62, 58], [-28, 50], [-8, 72], [-14, 100], [-48, 108], [-70, 90]], tone: '#141210', shift: -40, ink: 4 }, light);
  // Near arm (right), thrown back toward the light, glove open.
  inkPart(ctx, {
    pts: [[95, 5], [150, 25], [185, 100], [215, 165], [262, 225 + sway], [235, 250 + sway], [180, 200], [140, 150], [105, 90]],
    tone: '#615346', shift: 120,
    details: (c) => {
      taper(c, [150, 110], [170, 130], [200, 150], 3);
      taper(c, [125, 60], [140, 80], [150, 100], 2.5);
      // The elbow fold.
      taper(c, [168, 128], [186, 122], [196, 140], 3);
      taper(c, [176, 150], [192, 146], [204, 162], 2);
    },
  }, light);
  inkPart(ctx, { pts: [[232, 220 + sway], [272, 215 + sway], [300, 238 + sway], [295, 268 + sway], [262, 280 + sway], [236, 258 + sway]], tone: '#16130f', shift: 200, ink: 4 }, light);
  // Raised collar.
  inkPart(ctx, { pts: [[-62, -40], [-30, -78], [60, -78], [80, -40], [40, -10], [-30, -8]], tone: '#4d4238', shift:0 }, light);
  // Hood.
  inkPart(ctx, {
    pts: [[-50, -66], [-60, -127], [-32, -174], [18, -188], [65, -166], [80, -118], [70, -66], [18, -50]],
    tone: '#3e352e', shift: -10, shade: 0.88,
    details: (c) => {
      // Cloth, not a shell: folds where the hood bunches at the collar and over the crown.
      taper(c, [-48, -80], [-56, -120], [-30, -168], 3.5);
      taper(c, [-38, -70], [-20, -60], [0, -58], 2.5);
      taper(c, [-10, -182], [30, -186], [58, -166], 2.5);
    },
  }, light);
  // The plate.
  drawPlateMask(ctx, 18, -114, 48, 60, 0.14, 'half');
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

/** The guard: a tall silhouette in a lit doorway, cap peak shading the face, torch up at the shoulder. */
export function drawCoverGuard(ctx, x, y, s, torch) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const body = [[-10, -150], [18, -150], [30, -118], [70, -100], [80, -20], [78, 90], [95, 260], [-70, 260], [-55, 90], [-62, -20], [-48, -100], [-22, -118]];
  smooth(ctx, body);
  ctx.fillStyle = INK;
  ctx.fill();
  // Coat folds catching the corridor light behind.
  ctx.strokeStyle = 'rgba(245,166,35,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(78, -10);
  ctx.quadraticCurveTo(84, 100, 95, 255);
  ctx.moveTo(-60, -10);
  ctx.quadraticCurveTo(-62, 100, -70, 255);
  ctx.stroke();
  // Head and the peaked cap, the face lost in its shadow.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(4, -164, 24, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  // Crown: a band, then a flat top wider than the band, tipped forward.
  ctx.beginPath();
  ctx.moveTo(-22, -180);
  ctx.lineTo(28, -180);
  ctx.quadraticCurveTo(34, -192, 26, -200);
  ctx.quadraticCurveTo(0, -208, -30, -198);
  ctx.quadraticCurveTo(-30, -190, -22, -180);
  ctx.closePath();
  ctx.fill();
  // The short peak, low over the eyes, toward the robber.
  ctx.beginPath();
  ctx.moveTo(-20, -182);
  ctx.quadraticCurveTo(-38, -180, -48, -172);
  ctx.lineTo(-16, -174);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,166,35,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, -180);
  ctx.quadraticCurveTo(34, -192, 26, -200);
  ctx.quadraticCurveTo(0, -208, -30, -198);
  ctx.stroke();
  // The torch arm, raised to the shoulder and pointing at the robber.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 30;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, -95);
  ctx.lineTo(-90, -105);
  ctx.lineTo(-138, -92);
  ctx.stroke();
  ctx.fillStyle = '#1a1714';
  ctx.save();
  ctx.translate(-150, -90);
  ctx.rotate(Math.atan2(torch.dy, torch.dx));
  ctx.fillRect(-10, -9, 38, 18);
  ctx.restore();
  ctx.restore();
}

/** The torch's beam across the frame: a hard white-amber wedge with dust hanging in it. */
export function drawCoverBeam(ctx, ox, oy, angle, spread, length, t) {
  const a0 = angle - spread;
  const a1 = angle + spread;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(ox + Math.cos(a0) * length, oy + Math.sin(a0) * length);
  ctx.lineTo(ox + Math.cos(a1) * length, oy + Math.sin(a1) * length);
  ctx.closePath();
  const g = ctx.createRadialGradient(ox, oy, 6, ox, oy, length);
  g.addColorStop(0, 'rgba(255,244,210,0.95)');
  g.addColorStop(0.18, 'rgba(255,214,130,0.5)');
  g.addColorStop(0.7, 'rgba(245,166,35,0.2)');
  g.addColorStop(1, 'rgba(245,166,35,0.05)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // Dust in the beam.
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 140; i += 1) {
    const d = rnd() * length;
    const a = a0 + rnd() * (a1 - a0);
    const drift = Math.sin(t * 0.8 + i) * 4;
    ctx.fillStyle = `rgba(255,240,200,${0.25 + rnd() * 0.5})`;
    ctx.beginPath();
    ctx.arc(ox + Math.cos(a) * d + drift, oy + Math.sin(a) * d - drift, 0.8 + rnd() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The torch's hot source.
  const hg = ctx.createRadialGradient(ox, oy, 0, ox, oy, 60);
  hg.addColorStop(0, 'rgba(255,255,255,1)');
  hg.addColorStop(0.25, 'rgba(255,244,210,0.8)');
  hg.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(ox, oy, 60, 0, Math.PI * 2);
  ctx.fill();
}

/** The room behind: back wall, wet floor, the lit doorway, the vault door far back with FULL drilling. */
export function drawCoverRoom(ctx, w, h, t, horizon) {
  ctx.fillStyle = '#1b1512';
  ctx.fillRect(0, 0, w, horizon);
  // Stone panels on the back wall.
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 3;
  for (let x = 0; x < w; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, horizon);
    ctx.stroke();
  }
  for (let y = 120; y < horizon; y += 140) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Floor: dark and wet.
  const fg = ctx.createLinearGradient(0, horizon, 0, h);
  fg.addColorStop(0, '#120e0c');
  fg.addColorStop(1, '#070505');
  ctx.fillStyle = fg;
  ctx.fillRect(0, horizon, w, h - horizon);
  ctx.strokeStyle = 'rgba(245,166,35,0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const y = horizon + 8 + i * i * 2.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

/** The vault door far back, the drill rig on it throwing sparks, FULL bent to it. */
export function drawCoverVault(ctx, x, y, r, t) {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.12, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#6d6a66');
  g.addColorStop(1, '#2e2c2a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i += 1) {
    const a = (Math.PI * 2 * i) / 12;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  // The drill rig, and its sparks.
  const dx = x - r * 0.25;
  const dy = y + r * 0.05;
  ctx.fillStyle = '#211d19';
  ctx.fillRect(dx - r * 0.55, dy - r * 0.18, r * 0.5, r * 0.36);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  ctx.strokeRect(dx - r * 0.55, dy - r * 0.18, r * 0.5, r * 0.36);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i += 1) {
    const a = -Math.PI * 0.95 + rnd() * Math.PI * 0.9 + Math.sin(t * 7 + i) * 0.1;
    const len = r * (0.15 + rnd() * 0.65);
    ctx.strokeStyle = i % 3 ? 'rgba(255,200,90,0.9)' : 'rgba(255,250,220,0.95)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.lineTo(dx + Math.cos(a) * len, dy + Math.sin(a) * len);
    ctx.stroke();
  }
  const sg = ctx.createRadialGradient(dx, dy, 0, dx, dy, r * 0.6);
  sg.addColorStop(0, 'rgba(255,230,160,0.8)');
  sg.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(dx, dy, r * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // FULL, small, crouched at the rig: a dark silhouette with an all-white plate.
  const fx = dx - r * 0.75;
  const fy = dy + r * 0.25;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(fx - r * 0.25, fy + r * 0.7);
  ctx.quadraticCurveTo(fx - r * 0.32, fy, fx - r * 0.1, fy - r * 0.22);
  ctx.lineTo(fx + r * 0.2, fy - r * 0.18);
  ctx.quadraticCurveTo(fx + r * 0.3, fy + r * 0.2, fx + r * 0.25, fy + r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(fx + r * 0.05, fy - r * 0.38, r * 0.15, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  drawPlateMask(ctx, fx + r * 0.08, fy - r * 0.38, r * 0.1, r * 0.13, 0.3, 'full');
}
