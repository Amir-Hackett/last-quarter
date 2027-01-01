// The title screen, one scene edge to edge: inside the bank at night, HALF lunges left for the
// open doors of the van, bent double under a teetering tower of cash bags that leaves the top of
// the frame. Above and behind, the guard, huge, one unbroken arm ending in a fist twisting a bag
// strap; a seam splits and money pours out. One solid amber beam from the raised torch pins HALF,
// lit as by day with a long ink shadow; everything outside it is ink and deep blue. The vault
// stands open behind. Both heads are built as turned solids (ball, jaw, eye line, centre line)
// and every feature is placed on that turn.
import { dots, inked, letters, caption, note, poly, rim, smooth } from './cover-face.js';

const INK = '#0a0705';
const AMBER = '#ffb21e';
const SUN = '#ffd466';
const NIGHT = '#0d1733';
const WALL = '#16244a';
const CANVAS = '#e3c98e';
const CANVAS_DARK = '#9a7b43';
const STRAP = '#3b2616';
const SKIN = '#f2b98c';
const SKIN_DARK = '#b5704e';
const COAT = '#22345e';
const COAT_DARK = '#121d3a';
const JACKET = '#2b2622';

/** The compositions tried; the cover uses `NIGHT_COMPS.A`. */
export const NIGHT_COMPS = {
  // The torch raised high at upper right, the beam falling down-left over HALF to the floor.
  A: { torch: [905, 128], beam: [[0, 700], [0, 720], [1050, 720]], half: [622, 452], grab: 1, guard: [1128, 236], gr: 100, vault: [1120, 300], hr: 96 },
  // (B, closer in with the guard grabbing the bottom bag, is kept in work/s3/masks.)
};

/** A point on a turned head: head space (x right, y up, z toward us) in units of r. */
function head(cx, cy, r, yaw, pitch) {
  const cyw = Math.cos(yaw);
  const syw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const Q = (x, y, z) => {
    const x1 = x * cyw + z * syw;
    const z1 = -x * syw + z * cyw;
    const y1 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    return [cx + x1 * r, cy - y1 * r, z2];
  };
  // lon 0 is the middle of the face, lat up; rad 1 is the skull.
  const P = (lon, lat, rad = 1) => Q(Math.sin(lon) * Math.cos(lat) * rad, Math.sin(lat) * rad, Math.cos(lon) * Math.cos(lat) * rad);
  return { Q, P, r, cx, cy, yaw };
}

function hull(pts) {
  const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up = [];
  for (const q of p.reverse()) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

/** A tapered limb from a to b through the bend c. */
function limb(ctx, a, c, b, w1, w2, fill, light, width = 6) {
  const n = (p, q) => { const dx = q[0] - p[0]; const dy = q[1] - p[1]; const d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; };
  const na = n(a, c);
  const nb = n(c, b);
  const nc = [(na[0] + nb[0]) / 2, (na[1] + nb[1]) / 2];
  const wc = (w1 + w2) / 2;
  const shape = () => smooth(ctx, [
    [a[0] + na[0] * w1, a[1] + na[1] * w1], [c[0] + nc[0] * wc, c[1] + nc[1] * wc], [b[0] + nb[0] * w2, b[1] + nb[1] * w2],
    [b[0] + (b[0] - c[0]) * 0.06, b[1] + (b[1] - c[1]) * 0.06],
    [b[0] - nb[0] * w2, b[1] - nb[1] * w2], [c[0] - nc[0] * wc, c[1] - nc[1] * wc], [a[0] - na[0] * w1, a[1] - na[1] * w1],
  ]);
  inked(ctx, shape, fill, width);
  if (light) rim(ctx, shape, light[0], light[1], 9, light[2] || AMBER);
  return shape;
}

/** A fat canvas cash bag on its side, two straps with buckles; `split` opens a seam. */
export function cashBag(ctx, x, y, rx, ry, rot, split = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const body = () => smooth(ctx, [[-rx, -ry * 0.05], [-rx * 0.86, -ry * 0.86], [-rx * 0.3, -ry * 1.04], [rx * 0.35, -ry], [rx * 0.9, -ry * 0.76], [rx * 1.03, 0], [rx * 0.88, ry * 0.8], [rx * 0.3, ry], [-rx * 0.4, ry * 0.98], [-rx * 0.92, ry * 0.72]]);
  inked(ctx, body, CANVAS, 6);
  ctx.save();
  body();
  ctx.clip();
  const g = ctx.createLinearGradient(0, -ry, 0, ry);
  g.addColorStop(0, 'rgba(255,248,220,0.5)');
  g.addColorStop(0.45, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(90,55,10,0.5)');
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
  dots(ctx, -rx, -ry, rx, ry, 8, (px, py) => Math.max(0, (py / ry) * 2.2), 'rgba(90,60,20,0.5)');
  ctx.strokeStyle = CANVAS_DARK;
  ctx.lineWidth = 3;
  for (const k of [-0.72, 0.02, 0.74]) {
    ctx.beginPath();
    ctx.moveTo(rx * k, -ry * 0.9);
    ctx.quadraticCurveTo(rx * (k + 0.12), 0, rx * (k - 0.04), ry * 0.9);
    ctx.stroke();
  }
  ctx.restore();
  for (const k of [-0.45, 0.42]) {
    inked(ctx, () => poly(ctx, [[rx * k - 9, -ry * 1.05], [rx * k + 11, -ry * 1.05], [rx * k + 14, ry], [rx * k - 6, ry]]), STRAP, 4);
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(rx * k - 11, -ry * 0.16, 26, 22, 4); }, '#e8c46e', 4);
  }
  if (split) {
    // The seam gapes along the top, notes packed inside and bursting out.
    inked(ctx, () => smooth(ctx, [[-rx * 0.6, -ry * 0.9], [-rx * 0.1, -ry * 1.22], [rx * 0.5, -ry * 0.95], [-rx * 0.05, -ry * 0.72]]), '#1c130b', 4);
    for (let i = 0; i < split; i += 1) {
      const t = (i + 0.5) / split;
      note(ctx, -rx * 0.5 + rx * 0.95 * t, -ry * 0.95 - Math.sin(t * Math.PI) * ry * 0.3, ry * 0.62, (t - 0.5) * 1.6);
    }
  }
  ctx.restore();
}

