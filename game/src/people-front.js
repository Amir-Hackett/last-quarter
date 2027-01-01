// The people in play, standing on the floor and seen from the front or three-quarters, so a
// stranger knows them at once: HALF in the black hood with the half-black half-white plate, gloves,
// the holdalls piling up on the back with every grab; the guards in cap and long coat with a hard
// lit face and the torch in the hand where the cone starts; FULL kneeling at the drill, NEW at the
// van. Each figure's (x, y) is its body on the floor plan (the waist); the feet stand below it.
// Loot on the floor is drawn the same way: banded cash bricks, a holdall, gold bars.

const INK = '#0a0705';
const AMBER = '#ffb52e';
/** Cash is the one green thing in the game. */
export const CASH = '#3fd07e';
const CANVAS = '#d9c08a';
const STRAP = '#3b2616';
/** The guards' coat: a steel blue, a grey of its own between the black thief, the walls and the floor. */
const COAT = '#3e5684';

function ell(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function inked(ctx, shape, fill, width = 3) {
  shape();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** A limb as a thick inked stroke. */
function limb(ctx, ax, ay, bx, by, w, fill) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 4;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = w;
  ctx.stroke();
}

/** The hard shadow a standing figure throws on the floor at its feet. */
function footShadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(4,3,2,0.55)';
  ell(ctx, x + 6, y, w, w * 0.3);
  ctx.fill();
}

/** Legs that stride when `moving`: hips at y 6, feet at y 46 (local units). */
function legs(ctx, walk, moving, cloth, boot, spread = 8) {
  const sw = moving ? Math.sin(walk * 2) * 9 : 0;
  for (const side of [-1, 1]) {
    const fx = side * spread + side * sw;
    const lift = moving ? Math.max(0, side * Math.sin(walk * 2)) * 4 : 0;
    limb(ctx, side * 7, 6, fx, 42 - lift, 10, cloth);
    inked(ctx, () => ell(ctx, fx + side * 2, 45 - lift, 8, 5), boot, 2.5);
  }
}

/** The moon-phase plate, small: black half on our left, white half, two slits with living eyes. */
function smallPlate(ctx, x, y, rx, ry, phase = 'half') {
  // The shard shell, as on the cover: high cheekbones stepping in to a narrow chin.
  const half = [[0, -1.05], [0.62, -0.88], [0.92, -0.4], [1.02, 0.08], [0.62, 0.34], [0.5, 0.7], [0.16, 1.1], [0, 1.16]];
  const plate = () => poly(ctx, [...half, ...half.slice(1, -1).reverse().map(([a, b]) => [-a, b])].map(([a, b]) => [x + a * rx, y + b * ry]));
  plate();
  ctx.fillStyle = phase === 'new' ? '#1b1712' : '#fbf5e8';
  ctx.fill();
  ctx.save();
  plate();
  ctx.clip();
  ctx.fillStyle = '#050303';
  if (phase === 'half') ctx.fillRect(x - rx * 1.2, y - ry * 1.2, rx * 1.2, ry * 2.4);
  if (phase === 'crescent') {
    ell(ctx, x - rx * 0.5, y, rx * 1.05, ry * 1.25);
    ctx.fill();
  }
  ctx.restore();
  plate();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, rx * 0.16);
  ctx.stroke();
  // Slits, angled hard, a pale eye in each.
  for (const side of [-1, 1]) {
    const ex = x + side * rx * 0.42;
    const ey = y - ry * 0.12;
    ctx.fillStyle = '#000';
    poly(ctx, [[ex - side * rx * 0.3, ey + ry * 0.06], [ex + side * rx * 0.34, ey - ry * 0.12], [ex + side * rx * 0.2, ey + ry * 0.12]]);
    ctx.fill();
    ctx.fillStyle = side < 0 ? '#ffd27a' : '#fff6dc';
    ell(ctx, ex + side * rx * 0.02, ey + ry * 0.01, rx * 0.12, ry * 0.07);
    ctx.fill();
  }
}

