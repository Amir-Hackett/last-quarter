// The cast, inked in code. The Night Shift crew in their moon-phase masks (a white face plate with
// one phase inked across it: HALF, FULL, CRESCENT, NEW), black gloves and heavy duffels; the
// guards in caps with torches; the camera; the van; the drill on the vault door; the loot.
// Bodies turn with their heading, faces stay upright so eyes and brows always read. Every shape
// gets a cream rim, then heavy black ink.

export const INK = '#120d0a';
export const PAPER = '#fff1d6';
export const AMBER = '#f5a623';
export const GOLD = '#ffd45e';
export const RED = '#e8432c';
const JACKET = '#23252c';
const GLOVE = '#0c0c0e';

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

/** Fill then ink a path made by `shape`, with a cream rim under the ink when `rim` > 0. */
export function inked(ctx, shape, fill, ink = 4, rim = 0) {
  if (rim > 0) {
    shape();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = ink + rim * 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  shape();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = ink;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Two eyes looking toward `look`; `mood` (calm, sly, scared, angry, alert) sets size and brows. */
export function drawEyes(ctx, x, y, size, look, mood, opts = {}) {
  const { white = PAPER, brows = true, browColor = INK } = opts;
  const lx = Math.cos(look) * size * 0.3;
  const ly = Math.sin(look) * size * 0.28;
  for (const side of [-1, 1]) {
    const ex = x + side * size * 0.6;
    const er = mood === 'scared' ? size * 0.5 : mood === 'angry' ? size * 0.38 : size * 0.42;
    inked(ctx, () => ellipse(ctx, ex, y, er * 1.05, mood === 'angry' ? er * 0.78 : er), white, Math.max(1.5, size * 0.12));
    const pr = mood === 'scared' ? size * 0.13 : size * 0.2;
    ctx.fillStyle = INK;
    ellipse(ctx, ex + lx, y + ly, pr, pr * 1.1);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, ex + lx - pr * 0.35, y + ly - pr * 0.4, pr * 0.3, pr * 0.3);
    ctx.fill();
    if (!brows) continue;
    const by = y - er * 1.35;
    const inner = mood === 'angry' ? er * 0.8 : mood === 'scared' ? -er * 0.55 : mood === 'sly' ? er * 0.35 : mood === 'alert' ? er * 0.15 : 0;
    const outer = mood === 'angry' ? -er * 0.3 : mood === 'scared' ? er * 0.15 : -er * 0.1;
    ctx.strokeStyle = browColor;
    ctx.lineCap = 'round';
    ctx.lineWidth = size * (mood === 'angry' ? 0.26 : 0.2);
    ctx.beginPath();
    ctx.moveTo(ex + side * er * 1.05, by + outer);
    ctx.lineTo(ex - side * er * 0.55, by + inner);
    ctx.stroke();
  }
}

/**
 * The moon-phase mask: a white face plate with the phase inked across it, eye holes cut in, the
 * eyes behind them. `phase` is 'half', 'full', 'crescent' or 'new'.
 */
export function drawMask(ctx, x, y, r, phase, look, mood) {
  // Hood behind the mask.
  inked(ctx, () => ellipse(ctx, x, y - r * 0.08, r * 1.16, r * 1.2), '#16171b', Math.max(2, r * 0.1), Math.max(2, r * 0.12));
  ctx.save();
  ellipse(ctx, x, y + r * 0.04, r * 0.92, r * 1.02);
  ctx.fillStyle = phase === 'new' ? '#1b1c22' : '#f6f1e6';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = INK;
  if (phase === 'half') ctx.fillRect(x - r * 1.1, y - r * 1.2, r * 1.1, r * 2.4);
  if (phase === 'crescent') {
    ctx.beginPath();
    ctx.arc(x, y + r * 0.04, r * 1.05, 0, Math.PI * 2);
    ctx.arc(x + r * 0.42, y + r * 0.04, r * 0.98, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  }
  if (phase === 'new') {
    ctx.strokeStyle = 'rgba(255,241,214,0.5)';
    ctx.lineWidth = r * 0.06;
    ctx.beginPath();
    ctx.arc(x, y + r * 0.04, r * 0.8, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // Craters on the white side, faint.
  if (phase !== 'new') {
    ctx.fillStyle = 'rgba(120,110,95,0.22)';
    for (const [cx, cy, cr] of [[0.45, -0.45, 0.13], [0.55, 0.45, 0.1], [0.15, 0.7, 0.08]]) {
      ellipse(ctx, x + cx * r, y + cy * r, cr * r, cr * r);
      ctx.fill();
    }
  }
  ctx.restore();
  ellipse(ctx, x, y + r * 0.04, r * 0.92, r * 1.02);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.stroke();
  // Eye holes with the eyes behind them; the white of the eye reads on either side of the phase.
  drawEyes(ctx, x, y - r * 0.12, r * 0.5, look, mood, { white: '#fffaf0', brows: false });
  // Painted brows on the plate, the opposite colour of the side they sit on.
  for (const side of [-1, 1]) {
    const ex = x + side * r * 0.3;
    const by = y - r * 0.45;
    const inner = mood === 'angry' ? r * 0.14 : mood === 'scared' ? -r * 0.1 : mood === 'sly' ? r * 0.07 : 0;
    ctx.strokeStyle = phase === 'new' || (phase === 'half' && side < 0) || (phase === 'crescent' && side < 0) ? PAPER : INK;
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 0.11;
    ctx.beginPath();
    ctx.moveTo(ex + side * r * 0.2, by);
    ctx.lineTo(ex - side * r * 0.16, by + inner);
    ctx.stroke();
  }
  // A thin mouth slot.
  ctx.strokeStyle = phase === 'new' ? PAPER : INK;
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  if (mood === 'scared') ellipse(ctx, x + r * 0.05, y + r * 0.58, r * 0.12, r * 0.14);
  else {
    ctx.moveTo(x - r * 0.18, y + r * 0.58);
    ctx.lineTo(x + r * 0.22, y + r * 0.55);
  }
  ctx.stroke();
}

/** A duffel bag seen from above: dark canvas, a zip, a strap, notes (or gold) bulging out. */
export function drawDuffel(ctx, x, y, s, rot = 0, contents = 'cash', glow = 0) {
  if (glow > 0) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, s * 2.2);
    g.addColorStop(0, `rgba(255,205,90,${0.5 * glow})`);
    g.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, s * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const w = s * 1.5;
  const h = s * 0.85;
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.45); }, '#2d3340', Math.max(2, s * 0.11), Math.max(2, s * 0.12));
  // What's spilling from the open zip.
  if (contents === 'gold') {
    for (const k of [-0.3, 0, 0.3]) inked(ctx, () => { ctx.beginPath(); ctx.roundRect(w * k - s * 0.2, -h * 0.3, s * 0.4, s * 0.24, 2); }, GOLD, Math.max(1.5, s * 0.07));
  } else {
    for (const k of [-0.28, 0.02, 0.3]) inked(ctx, () => { ctx.beginPath(); ctx.roundRect(w * k - s * 0.18, -h * 0.34, s * 0.36, s * 0.22, 2); }, '#d9c27a', Math.max(1.5, s * 0.07));
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, h * 0.12);
  ctx.lineTo(w * 0.42, h * 0.12);
  ctx.stroke();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = Math.max(1.5, s * 0.09);
  ctx.beginPath();
  ctx.moveTo(-w * 0.25, h * 0.5);
  ctx.quadraticCurveTo(0, h * 0.95, w * 0.25, h * 0.5);
  ctx.stroke();
  ctx.restore();
}