/** The back of the room: night wall, the open vault, the van's doors on the left, the floor. */
function room(ctx, w, h, comp) {
  ctx.fillStyle = NIGHT;
  ctx.fillRect(0, 0, w, h);
  // Wall panels with inlay, deep blue.
  ctx.fillStyle = WALL;
  ctx.fillRect(0, 0, w, 560);
  ctx.strokeStyle = '#0a1228';
  ctx.lineWidth = 6;
  for (let x = -40; x < w; x += 190) {
    ctx.strokeRect(x + 14, 40, 162, 470);
    ctx.strokeRect(x + 34, 70, 122, 410);
  }
  // The vault behind the guard: a huge round doorway, gold light pouring out round him.
  const [vx, vy] = comp.vault;
  const glow = ctx.createRadialGradient(vx, vy, 20, vx, vy, 420);
  glow.addColorStop(0, 'rgba(255,196,80,0.6)');
  glow.addColorStop(1, 'rgba(255,196,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(vx - 420, vy - 420, 840, 840);
  inked(ctx, () => { ctx.beginPath(); ctx.arc(vx, vy, 300, 0, Math.PI * 2); }, '#39415a', 8);
  ctx.strokeStyle = '#262d44';
  ctx.lineWidth = 4;
  for (let a = 0; a < 24; a += 1) {
    ctx.beginPath();
    ctx.moveTo(vx + Math.cos(a / 3.82) * 262, vy + Math.sin(a / 3.82) * 262);
    ctx.lineTo(vx + Math.cos(a / 3.82) * 296, vy + Math.sin(a / 3.82) * 296);
    ctx.stroke();
  }
  const inside = ctx.createRadialGradient(vx, vy, 30, vx, vy, 260);
  inside.addColorStop(0, '#fff0b0');
  inside.addColorStop(0.6, '#f7bd45');
  inside.addColorStop(1, '#b8741c');
  inked(ctx, () => { ctx.beginPath(); ctx.arc(vx, vy, 258, 0, Math.PI * 2); }, inside, 7);
  // Gold bars stacked on shelves inside.
  for (let row = 0; row < 3; row += 1) {
    for (let j = 0; j < 6; j += 1) inked(ctx, () => { ctx.beginPath(); ctx.roundRect(vx - 200 + j * 66 + (row % 2) * 30, vy + 110 - row * 90, 58, 26, 3); }, '#ffe07a', 3);
    ctx.fillStyle = '#8a5414';
    ctx.fillRect(vx - 230, vy + 136 - row * 90, 460, 8);
  }

  // Floor: dark inlaid tiles, a border band.
  ctx.fillStyle = '#101a36';
  ctx.fillRect(0, 560, w, h - 560);
  ctx.fillStyle = '#0a1228';
  ctx.fillRect(0, 552, w, 14);
  ctx.strokeStyle = '#1d2b52';
  ctx.lineWidth = 3;
  for (let i = -20; i < 30; i += 1) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 90, 566);
    ctx.lineTo(640 + i * 190, h);
    ctx.stroke();
  }
  for (const y of [600, 648, 708]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // The van's back through the loading door, lower left: doors flung open, tail-lights, a bag in.
  inked(ctx, () => poly(ctx, [[-20, 470], [170, 482], [176, 716], [-20, 724]]), '#1d2230', 8);
  inked(ctx, () => poly(ctx, [[8, 506], [150, 514], [154, 690], [8, 696]]), '#05070c', 6);
  inked(ctx, () => poly(ctx, [[170, 482], [262, 456], [266, 730], [176, 716]]), '#2b3142', 8);
  ctx.fillStyle = '#ff3b2a';
  ctx.beginPath();
  ctx.roundRect(236, 496, 18, 40, 5);
  ctx.fill();
  cashBag(ctx, 80, 650, 62, 36, -0.1);
}

/** The solid beam: one hard-edged amber wedge from the torch lens to the floor. */
function beamShape(ctx, comp) {
  const [tx, ty] = comp.torch;
  poly(ctx, [[tx, ty], ...comp.beam]);
}

/**
 * HALF's masks, each a hard carved shell: the outline of its right half as (lon, lat) on the head,
 * mirrored; its two slits (inner and outer ends, thickness); and the cheekbone ridge.
 */
export const SHELLS = {
  // (The blade and the visor, tried beside it, are kept in work/s3/masks.) Shard: faceted, high sharp cheekbones stepping in to a narrow chin, wedge slits.
  shard: { edge: [[0, 0.86], [0.44, 0.72], [0.72, 0.32], [0.86, -0.02], [0.56, -0.28], [0.46, -0.62], [0.16, -0.98], [0, -1.06]], slit: [[0.08, 0.08], [0.6, 0.34], 0.15], cheek: [[0.18, -0.08], [0.84, -0.02]] },
};