/** One holdall on the pile: tan canvas, an ink edge, the zip gaping green with notes. */
function pileBag(ctx, x, y, w, h, rot, kind) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  // A pale canvas sack, bulging, cinched by two dark straps, the money spilling out of its mouth:
  // read as a bag of cash at a glance, not a brown loaf.
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.45); }, CANVAS, 3);
  ctx.fillStyle = 'rgba(70,46,14,0.35)';
  ctx.fillRect(-w / 2 + 3, h * 0.12, w - 6, h * 0.3);
  ctx.fillStyle = 'rgba(255,246,214,0.55)';
  ctx.fillRect(-w / 2 + 5, -h / 2 + 3, w - 10, h * 0.16);
  for (const sx of [-0.27, 0.27]) {
    ctx.fillStyle = STRAP;
    ctx.fillRect(w * sx - 2.5, -h / 2, 5, h);
  }
  ctx.fillStyle = kind === 'gold' ? '#ffd34e' : CASH;
  ctx.beginPath();
  ctx.moveTo(-w * 0.18, -h / 2 + 1);
  ctx.lineTo(-w * 0.12, -h / 2 - h * 0.45);
  ctx.lineTo(w * 0.02, -h / 2 - h * 0.3);
  ctx.lineTo(w * 0.14, -h / 2 - h * 0.5);
  ctx.lineTo(w * 0.2, -h / 2 + 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** Where each holdall sits on HALF's back (toward the back side `b`, rising over the head). */
const PILE = [[12, -24, 0.1], [22, -42, -0.12], [4, -58, 0.08], [26, -64, 0.2], [12, -80, -0.08], [22, -96, 0.12]];
/** How many holdalls show for a weight carried. */
export function pileCount(weight) {
  return Math.min(PILE.length, Math.ceil(weight / 1.2));
}
/** The top of HALF's drawn figure above its (x, y), for this weight, in local units. */
export function halfTop(weight) {
  const n = pileCount(weight);
  return n ? Math.min(-70, PILE[n - 1][1] - 14) : -70;
}

/**
 * HALF, standing on the floor, `h` px tall. `fx` is +1 facing right, -1 facing left; the plate
 * always turns to us. `weight` piles the holdalls up the back.
 */
export function drawHalf(ctx, x, y, h, { fx = 1, walk = 0, moving = false, weight = 0, kinds = [] } = {}) {
  const k = h / 120;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  footShadow(ctx, 0, 46, 26);
  const b = -fx;
  const n = pileCount(weight);
  // The webbing from the shoulders to the pile.
  if (n) {
    limb(ctx, fx * 10, -30, b * 16, -18, 4, '#7a5a34');
    limb(ctx, -fx * 14, -28, b * 18, -14, 4, '#7a5a34');
  }
  for (let i = n - 1; i >= 0; i -= 1) {
    const [dx, dy, r] = PILE[i];
    pileBag(ctx, b * dx, dy, 50, 22, b * r, kinds[i]);
  }
  legs(ctx, walk, moving, '#1a1410', '#0d0a08');
  // The jacket: black, broad at the shoulders, a hard amber rim on the lit edge.
  const torso = () => poly(ctx, [[-21, -32], [21, -32], [24, -6], [17, 10], [-17, 10], [-24, -6]]);
  inked(ctx, torso, '#17110d', 3);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-19, -30);
  ctx.lineTo(19, -30);
  ctx.stroke();
  // Straps across the chest.
  limb(ctx, fx * 18, -30, -fx * 8, 4, 3.5, '#b58a4e');
  // Arms swinging, black gloves.
  const sw = moving ? Math.sin(walk * 2) * 8 : 0;
  for (const side of [-1, 1]) {
    const hx = side * 26 + fx * (side === fx ? 4 : 0);
    const hy = 2 + side * sw;
    limb(ctx, side * 20, -26, hx, hy, 8, '#17110d');
    inked(ctx, () => ell(ctx, hx, hy + 2, 6, 6), '#0d0a08', 2.5);
    ctx.fillStyle = AMBER;
    ctx.fillRect(hx - 3, hy - 1, 6, 2);
  }
  // The hood and the plate, turned to us.
  inked(ctx, () => ell(ctx, fx * 1.5, -50, 18, 20), INK, 3);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(fx * 1.5, -50, 16.5, 18.5, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  smallPlate(ctx, fx * 3, -48, 12.5, 15, 'half');
  ctx.restore();
}

/**
 * A guard, standing, `h` px tall: cap and peak, long coat, a hard face lit from below by the torch
 * (or the back of the cap when walking away). The torch is drawn at (tx, ty), the cone's start,
 * pointing along `look`.
 */
export function drawGuard(ctx, x, y, h, { heading = 0, look = 0, walk = 0, tx = x, ty = y, alarm = false } = {}) {
  const k = h / 120;
  const away = Math.sin(heading) < -0.55;
  const fx = Math.abs(Math.cos(heading)) > 0.3 ? Math.sign(Math.cos(heading)) : Math.sign(Math.cos(look)) || 1;
  const lx = (tx - x) / k;
  const ly = (ty - y) / k;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  footShadow(ctx, 0, 46, 28);
  // The torch arm behind the body when it points away.
  const torchArm = () => {
    const sx = Math.sign(lx || fx) * 20;
    limb(ctx, sx, -24, lx, ly, 9, COAT);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(look);
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-14, -5, 18, 10, 3); }, '#3a3a40', 2.5);
    ctx.restore();
    inked(ctx, () => ell(ctx, lx, ly, 6, 6), '#141414', 2);
  };
  if (ly < -16) torchArm();
  legs(ctx, walk, true, '#141a2c', '#060606', 9);
  // The long coat, broad in the shoulder, belted, flaring at the hem.
  const coat = () => poly(ctx, [[-25, -34], [25, -34], [27, -6], [24, 28], [-24, 28], [-27, -6]]);
  inked(ctx, coat, COAT, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  poly(ctx, [[-fx * 25, -34], [-fx * 4, -34], [-fx * 6, 28], [-fx * 24, 28], [-fx * 27, -6]]);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(-25, -4, 50, 6);
  if (!away) {
    ctx.fillStyle = AMBER;
    for (const by of [-22, -12, 10, 20]) {
      ell(ctx, fx * 5, by, 2.2, 2.2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = alarm ? '#ff4a32' : AMBER;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-23, -32);
  ctx.lineTo(23, -32);
  ctx.stroke();
  // The free arm swinging at the side.
  const sw = Math.sin(walk * 2) * 7;
  const free = -Math.sign(lx || fx);
  limb(ctx, free * 22, -26, free * 27, 4 + sw, 9, COAT);
  inked(ctx, () => ell(ctx, free * 27, 6 + sw, 5.5, 5.5), '#141414', 2);
  // Head: the face lit hard from below, square jaw, brow in the cap's shadow.
  const hx = fx * 2;
  if (away) {
    inked(ctx, () => ell(ctx, hx, -46, 14, 15), '#2a1e18', 3);
  } else {
    inked(ctx, () => poly(ctx, [[hx - 13, -56], [hx + 13, -56], [hx + 14, -40], [hx + 9, -32], [hx - 9, -32], [hx - 14, -40]]), '#e2a96a', 3);
    // The shadowed half of the face, away from where he faces.
    ctx.fillStyle = 'rgba(90,40,14,0.75)';
    poly(ctx, [[hx - fx * 13, -56], [hx - fx * 1, -56], [hx - fx * 2, -32], [hx - fx * 9, -32], [hx - fx * 14, -40]]);
    ctx.fill();
    // Brows driven down, eyes, a hard mouth.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx - 10, -51);
    ctx.lineTo(hx - 2, -48);
    ctx.moveTo(hx + 10, -51);
    ctx.lineTo(hx + 2, -48);
    ctx.moveTo(hx - 5 + fx * 2, -37);
    ctx.lineTo(hx + 5 + fx * 2, -38);
    ctx.stroke();
    ctx.fillStyle = INK;
    ell(ctx, hx - 5 + fx, -45, 1.8, 1.8);
    ctx.fill();
    ell(ctx, hx + 5 + fx, -45, 1.8, 1.8);
    ctx.fill();
  }
  // The cap: a square crown, an amber badge, the peak toward where he faces.
  inked(ctx, () => poly(ctx, [[hx - 15, -56], [hx - 13, -68], [hx + 13, -68], [hx + 15, -56]]), '#121829', 3);
  if (!away) inked(ctx, () => poly(ctx, [[hx - 15, -57], [hx + 15, -57], [hx + 15 + fx * 9, -52], [hx - 12 + fx * 6, -52]]), '#06070c', 2.5);
  ctx.fillStyle = AMBER;
  if (!away) ctx.fillRect(hx - 3, -66, 6, 7);
  if (ly >= -16) torchArm();
  ctx.restore();
  // The torch's hot lens, at the cone's start (drawn at screen scale so it always reads).
  const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, 16);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.4, 'rgba(255,230,160,0.8)');
  g.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = g;
  ell(ctx, tx, ty, 16, 16);
  ctx.fill();
}