/** A strapped bundle of notes, the small grab. */
export function drawCash(ctx, x, y, s, glow = 1) {
  if (glow > 0) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, s * 2.3);
    g.addColorStop(0, `rgba(255,214,94,${0.5 * glow})`);
    g.addColorStop(1, 'rgba(255,214,94,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, s * 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 2; i >= 0; i -= 1) {
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(x - s + i * 3, y - s * 0.6 - i * 4, s * 2, s * 1.2, 3); }, i === 0 ? '#e6d38c' : '#c9b56b', Math.max(2, s * 0.13), i === 0 ? Math.max(2, s * 0.14) : 0);
  }
  inked(ctx, () => { ctx.beginPath(); ctx.rect(x - s * 0.22, y - s * 0.62, s * 0.44, s * 1.24); }, AMBER, Math.max(1.5, s * 0.08));
  ctx.strokeStyle = 'rgba(18,13,10,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x - s * 0.6, y, s * 0.22, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * A crew member from above, in a dark jacket and black gloves, body turned to `facing`, mask
 * upright. `bags` is the carried weight (duffels slung on the back, one per 2.5 or so).
 */
export function drawRobber(ctx, x, y, facing, s, opts = {}) {
  const { walk = 0, mood = 'sly', bags = 0, phase = 'half', look = facing, head = 1, pose = 'walk', bagKinds = [] } = opts;
  const fx = Math.cos(facing);
  const fy = Math.sin(facing);
  const px = -fy;
  const py = fx;
  const ink = Math.max(2, s * 0.1);
  const rim = Math.max(2, s * 0.12);
  // Feet stepping under the body.
  for (const side of [-1, 1]) {
    const stride = pose === 'walk' ? Math.sin(walk * 2 + (side > 0 ? Math.PI : 0)) * s * 0.42 : 0;
    inked(ctx, () => ellipse(ctx, x + px * side * s * 0.32 + fx * (stride + s * 0.1), y + py * side * s * 0.32 + fy * (stride + s * 0.1), s * 0.28, s * 0.17, facing), GLOVE, ink * 0.8, rim * 0.8);
  }
  // Duffels on the back, stacked, swelling with the haul.
  const n = Math.min(3, Math.ceil(bags / 2.2));
  for (let i = n - 1; i >= 0; i -= 1) {
    const bx = x - fx * s * (0.55 + i * 0.32) + px * s * (i % 2 ? 0.25 : -0.12);
    const by = y - fy * s * (0.55 + i * 0.32) + py * s * (i % 2 ? 0.25 : -0.12);
    drawDuffel(ctx, bx, by, s * (0.62 + Math.min(1.4, bags) * 0.06), facing + Math.PI / 2 + (i - 1) * 0.25, bagKinds[i] === 'gold' ? 'gold' : 'cash', 0);
  }
  // Shoulders and arms (black gloves), swinging opposite the feet.
  for (const side of [-1, 1]) {
    const swing = pose === 'walk' ? Math.sin(walk * 2 + (side > 0 ? 0 : Math.PI)) * s * 0.3 : pose === 'reach' ? s * 0.5 : 0;
    const sx = x + px * side * s * 0.62;
    const sy = y + py * side * s * 0.62;
    const hx = sx + fx * (swing + s * 0.15) + px * side * s * 0.12;
    const hy = sy + fy * (swing + s * 0.15) + py * side * s * 0.12;
    ctx.lineCap = 'round';
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = s * 0.42;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = s * 0.34;
    ctx.stroke();
    ctx.strokeStyle = JACKET;
    ctx.lineWidth = s * 0.22;
    ctx.stroke();
    inked(ctx, () => ellipse(ctx, hx, hy, s * 0.17, s * 0.17), GLOVE, ink * 0.7);
  }
  inked(ctx, () => ellipse(ctx, x, y, s * 0.48, s * 0.72, facing), JACKET, ink, rim);
  // An amber reflective stripe across the shoulders: crew kit.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = s * 0.1;
  ctx.beginPath();
  ctx.moveTo(x + px * s * 0.62 - fx * s * 0.12, y + py * s * 0.62 - fy * s * 0.12);
  ctx.lineTo(x - px * s * 0.62 - fx * s * 0.12, y - py * s * 0.62 - fy * s * 0.12);
  ctx.stroke();
  drawMask(ctx, x + fx * s * 0.12, y + fy * s * 0.12 - s * 0.1, s * 0.5 * head, phase, look, mood);
}