/** The shell on a turned head: black on the near-left half, bone on the other, one line between. */
function shell(ctx, H, r, kind, knocked = false) {
  const S = SHELLS[kind];
  if (knocked) return brokenShell(ctx, H, r, S);
  const R = 1.1;
  const right = S.edge.map(([lo, la]) => H.P(lo, la, R));
  const left = S.edge.slice(1, -1).reverse().map(([lo, la]) => H.P(-lo, la, R));
  const outline = [...right, ...left];
  const plate = () => poly(ctx, outline);
  ctx.save();
  plate();
  ctx.clip();
  ctx.fillStyle = '#0f0d0c';
  ctx.fillRect(H.cx - r * 2, H.cy - r * 2, r * 4, r * 4);
  // The black half, bounded by the centre line.
  const line = [];
  for (let i = 0; i <= 10; i += 1) line.push(H.P(0, 0.9 - i * 0.2, R));
  ctx.beginPath();
  ctx.moveTo(line[0][0], line[0][1]);
  for (const p of line) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(H.cx - r * 2, H.cy + r * 2);
  ctx.lineTo(H.cx - r * 2, H.cy - r * 2);
  ctx.closePath();
  ctx.fillStyle = '#f3ead6';
  ctx.fill();
  // Under the cheekbones the planes turn away: halftone on the bone, a dull sheen on the black.
  const below = (sgn) => {
    const [a, b] = S.cheek;
    const pts = [H.P(sgn * a[0], a[1], R), H.P(sgn * b[0], b[1], R), H.P(sgn * 0.9, -1.2, R), H.P(0, -1.2, R)];
    poly(ctx, pts);
  };
  ctx.save();
  below(-1);
  ctx.clip();
  dots(ctx, H.cx - r * 1.5, H.cy - r, H.cx + r * 1.5, H.cy + r * 1.5, 6, () => 2.4, 'rgba(110,80,50,0.6)');
  ctx.restore();
  // A hard streak of torchlight along the black cheekbone.
  const [a, b] = S.cheek;
  const c0 = H.P(a[0], a[1] + 0.04, R);
  const c1 = H.P(b[0], b[1] + 0.04, R);
  ctx.strokeStyle = 'rgba(255,190,70,0.85)';
  ctx.lineWidth = r * 0.06;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c0[0], c0[1]);
  ctx.lineTo(c1[0], c1[1]);
  ctx.stroke();
  ctx.restore();
  // The clean line between the halves.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  line.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.stroke();
  plate();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = AMBER;
  ctx.stroke();
  // Two narrow slits, raked; small real eyes inside, looking back at the light (up and right).
  const [[ix, iy], [ox, oy], th] = S.slit;
  for (const sgn of [-1, 1]) {
    const pts = [H.P(sgn * ix, iy - th * 0.5, R), H.P(sgn * ox, oy - th * 0.3, R), H.P(sgn * ox, oy + th * 0.3, R), H.P(sgn * ix, iy + th * 0.5, R)];
    inked(ctx, () => poly(ctx, pts), '#050403', 3);
    if (sgn > 0) {
      poly(ctx, pts);
      ctx.strokeStyle = '#f3ead6';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    const m = H.P(sgn * (ix * 0.35 + ox * 0.65), iy * 0.35 + oy * 0.65, R);
    ctx.fillStyle = '#e9e2d0';
    ctx.beginPath();
    ctx.ellipse(m[0] + r * 0.02, m[1] - r * 0.005, r * 0.075, r * 0.035, Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(m[0] + r * 0.06, m[1] - r * 0.01, r * 0.03, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * The shell with its bone half knocked off: the black half still on, a jagged break down the
 * middle, and behind it, in the shadow of the hood, one small sheepish eye.
 */
function brokenShell(ctx, H, r, S) {
  const R = 1.1;
  const half = S.edge;
  const jag = [];
  for (let i = 0; i <= 8; i += 1) jag.push([i % 2 ? 0.07 : -0.03, -1.0 + i * 0.23]);
  // The bare half of the face, skin in the hood's shadow.
  inked(ctx, () => poly(ctx, [...half.map(([lo, la]) => [-lo * 0.92, la * 0.92]), ...jag].map(([lo, la]) => H.P(lo, la, 1.04))), '#9a6a4c', 4);
  inked(ctx, () => poly(ctx, [...half, ...jag].map(([lo, la]) => H.P(lo, la, R))), '#0f0d0c', 6);
  const [[ix, iy], [ox, oy], th] = S.slit;
  const slit = [[ix, iy - th * 0.5], [ox, oy - th * 0.3], [ox, oy + th * 0.3], [ix, iy + th * 0.5]].map(([lo, la]) => H.P(lo, la, R));
  poly(ctx, slit);
  ctx.strokeStyle = '#f3ead6';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // The bare side: the face in the hood's shadow, an eye glancing sideways.
  const [ex, ey] = H.P(-0.38, 0.16, 1.0);
  ctx.fillStyle = '#e9e2d0';
  ctx.beginPath();
  ctx.ellipse(ex, ey, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(ex - r * 0.05, ey + r * 0.01, r * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4a36';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ex - r * 0.14, ey - r * 0.14);
  ctx.lineTo(ex + r * 0.12, ey - r * 0.1);
  ctx.stroke();
}

/** HALF's head twisted back toward the torch: a hood round the shell. */
function halfHead(ctx, x, y, r, mask = 'shard', { yaw = 0.42, pitch = -0.22, knocked = false } = {}) {
  const H = head(x, y, r, yaw, pitch);
  // Hood: the skull grown, a drape falling to the neck behind.
  const hood = () => smooth(ctx, hull([
    ...Array.from({ length: 16 }, (_, i) => H.P((i / 16) * Math.PI * 2, 0.2, 1.22)),
    H.P(0, 1.2, 1.2), H.P(1.9, 0.6, 1.3), H.P(2.4, -0.2, 1.35), H.P(0.2, -1.2, 1.1), H.P(1.2, -1.1, 1.25),
  ]));
  inked(ctx, hood, JACKET, 7);
  ctx.save();
  hood();
  ctx.clip();
  dots(ctx, x - r * 1.6, y - r * 1.6, x + r * 1.6, y + r * 1.6, 7, (px, py) => Math.max(0, ((px - x) / r) * 1.6 + 0.5), 'rgba(0,0,0,0.6)');
  ctx.restore();
  rim(ctx, hood, -0.6, -0.8, 10, SUN);
  // The face opening, dark, long like the shell.
  const opening = [];
  for (let i = 0; i <= 20; i += 1) {
    const a = (i / 20) * Math.PI * 2;
    opening.push(H.P(Math.cos(a) * 1.0, Math.sin(a) * 1.12 - 0.1, 1.02));
  }
  inked(ctx, () => smooth(ctx, opening), '#050403', 0);
  shell(ctx, H, r, mask, knocked);
  return H;
}

/** HALF bent double, lunging left: rear leg driving, front knee forward, one hand reaching out. */
function halfBody(ctx, x, y) {
  const lt = [-0.5, -0.86, SUN];
  // Rear leg, driving back to the right.
  limb(ctx, [x + 190, y + 40], [x + 260, y + 120], [x + 330, y + 178], 40, 26, JACKET, lt);
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(x + 340, y + 186, 44, 20, 0.35, 0, Math.PI * 2); }, '#141110', 6);
  // Front leg, knee forward under the chest.
  limb(ctx, [x + 150, y + 60], [x + 70, y + 110], [x + 90, y + 180], 42, 28, JACKET, lt);
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(x + 64, y + 190, 50, 20, 0, 0, Math.PI * 2); }, '#141110', 6);
  // The torso, bent flat under the tower.
  const torso = () => smooth(ctx, [[x + 20, y - 40], [x + 110, y - 70], [x + 210, y - 56], [x + 240, y + 10], [x + 200, y + 76], [x + 90, y + 70], [x + 20, y + 30]]);
  inked(ctx, torso, JACKET, 7);
  ctx.save();
  torso();
  ctx.clip();
  dots(ctx, x, y - 80, x + 250, y + 80, 7, (px, py) => Math.max(0, ((py - y) / 60) * 2), 'rgba(0,0,0,0.65)');
  ctx.strokeStyle = '#0e0c0b';
  ctx.lineWidth = 4;
  for (const k of [0, 1, 2]) {
    ctx.beginPath();
    ctx.moveTo(x + 80 + k * 40, y - 40);
    ctx.quadraticCurveTo(x + 100 + k * 40, y + 10, x + 90 + k * 40, y + 60);
    ctx.stroke();
  }
  ctx.restore();
  rim(ctx, torso, -0.4, -0.9, 10, SUN);
  // Back arm up over the shoulder, gripping the bottom bag's strap.
  limb(ctx, [x + 60, y - 30], [x + 110, y - 110], [x + 150, y - 120], 24, 18, JACKET, lt);
  // Front arm flung out ahead toward the van, glove open.
  limb(ctx, [x + 40, y - 10], [x - 40, y + 30], [x - 100, y + 30], 24, 18, JACKET, lt);
  glove(ctx, x - 116, y + 28, 1, Math.PI + 0.3);
}

/** An open glove, fingers splayed; `a` is where it points. */
function glove(ctx, x, y, s, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(s, s);
  const shape = () => smooth(ctx, [[-14, -20], [14, -26], [40, -34], [44, -24], [24, -12], [50, -10], [50, 0], [26, 2], [48, 12], [44, 22], [22, 14], [32, 30], [22, 34], [4, 20], [-14, 20]]);
  inked(ctx, shape, '#1c1816', 5);
  rim(ctx, shape, 0, -1, 5, SUN);
  ctx.restore();
}

/** The guard's head, three-quarters to our left, shouting down at HALF, cap peak shading the eyes. */
function guardHead(ctx, x, y, r, smug = false, pitch = 0.1) {
  const H = head(x, y, r, -0.55, pitch);
  // Skull and heavy jaw, mouth dropped open.
  const skull = () => smooth(ctx, hull([
    ...Array.from({ length: 20 }, (_, i) => H.P((i / 20) * Math.PI * 2, 0, 1)),
    ...Array.from({ length: 9 }, (_, i) => H.P(-1.2 + i * 0.3, -0.9, 1)),
    H.P(0, -1.28, 1.02), H.P(-0.3, -1.22, 1.02), H.P(0.35, -1.2, 1.02), H.P(1.2, -0.7, 1.02),
  ]));
  // The neck first, thick, into the collar.
  const neck = () => smooth(ctx, [[x - r * 0.42, y + r * 0.5], [x + r * 0.6, y + r * 0.3], [x + r * 0.62, y + r * 1.0], [x + r * 0.9, y + r * 1.5], [x - r * 0.7, y + r * 1.55], [x - r * 0.48, y + r * 1.05]]);
  inked(ctx, neck, SKIN, 6);
  ctx.save();
  neck();
  ctx.clip();
  const ng = ctx.createLinearGradient(x - r * 0.6, 0, x + r * 0.8, 0);
  ng.addColorStop(0, 'rgba(0,0,0,0)');
  ng.addColorStop(0.5, 'rgba(150,70,40,0.55)');
  ng.addColorStop(1, 'rgba(90,35,20,0.8)');
  ctx.fillStyle = ng;
  ctx.fillRect(x - r, y, r * 2, r * 2);
  ctx.fillStyle = 'rgba(90,40,20,0.55)';
  ctx.fillRect(x - r, y + r * 0.9, r * 2, r * 0.3);
  ctx.strokeStyle = '#7a3a22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.25, y + r * 1.15);
  ctx.quadraticCurveTo(x - r * 0.1, y + r * 1.45, x - r * 0.3, y + r * 1.7);
  ctx.stroke();
  ctx.restore();
  rim(ctx, neck, -1, 0, 7, AMBER);
  inked(ctx, skull, SKIN, 7);
  ctx.save();
  skull();
  ctx.clip();
  // Form shadow on the side turned away from the beam, halftone into the half-light.
  const sh = [];
  for (let i = 0; i <= 12; i += 1) sh.push(H.P(0.7, 1.4 - i * 0.24, 1.02));
  ctx.beginPath();
  ctx.moveTo(sh[0][0], sh[0][1]);
  for (const p of sh) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(x + r * 2, y + r * 2);
  ctx.lineTo(x + r * 2, y - r * 2);
  ctx.closePath();
  ctx.fillStyle = SKIN_DARK;
  ctx.fill();
  dots(ctx, x - r * 1.3, y - r, x + r * 1.5, y + r * 1.6, 7, (px, py) => Math.max(0, ((px - x) / r) * 2.4 - 0.2), 'rgba(120,50,30,0.55)');
  ctx.restore();
  rim(ctx, skull, -0.9, 0.3, 9, AMBER);
  // Ear on the far side of the centre line.
  const [ex, ey] = H.P(1.45, -0.1, 1);
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.16, r * 0.26, 0.2, 0, Math.PI * 2); }, SKIN_DARK, 5);
  // Eyes on the eye line, the far one narrowed by the turn; glaring down-left.
  for (const lon of [-0.42, 0.34]) {
    const [px, py] = H.P(lon, 0.04, 1);
    const k = Math.max(0.25, Math.cos(lon - 0.55));
    ctx.save();
    ctx.translate(px, py);
    inked(ctx, () => { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.17 * k, r * 0.11, 0, 0, Math.PI * 2); }, '#fffdf4', 4);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-r * 0.06 * k, r * 0.03, r * 0.065, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Brows: heavy, driven down to the centre line.
  ctx.fillStyle = '#4a2a18';
  for (const [a, b] of [[-0.72, -0.12], [0.1, 0.62]]) {
    const p = [H.P(a, a < 0 ? 0.22 : 0.1, 1.03), H.P(b, b < 0.2 ? 0.08 : 0.24, 1.03), H.P(b, b < 0.2 ? 0.16 : 0.32, 1.03), H.P(a, a < 0 ? 0.34 : 0.2, 1.03)];
    inked(ctx, () => poly(ctx, p), '#3a2112', 3);
  }
  // Nose: out from the centre line in the same turn.
  inked(ctx, () => smooth(ctx, [H.P(0.02, 0.14, 1.02), H.Q(-0.02, -0.16, 1.32), H.Q(-0.04, -0.3, 1.24), H.P(0.1, -0.34, 1.06), H.P(0.26, -0.28, 1.02), H.P(0.14, -0.05, 1.03)]), SKIN, 4);
  // The mouth, shouting wide, on the centre line; teeth and tongue.
  if (smug) {
    // Counting the money: a tight smirk pulled up on one side.
    const s = [H.P(-0.3, -0.58, 1.03), H.P(0, -0.6, 1.04), H.P(0.3, -0.48, 1.03)];
    ctx.strokeStyle = '#5a1a10';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s[0][0], s[0][1]);
    ctx.quadraticCurveTo(s[1][0], s[1][1] + r * 0.06, s[2][0], s[2][1]);
    ctx.stroke();
  } else {
    const mouth = [H.P(-0.36, -0.46, 1.02), H.P(0, -0.42, 1.04), H.P(0.36, -0.44, 1.02), H.P(0.3, -0.86, 1.03), H.P(0, -1.0, 1.04), H.P(-0.32, -0.86, 1.03)];
    inked(ctx, () => smooth(ctx, mouth), '#5a0d0a', 5);
    inked(ctx, () => smooth(ctx, [H.P(-0.3, -0.5, 1.04), H.P(0.3, -0.48, 1.04), H.P(0.26, -0.58, 1.04), H.P(-0.28, -0.6, 1.04)]), '#fffaf0', 0);
    inked(ctx, () => smooth(ctx, [H.P(-0.22, -0.86, 1.04), H.P(0.2, -0.86, 1.04), H.P(0.1, -0.74, 1.04), H.P(-0.12, -0.74, 1.04)]), '#e0584a', 0);
  }
  // Folds from nose to mouth, and the frown lines.
  ctx.strokeStyle = '#7a3a22';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const [a, b] of [[[-0.26, -0.22], [-0.46, -0.6]], [[0.26, -0.22], [0.46, -0.6]], [[-0.06, 0.2], [-0.03, 0.34]], [[0.06, 0.2], [0.08, 0.34]]]) {
    const p = H.P(a[0], a[1], 1.03);
    const q = H.P(b[0], b[1], 1.03);
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.stroke();
  }
  // Cap: crown over the skull, band, badge; the peak wraps the forehead and shades the eyes.
  const band = [];
  for (let i = 0; i <= 24; i += 1) band.push(H.P(-Math.PI / 2 - 0.9 + (i / 24) * (Math.PI + 1.8), 0.62, 1.06));
  const vis = band.filter((p) => p[2] > -0.2);
  const top = H.Q(0.05, 1.3, -0.1);
  const crown = () => {
    ctx.beginPath();
    ctx.moveTo(vis[0][0], vis[0][1]);
    for (const p of vis) ctx.lineTo(p[0], p[1]);
    ctx.quadraticCurveTo(x + r * 1.35, top[1] + r * 0.2, top[0] + r * 1.05, top[1] - r * 0.05);
    ctx.quadraticCurveTo(top[0], top[1] - r * 0.5, top[0] - r * 1.2, top[1] + r * 0.05);
    ctx.quadraticCurveTo(vis[0][0] - r * 0.2, vis[0][1] - r * 0.3, vis[0][0], vis[0][1]);
    ctx.closePath();
  };
  inked(ctx, crown, COAT, 7);
  ctx.save();
  crown();
  ctx.clip();
  dots(ctx, x - r * 1.5, y - r * 2, x + r * 1.6, y, 7, (px) => Math.max(0, ((px - x) / r) * 2 + 0.4), 'rgba(0,0,0,0.6)');
  ctx.restore();
  rim(ctx, crown, -0.8, -0.5, 8, AMBER);
  const bandLow = [];
  for (let i = 0; i <= 24; i += 1) bandLow.push(H.P(-Math.PI / 2 - 0.9 + (i / 24) * (Math.PI + 1.8), 0.46, 1.06));
  const bl = bandLow.filter((p) => p[2] > -0.2);
  inked(ctx, () => poly(ctx, [...vis, ...bl.slice().reverse()]), '#0c1226', 5);
  const [bx, by] = H.P(0, 0.82, 1.12);
  inked(ctx, () => poly(ctx, [[bx, by - r * 0.2], [bx + r * 0.12, by - r * 0.06], [bx + r * 0.08, by + r * 0.14], [bx - r * 0.08, by + r * 0.14], [bx - r * 0.12, by - r * 0.06]]), '#ffc93c', 4);
  // The peak: points on the band pushed out and down along the face's forward direction.
  const inner = [];
  const outer = [];
  for (let i = 0; i <= 12; i += 1) {
    const lon = -1.25 + (i / 12) * 2.5;
    inner.push(H.P(lon, 0.44, 1.06));
    const f = Math.cos(lon);
    outer.push(H.Q(Math.sin(lon) * 1.1, 0.36 - 0.1 * f, Math.cos(lon) * 1.0 + 0.6 * f * f));
  }
  // Its shadow across the eyes first.
  ctx.save();
  skull();
  ctx.clip();
  ctx.fillStyle = 'rgba(20,10,30,0.42)';
  ctx.beginPath();
  ctx.moveTo(inner[0][0], inner[0][1]);
  for (const p of outer) ctx.lineTo(p[0], p[1] + r * 0.2);
  for (const p of inner.slice().reverse()) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const peak = () => poly(ctx, [...inner, ...outer.slice().reverse()]);
  inked(ctx, peak, '#070b18', 6);
  ctx.strokeStyle = '#3a4a78';
  ctx.lineWidth = 3;
  ctx.beginPath();
  outer.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] - 3) : ctx.moveTo(p[0], p[1] - 3)));
  ctx.stroke();
  return H;
}