/**
 * A crew member who stays at a post: FULL kneeling at the drill (full-moon plate), NEW at the van
 * (new-moon plate), waving in the getaway.
 */
export function drawCrew(ctx, x, y, h, { phase = 'full', fx = 1, kneel = false, wave = 0 } = {}) {
  const k = h / 120;
  // No second split mask on the floor: the driller wears orange overalls and a welder's visor,
  // the driver a teal jacket, a red cap and shades.
  const driver = phase !== 'full';
  const suit = driver ? '#2b8a83' : '#d9711f';
  const legsCol = driver ? '#1f3f4a' : '#b85a14';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  footShadow(ctx, 0, 46, 24);
  if (kneel) {
    limb(ctx, -fx * 6, 8, -fx * 20, 40, 10, legsCol);
    limb(ctx, fx * 8, 8, fx * 16, 26, 10, legsCol);
    limb(ctx, fx * 16, 26, fx * 14, 44, 10, legsCol);
  } else legs(ctx, 0, false, legsCol, '#0d0a08');
  inked(ctx, () => poly(ctx, [[-19, -30], [19, -30], [22, -4], [16, 10], [-16, 10], [-22, -4]]), suit, 3);
  limb(ctx, fx * 16, -24, fx * 32, -6, 8, suit);
  if (wave) limb(ctx, -fx * 16, -24, -fx * (26 + Math.sin(wave * 9) * 8), -52, 8, suit);
  else limb(ctx, -fx * 16, -24, fx * 24, -2, 8, suit);
  if (driver) {
    inked(ctx, () => ell(ctx, 0, -46, 15, 17), '#e0a27a', 3);
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-13, -50, 26, 8, 3); }, '#111', 2);
    inked(ctx, () => { ctx.beginPath(); ctx.ellipse(0, -60, 16, 9, 0, Math.PI, 0); ctx.closePath(); }, '#d8342a', 2.5);
    inked(ctx, () => { ctx.beginPath(); ctx.rect(fx * 2, -62, fx * 20, 5); }, '#d8342a', 2);
  } else {
    // A welder's visor: a square dark hood with a green glass window.
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-15, -66, 30, 36, 5); }, '#4a4f58', 3);
    inked(ctx, () => { ctx.beginPath(); ctx.rect(-10, -56, 20, 9); }, '#3ee08a', 2);
  }
  ctx.restore();
}