/** A guard from above: navy uniform, cap, a torch in the hand pointing where they look. */
export function drawGuard(ctx, x, y, heading, look, s, opts = {}) {
  const { walk = 0, mood = 'alert', torch = true, head = 1, skin = '#c98f62' } = opts;
  const fx = Math.cos(heading);
  const fy = Math.sin(heading);
  const px = -fy;
  const py = fx;
  const ink = Math.max(2, s * 0.1);
  const rim = Math.max(2, s * 0.12);
  for (const side of [-1, 1]) {
    const stride = Math.sin(walk * 2 + (side > 0 ? Math.PI : 0)) * s * 0.4;
    inked(ctx, () => ellipse(ctx, x + px * side * s * 0.3 + fx * stride, y + py * side * s * 0.3 + fy * stride, s * 0.27, s * 0.16, heading), '#111318', ink * 0.8, rim * 0.8);
  }
  // Torch arm reaches toward the look direction.
  const lx = Math.cos(look);
  const ly = Math.sin(look);
  const tx = x + lx * s * 0.95;
  const ty = y + ly * s * 0.95;
  ctx.lineCap = 'round';
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = s * 0.42;
  ctx.beginPath();
  ctx.moveTo(x + px * s * 0.5, y + py * s * 0.5);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = s * 0.34;
  ctx.stroke();
  ctx.strokeStyle = '#2a3a66';
  ctx.lineWidth = s * 0.22;
  ctx.stroke();
  if (torch) {
    inked(ctx, () => { ctx.save(); ctx.translate(tx, ty); ctx.rotate(look); ctx.beginPath(); ctx.roundRect(-s * 0.12, -s * 0.12, s * 0.5, s * 0.24, 3); ctx.restore(); }, '#3a3a3a', ink * 0.7);
    ctx.fillStyle = '#fff6c8';
    ellipse(ctx, tx + lx * s * 0.38, ty + ly * s * 0.38, s * 0.07, s * 0.13, look);
    ctx.fill();
  }
  inked(ctx, () => ellipse(ctx, x, y, s * 0.5, s * 0.74, heading), '#2a3a66', ink, rim);
  // Shoulder patches.
  for (const side of [-1, 1]) {
    ctx.fillStyle = AMBER;
    ellipse(ctx, x + px * side * s * 0.46, y + py * side * s * 0.46, s * 0.11, s * 0.11);
    ctx.fill();
  }
  // Head, cap, face.
  const hr = s * 0.48 * head;
  const hx = x + fx * s * 0.08;
  const hy = y + fy * s * 0.08 - s * 0.1;
  inked(ctx, () => ellipse(ctx, hx, hy, hr * 0.92, hr), skin, ink, rim);
  inked(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(hx - hr * 1.02, hy - hr * 0.25);
    ctx.quadraticCurveTo(hx - hr * 0.9, hy - hr * 1.3, hx, hy - hr * 1.28);
    ctx.quadraticCurveTo(hx + hr * 0.9, hy - hr * 1.3, hx + hr * 1.02, hy - hr * 0.25);
    ctx.closePath();
  }, '#1d2950', ink * 0.85);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(hx - hr * 1.15, hy - hr * 0.36, hr * 2.3, hr * 0.28, hr * 0.12); }, INK, ink * 0.4);
  inked(ctx, () => ellipse(ctx, hx, hy - hr * 0.82, hr * 0.2, hr * 0.17), GOLD, ink * 0.45);
  drawEyes(ctx, hx, hy + hr * 0.12, hr * 0.5, look, mood, { browColor: '#2a1a10' });
  ctx.strokeStyle = '#4a2a18';
  ctx.lineWidth = Math.max(1.5, hr * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'angry') {
    ctx.moveTo(hx - hr * 0.3, hy + hr * 0.66);
    ctx.quadraticCurveTo(hx, hy + hr * 0.5, hx + hr * 0.3, hy + hr * 0.66);
  } else {
    ctx.moveTo(hx - hr * 0.2, hy + hr * 0.6);
    ctx.lineTo(hx + hr * 0.2, hy + hr * 0.6);
  }
  ctx.stroke();
}