/** The guard's body: broad shoulders, coat with lapels and folds, shoulder strap, radio, badge. */
function guardBody(ctx, x, y, r) {
  const coat = () => smooth(ctx, [[x - r * 0.9, y + r * 1.2], [x - r * 1.7, y + r * 1.55], [x - r * 2.1, y + r * 2.6], [x - r * 1.8, y + r * 5.6], [x + r * 2.4, y + r * 5.6], [x + r * 2.3, y + r * 1.9], [x + r * 1.6, y + r * 1.3], [x + r * 0.7, y + r * 1.05]]);
  inked(ctx, coat, COAT, 7);
  ctx.save();
  coat();
  ctx.clip();
  dots(ctx, x - r * 2.2, y + r, x + r * 2.4, y + r * 4.5, 8, (px, py) => Math.max(0, ((px - x) / r) * 1.4 + 0.2), 'rgba(0,0,10,0.6)');
  // Folds where the reaching arm pulls the coat.
  ctx.strokeStyle = COAT_DARK;
  ctx.lineWidth = 5;
  for (const [a, b, c] of [[[x - r * 0.4, y + r * 1.9], [x - r * 1.0, y + r * 2.3], [x - r * 1.5, y + r * 2.1]], [[x - r * 0.2, y + r * 2.5], [x - r * 0.9, y + r * 2.9], [x - r * 1.5, y + r * 2.7]], [[x + r * 1.2, y + r * 2.2], [x + r * 1.4, y + r * 3], [x + r * 1.3, y + r * 3.8]]]) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]);
    ctx.stroke();
  }
  ctx.restore();
  rim(ctx, coat, -0.9, -0.3, 10, AMBER);
  // Shirt collar and tie in the opening.
  inked(ctx, () => poly(ctx, [[x - r * 0.75, y + r * 1.15], [x + r * 0.75, y + r * 1.0], [x + r * 0.35, y + r * 2.2], [x - r * 0.15, y + r * 2.25]]), '#c9d4ea', 5);
  inked(ctx, () => poly(ctx, [[x + r * 0.02, y + r * 1.25], [x + r * 0.22, y + r * 1.22], [x + r * 0.3, y + r * 2.1], [x + r * 0.08, y + r * 2.25], [x - r * 0.05, y + r * 2.1]]), '#0c1226', 4);
  // Lapels.
  inked(ctx, () => poly(ctx, [[x - r * 0.8, y + r * 1.15], [x - r * 0.15, y + r * 2.3], [x - r * 0.6, y + r * 2.6], [x - r * 1.05, y + r * 1.5]]), '#1a2a50', 5);
  inked(ctx, () => poly(ctx, [[x + r * 0.75, y + r * 1.0], [x + r * 0.35, y + r * 2.25], [x + r * 0.8, y + r * 2.5], [x + r * 1.1, y + r * 1.3]]), '#142242', 5);
  // Badge and radio.
  inked(ctx, () => poly(ctx, [[x - r * 0.9, y + r * 2.5], [x - r * 0.62, y + r * 2.46], [x - r * 0.6, y + r * 2.8], [x - r * 0.76, y + r * 2.92], [x - r * 0.92, y + r * 2.8]]), '#ffc93c', 4);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(x + r * 1.0, y + r * 1.6, r * 0.36, r * 0.6, 6); }, '#111', 4);
}