/** Loot on the floor, seen like the people: banded cash bricks, a holdall, or a pair of gold bars. */
export function drawLoot(ctx, x, y, kind, s, near = false) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, s * 1.5);
  g.addColorStop(0, kind === 'gold' ? 'rgba(255,210,80,0.35)' : 'rgba(70,240,140,0.3)');
  g.addColorStop(1, 'rgba(70,240,140,0)');
  ctx.fillStyle = g;
  ell(ctx, x, y, s * 1.5, s * 1.1);
  ctx.fill();
  if (near) {
    ctx.strokeStyle = 'rgba(150,255,190,0.6)';
    ctx.lineWidth = 2;
    ell(ctx, x, y + s * 0.3, s * 1.25, s * 0.55);
    ctx.stroke();
  }
  const k = s / 30;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = 'rgba(4,3,2,0.5)';
  ell(ctx, 4, 12, 26, 7);
  ctx.fill();
  if (kind === 'cash') {
    for (const [bx, by] of [[-11, 4], [11, 4], [0, -6]]) {
      inked(ctx, () => { ctx.beginPath(); ctx.rect(bx - 12, by - 6, 24, 12); }, CASH, 2.5);
      ctx.fillStyle = '#c9f2d6';
      ctx.fillRect(bx - 12, by - 9, 24, 3);
      ctx.fillStyle = '#f6fff8';
      ctx.fillRect(bx - 3, by - 6, 6, 12);
    }
  } else if (kind === 'gold') {
    for (const [bx, by] of [[-9, 4], [9, 4], [0, -5]]) {
      inked(ctx, () => poly(ctx, [[bx - 12, by + 6], [bx + 12, by + 6], [bx + 8, by - 6], [bx - 8, by - 6]]), '#ffc93a', 2.5);
      ctx.fillStyle = '#fff1b0';
      ctx.fillRect(bx - 7, by - 4, 14, 3);
    }
  } else {
    pileBag(ctx, 0, 0, 46, 24, -0.08, 'cash');
  }
  ctx.restore();
}