/** A ceiling camera on its bracket, the lens on `look`, a red light that blinks. */
export function drawCamera(ctx, x, y, look, s, t) {
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(x - s * 0.35, y - s * 0.35, s * 0.7, s * 0.7, 4); }, '#3b3f48', Math.max(2, s * 0.1), Math.max(2, s * 0.1));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(look);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-s * 0.1, -s * 0.28, s * 0.95, s * 0.56, 6); }, '#d9d3c6', Math.max(2, s * 0.1));
  inked(ctx, () => { ctx.beginPath(); ctx.arc(s * 0.88, 0, s * 0.2, 0, Math.PI * 2); }, '#151820', Math.max(2, s * 0.08));
  ctx.restore();
  ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ff3b2a' : '#5a1a12';
  ctx.beginPath();
  ctx.arc(x, y, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
}

/** The getaway van from above, back doors open toward the hall, NEW at the wheel. */
export function drawVan(ctx, x, y, w, h, t, opts = {}) {
  const { hurry = false } = opts;
  // Body: nose to the left (out of the bay), back doors at the right.
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); }, '#2c2f36', 6, 4);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(x + w * 0.04, y + h * 0.1, w * 0.26, h * 0.8, 12); }, '#566070', 4);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(x + w * 0.36, y + h * 0.12, w * 0.6, h * 0.76, 8); }, '#191b20', 4);
  ctx.strokeStyle = 'rgba(255,241,214,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.36 + (w * 0.6 * i) / 5, y + h * 0.14);
    ctx.lineTo(x + w * 0.36 + (w * 0.6 * i) / 5, y + h * 0.86);
    ctx.stroke();
  }
  // Open back doors swung out.
  for (const side of [-1, 1]) {
    const hx = x + w;
    const hy = side < 0 ? y + 6 : y + h - 6;
    inked(ctx, () => {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(side * -0.9);
      ctx.beginPath();
      ctx.roundRect(0, -6, h * 0.46, 12, 4);
      ctx.restore();
    }, '#3a3e47', 4);
  }
  // Headlights and brake lights.
  ctx.fillStyle = '#fff4c2';
  ctx.beginPath();
  ctx.arc(x + 6, y + h * 0.18, 6, 0, Math.PI * 2);
  ctx.arc(x + 6, y + h * 0.82, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hurry && Math.sin(t * 12) > 0 ? '#ff2b1a' : '#8a1d12';
  ctx.fillRect(x + w - 8, y + h * 0.08, 6, 14);
  ctx.fillRect(x + w - 8, y + h * 0.92 - 14, 6, 14);
  // NEW, the driver, in the cab: an all-black mask.
  drawMask(ctx, x + w * 0.17, y + h * 0.34, 17, 'new', 0, 'sly');
}