/** A closed fist seen from the thumb side, the strap twisted through it. */
function fistOnStrap(ctx, x, y, s, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(s, s);
  const f = () => smooth(ctx, [[-30, -30], [14, -34], [40, -20], [42, 14], [20, 32], [-30, 28]]);
  inked(ctx, f, SKIN, 6);
  ctx.save();
  f();
  ctx.clip();
  ctx.fillStyle = SKIN_DARK;
  ctx.fillRect(-40, 10, 90, 40);
  ctx.restore();
  rim(ctx, f, -0.6, -0.8, 7, AMBER);
  // Knuckles and finger creases.
  ctx.strokeStyle = '#7a3a22';
  ctx.lineWidth = 4;
  for (const k of [-18, -4, 10]) {
    ctx.beginPath();
    ctx.moveTo(18, k);
    ctx.quadraticCurveTo(40, k + 6, 20, k + 12);
    ctx.stroke();
  }
  // The thumb wrapped over the front.
  inked(ctx, () => smooth(ctx, [[-22, -8], [18, -2], [26, 12], [-14, 14]]), SKIN, 5);
  ctx.restore();
}

/** Notes pouring out of the split seam in a stream that fans as it falls. */
function pour(ctx, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    const t = i / n;
    const px = x - 30 * t - Math.sin(i * 2.3) * 40 * t;
    const py = y + 330 * t + Math.cos(i * 1.7) * 10;
    note(ctx, px, py, 30 + 10 * Math.sin(i), Math.sin(i * 1.9) * 1.4);
  }
}