/** The drill rig clamped on the vault door: a timer ring of its progress, sparks while it bites. */
export function drawDrill(ctx, x, y, s, progress, jammed, kick, t) {
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(x - s * 0.5, y - s * 0.45, s * 1.1, s * 0.9, 8); }, jammed ? '#7a2a1a' : '#4a4f5a', 5, 3);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(x + s * 0.6, y - s * 0.12, s * 0.65, s * 0.24, 4); }, '#bfc4cc', 4);
  inked(ctx, () => { ctx.beginPath(); ctx.arc(x, y, s * 0.24, 0, Math.PI * 2); }, AMBER, 3);
  // Timer ring.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = jammed ? RED : GOLD;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.92, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.stroke();
  if (!jammed) {
    for (let i = 0; i < 5; i += 1) {
      const a = t * 9 + i * 1.3;
      ctx.strokeStyle = i % 2 ? '#fff3b0' : AMBER;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + s * 1.25, y);
      ctx.lineTo(x + s * 1.25 + Math.cos(a) * s * 0.35, y + Math.sin(a) * s * 0.5);
      ctx.stroke();
    }
  } else if (kick > 0) {
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, s * 1.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * kick);
    ctx.stroke();
  }
}

/** The round vault door from above: a thick steel disc, bolts, a wheel. Open, it swings aside. */
export function drawVaultDoor(ctx, x, y, r, open) {
  if (open) {
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(x - r * 0.3, y - r * 2.1, r * 0.6, r * 1.5, 10); }, '#8d939c', 6, 3);
    return;
  }
  inked(ctx, () => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }, '#8d939c', 7, 4);
  inked(ctx, () => { ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, Math.PI * 2); }, '#a9aeb6', 4);
  ctx.fillStyle = INK;
  for (let i = 0; i < 10; i += 1) {
    const a = (Math.PI * 2 * i) / 10;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, r * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  for (let i = 0; i < 3; i += 1) {
    const a = (Math.PI * i) / 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45);
    ctx.lineTo(x - Math.cos(a) * r * 0.45, y - Math.sin(a) * r * 0.45);
    ctx.stroke();
  }
}