/** The whole scene (no lettering). */
export function paintNight(ctx, w, h, comp) {
  room(ctx, w, h, comp);
  const [hx, hy] = comp.half;
  // Figures on their own layers so the beam can light only what it covers.
  const layer = () => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const guard = layer();
  const fig = layer();
  let f = guard.getContext('2d');
  const [gx, gy] = comp.guard;
  const gr = comp.gr;
  guardBody(f, gx, gy, gr);
  // The torch arm raised from behind the head, a long black torch pointing down-left at HALF.
  const [tx, ty] = comp.torch;
  const ang = Math.atan2(comp.beam[0][1] + comp.beam[2][1] - 2 * ty, comp.beam[0][0] + comp.beam[2][0] - 2 * tx);
  const back = [-Math.cos(ang), -Math.sin(ang)];
  const hand = [tx + back[0] * 92, ty + back[1] * 92];
  limb(f, [gx + gr * 0.3, gy + gr * 0.6], [gx + gr * 0.25, gy - gr * 1.75], [hand[0] + 24, hand[1] - 6], 32, 24, COAT, [-0.3, -1]);
  f.save();
  f.translate(tx, ty);
  f.rotate(ang + Math.PI);
  inked(f, () => { f.beginPath(); f.roundRect(10, -15, 130, 30, 7); }, '#1b1f27', 5);
  inked(f, () => { f.beginPath(); f.roundRect(-4, -24, 30, 48, 6); }, '#4a5162', 5);
  inked(f, () => { f.beginPath(); f.ellipse(-4, 0, 9, 23, 0, 0, Math.PI * 2); }, '#fffbe6', 3);
  f.restore();
  fistOnStrap(f, hand[0], hand[1], 0.85, ang + Math.PI / 2);
  guardHead(f, gx, gy, gr);
  f = fig.getContext('2d');
  // HALF and the tower.
  const tower = [[130, -60, 118, 68, 0.22], [196, -176, 110, 66, -0.14], [150, -292, 104, 62, 0.2], [212, -402, 98, 58, -0.22], [168, -506, 92, 56, 0.18]];
  halfBody(f, hx, hy);
  tower.forEach(([bx, by, rx, ry, rot], i) => cashBag(f, hx + bx, hy + by, rx, ry, rot, i === comp.grab ? 6 : i === 4 ? 3 : 0));
  // The guard's arm, one piece from shoulder to fist, over the tower; the strap pulled tight.
  const gb = tower[comp.grab];
  const grip = [hx + gb[0] + gb[2] + 34, hy + gb[1] + 4];
  const strapFrom = [hx + gb[0] + 30, hy + gb[1] - 30];
  f.strokeStyle = INK;
  f.lineWidth = 24;
  f.beginPath();
  f.moveTo(strapFrom[0], strapFrom[1]);
  f.lineTo(grip[0] + 20, grip[1] - 6);
  f.stroke();
  f.strokeStyle = STRAP;
  f.lineWidth = 15;
  f.stroke();
  f.strokeStyle = '#7a5a3a';
  f.lineWidth = 3;
  f.stroke();
  const sh = [gx - gr * 1.55, gy + gr * 1.95];
  const el = [(sh[0] + grip[0]) / 2 - 20, (sh[1] + grip[1]) / 2 + 34];
  limb(f, sh, el, [grip[0] + 46, grip[1] + 4], 44, 28, COAT, [-0.5, -0.86]);
  inked(f, () => { f.beginPath(); f.ellipse(grip[0] + 48, grip[1] + 4, 16, 30, -0.4, 0, Math.PI * 2); }, '#c9d4ea', 5);
  fistOnStrap(f, grip[0] + 20, grip[1], 1.3, Math.PI + 0.3);
  pour(f, strapFrom[0] - 20, strapFrom[1] + 40, 9);
  halfHead(f, hx - 40, hy - 30, comp.hr, comp.mask);
  // Light and shadow. The beam is the biggest shape: solid amber on floor and wall.
  ctx.save();
  beamShape(ctx, comp);
  ctx.clip();
  ctx.fillStyle = AMBER;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.18;
  room(ctx, w, h, comp);
  ctx.globalAlpha = 1;
  const hot = ctx.createRadialGradient(hx, hy, 40, hx, hy, 520);
  hot.addColorStop(0, 'rgba(255,246,200,0.7)');
  hot.addColorStop(1, 'rgba(255,246,200,0)');
  ctx.fillStyle = hot;
  ctx.fillRect(0, 0, w, h);
  // HALF's long ink shadow thrown down-left across the floor.
  const sil = document.createElement('canvas');
  sil.width = w;
  sil.height = h;
  const s = sil.getContext('2d');
  s.drawImage(fig, 0, 0);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = INK;
  s.fillRect(0, 0, w, h);
  const floorY = hy + 190;
  ctx.setTransform(1, 0, 1.9, -0.2, -1.9 * floorY, floorY * 1.2);
  ctx.beginPath();
  ctx.rect(0, 0, 1000, floorY + 4);
  ctx.clip();
  ctx.drawImage(sil, 0, 0);
  ctx.restore();
  // The beam's hard edges.
  ctx.save();
  beamShape(ctx, comp);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,230,150,0.9)';
  ctx.stroke();
  ctx.restore();
  // Outside the beam the figures sink into blue (the guard less: the vault lights him from behind).
  for (const [c, dark] of [[guard, 0.32], [fig, 0.5]]) {
    const l = c.getContext('2d');
    l.globalCompositeOperation = 'source-atop';
    l.fillStyle = `rgba(8,16,60,${dark})`;
    l.beginPath();
    l.rect(0, 0, w, h);
    for (const [i, p] of [comp.torch, ...comp.beam].entries()) i ? l.lineTo(p[0], p[1]) : l.moveTo(p[0], p[1]);
    l.closePath();
    l.fill('evenodd');
    l.fillStyle = 'rgba(255,200,90,0.1)';
    beamShape(l, comp);
    l.fill();
    ctx.drawImage(c, 0, 0);
  }
}

/**
 * The game-over picture, a new joke (not the cover again). Caught: HALF sits on the kerb outside
 * the bank in cuffs among burst bags, the bone half of the shell knocked off and lying in the
 * gutter, while the guard stands over them counting the money, a police light flashing. Time up:
 * HALF on the kerb alone, shell on, among the bags, watching the van's tail-lights go.
 * `p` is the photo's box on the screen; `pop` flares the police light.
 */
export function drawKerbPanel(ctx, p, caught, pop) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x, p.y, p.w, p.h);
  ctx.clip();
  ctx.translate(p.x, p.y);
  ctx.scale(p.w / 560, p.h / 672);
  // The bank's front at night, the pavement, the kerb, the road.
  ctx.fillStyle = WALL;
  ctx.fillRect(0, 0, 560, 340);
  ctx.strokeStyle = '#0a1228';
  ctx.lineWidth = 5;
  for (let y = 40; y < 340; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(560, y);
    ctx.stroke();
  }
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(40, 60, 150, 170, 6); }, '#0b1430', 6);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(230, 60, 150, 170, 6); }, '#0b1430', 6);
  letters(ctx, 'BANK', 60, 40, 30, '#c9a24a');
  ctx.fillStyle = '#56617a';
  ctx.fillRect(0, 330, 560, 112);
  ctx.strokeStyle = '#3a4459';
  ctx.lineWidth = 3;
  for (let x = -20; x < 560; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 330);
    ctx.lineTo(x - 30, 442);
    ctx.stroke();
  }
  inked(ctx, () => { ctx.beginPath(); ctx.rect(-10, 436, 580, 18); }, '#a9b1c0', 5);
  ctx.fillStyle = '#151b2a';
  ctx.fillRect(0, 456, 560, 216);
  ctx.fillStyle = '#d9b64a';
  for (let x = 20; x < 560; x += 120) ctx.fillRect(x, 600, 70, 10);
  // The light: police red and blue when caught, the moon when the van has gone.
  const lamp = (x, y, r, c) => {
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 560, 672);
  };
  if (caught) {
    lamp(40, 20, 420, `rgba(255,40,40,${0.32 + pop * 0.3})`);
    lamp(540, 60, 380, `rgba(60,110,255,${0.3 + (1 - pop) * 0.2})`);
  } else {
    lamp(470, 560, 160, 'rgba(255,40,30,0.45)');
    lamp(280, 320, 320, 'rgba(200,220,255,0.18)');
  }
  if (caught) {
    // The guard, standing over HALF, counting the notes off a wad, smug.
    const gx = 410;
    const gy = 128;
    const gr = 58;
    inked(ctx, () => poly(ctx, [[gx - 44, 400], [gx - 6, 400], [gx - 10, 452], [gx - 46, 452]]), COAT_DARK, 5);
    inked(ctx, () => poly(ctx, [[gx + 10, 400], [gx + 48, 400], [gx + 50, 452], [gx + 14, 452]]), COAT_DARK, 5);
    guardBody(ctx, gx, gy, gr);
    guardHead(ctx, gx, gy, gr, true, 0.16);
    // The wad in one hand, a note flicked off by the other.
    for (let i = 0; i < 6; i += 1) note(ctx, gx - 40 + i * 5, gy + 190 - i * 2, 46, -0.9 + i * 0.22);
    fistOnStrap(ctx, gx - 34, gy + 200, 0.6, -Math.PI / 2);
    fistOnStrap(ctx, gx + 30, gy + 176, 0.55, Math.PI / 2 + 0.6);
    note(ctx, gx + 4, gy + 150, 40, 0.9);
  } else {
    // The van going: two tail-lights down the road.
    inked(ctx, () => poly(ctx, [[392, 470], [540, 470], [552, 590], [384, 590]]), '#1d2230', 6);
    inked(ctx, () => poly(ctx, [[404, 484], [528, 484], [532, 540], [402, 540]]), '#05070c', 4);
    for (const dx of [0, 122]) {
      ctx.fillStyle = '#ff3b2a';
      ctx.beginPath();
      ctx.roundRect(396 + dx, 552, 26, 18, 4);
      ctx.fill();
    }
    // Exhaust puffs: it is going.
    for (const [x, y, r] of [[360, 592, 14], [330, 600, 20], [292, 606, 26]]) inked(ctx, () => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }, 'rgba(160,170,190,0.5)', 3);
  }
  // Bags round the kerb, burst when caught, notes in the gutter.
  cashBag(ctx, 76, 430, 64, 38, -0.2, caught ? 5 : 0);
  cashBag(ctx, 470, 470, 60, 36, 0.25, caught ? 4 : 0);
  if (caught) for (let i = 0; i < 9; i += 1) note(ctx, 40 + i * 58, 500 + ((i * 37) % 50), 36, i * 0.7);
  // HALF on the kerb: knees up, shins down to the road, wrists cuffed on the knees.
  const hx = 210;
  const lt = [-0.5, -0.86, caught ? '#ff6a5a' : '#9fb4ff'];
  limb(ctx, [hx + 10, 430], [hx + 90, 400], [hx + 104, 500], 30, 20, JACKET, lt);
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(hx + 112, 506, 32, 14, 0, 0, Math.PI * 2); }, '#141110', 5);
  limb(ctx, [hx - 20, 432], [hx + 60, 410], [hx + 60, 510], 30, 20, JACKET, lt);
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(hx + 66, 516, 32, 14, 0, 0, Math.PI * 2); }, '#141110', 5);
  const torso = () => smooth(ctx, [[hx - 60, 290], [hx + 30, 280], [hx + 60, 340], [hx + 40, 440], [hx - 40, 446], [hx - 70, 380]]);
  inked(ctx, torso, JACKET, 7);
  rim(ctx, torso, lt[0], lt[1], 9, lt[2]);
  limb(ctx, [hx - 40, 310], [hx - 10, 380], [hx + 70, 392], 20, 15, JACKET, lt);
  limb(ctx, [hx + 20, 300], [hx + 60, 360], [hx + 86, 396], 20, 15, JACKET, lt);
  glove(ctx, hx + 82, 394, 0.7, 0.2);
  glove(ctx, hx + 100, 398, 0.7, -0.1);
  if (caught) {
    // The cuffs: two steel rings and the chain between.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    for (const cx of [hx + 76, hx + 100]) {
      ctx.beginPath();
      ctx.ellipse(cx, 392, 11, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d9e2ee';
    ctx.lineWidth = 4;
    for (const cx of [hx + 76, hx + 100]) {
      ctx.beginPath();
      ctx.ellipse(cx, 392, 11, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The knocked-off bone half, face up in the gutter.
    ctx.save();
    ctx.translate(140, 476);
    ctx.rotate(1.2);
    const e = SHELLS.shard.edge.map(([a, b]) => [-a * 64, -b * 56]);
    inked(ctx, () => poly(ctx, e), '#f3ead6', 6);
    inked(ctx, () => poly(ctx, [[-6, -6], [-38, -20], [-38, -11], [-6, 3]]), '#050403', 3);
    ctx.restore();
  }
  halfHead(ctx, hx - 10, 236, 62, 'shard', caught ? { yaw: -0.3, pitch: 0.3, knocked: true } : { yaw: 0.55, pitch: 0.05 });
  ctx.restore();
}

const stills = new Map();

/** The title screen: the scene, the title over the dark wall, one button, the hook. */
export function drawNightTitle(ctx, w, h, t, comp = NIGHT_COMPS.A) {
  const key = JSON.stringify(comp);
  if (!stills.has(key)) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const cc = c.getContext('2d');
    paintNight(cc, w, h, comp);
    letters(cc, 'LAST', 40, 150, 140, '#fff3dc');
    letters(cc, 'QUARTER', 40, 272, 118, AMBER);
    caption(cc, 'EVERY BAG PAYS MORE', 44, 322, 26);
    caption(cc, 'AND SLOWS YOU DOWN.', 44, 356, 26);
    stills.set(key, c);
  }
  ctx.drawImage(stills.get(key), 0, 0);
  const [tx, ty] = comp.torch;
  const g = ctx.createRadialGradient(tx - 10, ty, 0, tx - 10, ty, 40 + Math.sin(t * 13) * 4);
  g.addColorStop(0, 'rgba(255,255,240,0.95)');
  g.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(tx - 10, ty, 44, 0, Math.PI * 2);
  ctx.fill();
}
