// The people seen from straight above (HALF, the guards, FULL and NEW), and the loot.

const INK = '#0a0705';
const AMBER = '#ffb52e';
/** Cash is the one green thing in the game. */
export const CASH = '#3fd07e';
const BONE = '#f4ecd8';
const JACKET = '#231b16';
const COAT = '#2c3a5e';
/** Shoulder widths, world px: HALF about 80 across, a guard about 72. */
export const SIZE = { half: 62, guard: 70, crew: 56 };

function ell(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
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

/** An arm from shoulder `p` by elbow `e` to hand `h`; `cuff`: a thin bone cuff at the glove. */
function arm(ctx, p, e, h, w, sleeve = JACKET, glove = '#2a1f19', cuff = true) {
  e = e || [(p[0] + h[0]) / 2, (p[1] + h[1]) / 2];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [c, lw] of [[INK, w + 5], [sleeve, w]]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(e[0], e[1]);
    ctx.lineTo(h[0], h[1]);
    ctx.stroke();
  }
  const a = Math.atan2(h[1] - e[1], h[0] - e[0]);
  inked(ctx, () => ell(ctx, h[0] + Math.cos(a) * 3, h[1] + Math.sin(a) * 3, w * 0.62, w * 0.5, a), glove, 2.2);
  if (!cuff) return;
  ctx.strokeStyle = BONE;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(h[0] - Math.cos(a) * 3, h[1] - Math.sin(a) * 3, 1.5, w * 0.5, a, 0, Math.PI * 2);
  ctx.stroke();
}

/** Leg `s` after `dist` px walked, half a stride `len`: [along, lift]; the planted foot stays put. */
export function footAt(dist, s, len) {
  const u = (((dist / (2 * len)) + (s > 0 ? 0 : 1)) % 2 + 2) % 2;
  if (u < 1) return [len * (1 - 2 * u), 0];
  const v = u - 1;
  return [-len + 2 * len * v * v * (3 - 2 * v), Math.sin(Math.PI * v)];
}

/** Two boots under the body along `f`, `gap` px apart; a lifted boot comes up nearer (bigger). */
function boots(ctx, f, dist, moving, len, gap, size, tone) {
  const c = Math.cos(f);
  const s = Math.sin(f);
  for (const side of [-1, 1]) {
    const [a, up] = moving ? footAt(dist, side, len) : [side * 2, 0];
    const bx = c * a - s * side * gap;
    const by = s * a + c * side * gap;
    const z = 1 + up * 0.25;
    ctx.fillStyle = 'rgba(4,3,2,0.35)';
    ell(ctx, bx + 3 + up * 5, by + 3 + up * 5, size, size * 0.6, f);
    ctx.fill();
    inked(ctx, () => ell(ctx, bx, by, size * z, size * 0.6 * z, f), tone, 2.2);
  }
}

/** A bag strapped on the back from above: canvas, the open mouth showing what's in it. */
function bagFromAbove(ctx, x, y, rot, w, h, kind) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.42); }, '#d9c08a', 2.5);
  ctx.fillStyle = 'rgba(70,45,20,0.35)';
  ctx.fillRect(-w / 2 + 3, 0, w - 6, h / 2 - 3);
  ctx.strokeStyle = '#3b2616';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -h / 2);
  ctx.lineTo(-w * 0.3, h / 2);
  ctx.moveTo(w * 0.3, -h / 2);
  ctx.lineTo(w * 0.3, h / 2);
  ctx.stroke();
  ctx.fillStyle = '#14100c';
  ell(ctx, 0, 0, w * 0.22, h * 0.24);
  ctx.fill();
  ctx.fillStyle = { gold: '#ffc93a', jewels: '#4fa8ff', painting: '#e0a830' }[kind] || CASH;
  for (const k of [-0.1, 0.08]) ctx.fillRect(w * k - 3, -h * 0.16, 6, h * 0.3);
  ctx.restore();
}

/** Where the bags ride behind the shoulders, [back, side] in units of the size. */
const PILE = [[0.62, 0], [0.8, -0.36], [0.8, 0.36], [1.1, -0.18], [1.1, 0.2], [1.36, 0]];
export function pileCount(weight) {
  return Math.min(PILE.length, Math.ceil(weight / 1.2));
}
/** How far HALF's drawing reaches from the body's centre, for this weight. */
export function halfReach(weight) {
  const n = pileCount(weight);
  return SIZE.half * (n ? PILE[n - 1][0] + 0.45 : 0.75);
}

/** HALF: `back` is where the bags have got to (a beat late); `dash` [dx, dy] stretches the body. */
export function drawHalf(ctx, x, y, { face = 0, back = face, walk = 0, moving = false, weight = 0, kinds = [], ghost = false, dash = null, skid = 0 } = {}) {
  const s = SIZE.half;
  const f = dash ? Math.atan2(dash[1], dash[0]) : face;
  const c = Math.cos(f);
  const sn = Math.sin(f);
  const dist = walk / 0.045;
  const len = s * 0.46;
  const ph = (Math.PI * dist) / (2 * len);
  const roll = moving && !dash ? Math.sin(ph) * 0.22 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (dash) {
    ctx.rotate(f);
    ctx.scale(1.4, 0.8);
    ctx.rotate(-f);
  }
  if (!ghost) {
    ctx.fillStyle = 'rgba(4,3,2,0.4)';
    ell(ctx, 6, 8, s * 0.34, s * 0.58, f);
    ctx.fill();
  }
  const BOOT = '#2e241d';
  if (dash) boots(ctx, f, 0, false, len, s * 0.12, s * 0.16, BOOT);
  else if (skid > 0) boots(ctx, f, len * 1.6, true, len, s * 0.24, s * 0.16, BOOT);
  else boots(ctx, f, dist, moving, len, s * 0.2, s * 0.17, BOOT);
  // The bags behind the shoulders, one more per grab, bouncing a beat after the step.
  const n = ghost ? 0 : pileCount(weight);
  const bc = Math.cos(back);
  const bs = Math.sin(back);
  const bob = moving ? 1 + Math.sin(ph * 2 - 1.2) * 0.04 : 1;
  for (let i = n - 1; i >= 0; i -= 1) {
    const [b, side] = PILE[i];
    bagFromAbove(ctx, -bc * b * s * bob - bs * side * s, -bs * b * s * bob + bc * side * s, back + Math.PI / 2 + side * 0.5, s * 0.78, s * 0.44, kinds[i]);
  }
  // Hips under the jacket, turned against the shoulders.
  inked(ctx, () => ell(ctx, -c * s * 0.05, -sn * s * 0.05, s * 0.17, s * 0.34, f - roll * 0.8), '#15100d', 2.5);
  // Long arms bent at the elbow pump against the legs (both thrown forward in the dash).
  for (const side of [-1, 1]) {
    const a = moving && !dash ? footAt(dist, side, len)[0] : 0;
    const ang = f + roll;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const at = (al, ac) => [ca * al - sa * side * ac, sa * al + ca * side * ac];
    const reach = dash ? s * 1.15 : skid > 0 ? s * 0.6 : s * 0.24 - a * 0.85;
    const p = at(0, s * 0.54);
    const e = dash ? at(reach * 0.5, s * 0.48) : at(reach * 0.45 - s * 0.06, s * 0.6);
    const h = dash ? at(reach, s * 0.24) : at(reach, s * 0.44);
    arm(ctx, p, e, h, s * 0.15);
  }
  // Shoulders: a lean dark jacket, wide across and narrow front to back, rolling against the hips.
  inked(ctx, () => ell(ctx, 0, 0, s * 0.22, s * 0.62, f + roll), JACKET, 3);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.17, s * 0.56, f + roll, -1, 1);
  ctx.stroke();
  // The hood, coming to a soft point at the back, and on it the split mask turned up to us.
  const hx = c * s * 0.06;
  const hy = sn * s * 0.06;
  const hr = s * 0.31;
  inked(ctx, () => {
    const b = f + Math.PI;
    const tip = [hx + Math.cos(b) * hr * 1.55, hy + Math.sin(b) * hr * 1.55];
    ctx.beginPath();
    ctx.arc(hx, hy, hr, b + 0.75, b - 0.75 + 2 * Math.PI);
    ctx.quadraticCurveTo(hx + Math.cos(b - 0.35) * hr * 1.2, hy + Math.sin(b - 0.35) * hr * 1.2, tip[0], tip[1]);
    ctx.quadraticCurveTo(hx + Math.cos(b + 0.35) * hr * 1.2, hy + Math.sin(b + 0.35) * hr * 1.2, hx + Math.cos(b + 0.75) * hr, hy + Math.sin(b + 0.75) * hr);
    ctx.closePath();
  }, INK, 3);
  ctx.save();
  ctx.translate(hx + c * s * 0.06, hy + sn * s * 0.06);
  ctx.rotate(f);
  const mask = () => ell(ctx, 0, 0, s * 0.27, s * 0.26);
  mask();
  ctx.fillStyle = BONE;
  ctx.fill();
  ctx.save();
  mask();
  ctx.clip();
  ctx.fillStyle = '#050303';
  ctx.fillRect(-s, -s, 2 * s, s);
  ctx.restore();
  ctx.strokeStyle = BONE;
  ctx.lineWidth = 2;
  mask();
  ctx.stroke();
  ctx.fillStyle = INK;
  poly(ctx, [[s * 0.02, s * 0.05], [s * 0.12, s * 0.1], [s * 0.04, s * 0.11]]);
  ctx.fill();
  ctx.fillStyle = BONE;
  poly(ctx, [[s * 0.02, -s * 0.05], [s * 0.12, -s * 0.1], [s * 0.04, -s * 0.11]]);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** Each guard's walk: half a stride (px), shoulder roll, arm swing. */
export const GAIT = {
  WARD: { len: 22, roll: 0.26, arm: 0.6 },
  VOSS: { len: 15, roll: 0.1, arm: 0.9 },
  PIKE: { len: 24, roll: 0.16, arm: 0.7 },
  KOHL: { len: 19, roll: 0.14, arm: 1 },
  'SGT. RAINES': { len: 32, roll: 0.12, arm: 0.65 },
};

/** A guard: cap along `look`, coat along `heading`, boots along `feet`; the lens at (tx, ty). */
export function drawGuard(ctx, x, y, { heading = 0, feet = heading, look = 0, walk = 0, tx = x, ty = y, alarm = false, back = 0, run = false, name = '' } = {}) {
  const s = SIZE.guard;
  const G = GAIT[name] || GAIT.WARD;
  const len = G.len * (run ? 1.35 : 1);
  const dist = walk / 0.06;
  const ph = (Math.PI * dist) / (2 * len);
  const roll = Math.sin(ph) * G.roll;
  const c = Math.cos(heading);
  const sn = Math.sin(heading);
  ctx.save();
  ctx.translate(x - Math.cos(look) * back, y - Math.sin(look) * back);
  ctx.fillStyle = 'rgba(4,3,2,0.4)';
  ell(ctx, 6, 8, s * 0.5, s * 0.4, heading);
  ctx.fill();
  boots(ctx, feet, dist, true, len, s * 0.18, s * 0.16, '#16161c');
  // The coat's tail, a beat behind the body.
  const tail = Math.sin(ph - 1) * 0.25;
  inked(ctx, () => ell(ctx, -c * s * 0.12, -sn * s * 0.12, s * 0.22, s * 0.4, heading + tail), '#222d4a', 2.5);
  // The free arm swinging from the shoulder, on the side away from the torch.
  const lx = tx - x;
  const ly = ty - y;
  const side = (-sn * lx + c * ly) >= 0 ? -1 : 1;
  const sw = Math.cos(ph) * G.arm * (run ? 1.5 : 1);
  const fsx = -Math.sin(heading + roll) * side * s * 0.45;
  const fsy = Math.cos(heading + roll) * side * s * 0.45;
  arm(ctx, [fsx, fsy], 0, [fsx + Math.cos(heading + sw) * s * 0.34, fsy + Math.sin(heading + sw) * s * 0.34], s * 0.17, COAT, '#e2a96a', false);
  // The torch arm stretched out from the shoulder, the torch in the fist, its lens where the beam starts.
  const tsx = Math.sin(heading + roll) * side * s * 0.42;
  const tsy = -Math.cos(heading + roll) * side * s * 0.42;
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(look);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-24, -5, 24, 10, 3); }, '#3a3a40', 2);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-4, -7, 6, 14, 2); }, '#8a8a92', 2);
  ctx.restore();
  arm(ctx, [tsx, tsy], 0, [lx - Math.cos(look) * 20, ly - Math.sin(look) * 20], s * 0.17, COAT, '#e2a96a', false);
  // Broad coat shoulders, red epaulettes (brighter under the alarm).
  inked(ctx, () => ell(ctx, 0, 0, s * 0.3, s * 0.52, heading + roll), COAT, 3);
  ctx.strokeStyle = '#8fa2c8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.25, s * 0.46, heading + roll, -1, 1);
  ctx.stroke();
  for (const e of [-1, 1]) {
    ctx.fillStyle = alarm ? '#ff3b2a' : '#c8322a';
    ell(ctx, -Math.sin(heading + roll) * e * s * 0.38, Math.cos(heading + roll) * e * s * 0.38, s * 0.11, s * 0.07, heading + roll);
    ctx.fill();
  }
  // The cap, turned to the look first; running, the head goes ahead of the body.
  const lean = run ? s * 0.12 : 0;
  ctx.translate(Math.cos(look) * (s * 0.04 + lean), Math.sin(look) * (s * 0.04 + lean));
  ctx.rotate(look);
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(s * 0.2, 0, s * 0.15, s * 0.22, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath(); }, '#06070c', 2);
  inked(ctx, () => ell(ctx, 0, 0, s * 0.25, s * 0.25), '#1b2440', 2.5);
  ctx.fillStyle = AMBER;
  ell(ctx, s * 0.12, 0, s * 0.05, s * 0.045);
  ctx.fill();
  ctx.restore();
  // The torch's hot lens, exactly where the beam starts.
  const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, 16);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.4, 'rgba(255,230,160,0.8)');
  g.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = g;
  ell(ctx, tx, ty, 16, 16);
  ctx.fill();
}

/** A crew member from above: FULL kneeling at the drill in orange and a welder's visor, NEW waving. */
export function drawCrew(ctx, x, y, { phase = 'full', face = 0, kneel = false, wave = 0 } = {}) {
  const s = SIZE.crew;
  const driver = phase !== 'full';
  const suit = driver ? '#2b8a83' : '#d9711f';
  const c = Math.cos(face);
  const sn = Math.sin(face);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(4,3,2,0.4)';
  ell(ctx, 5, 7, s * 0.5, s * 0.42, face);
  ctx.fill();
  boots(ctx, face, 0, false, 10, s * 0.18, s * 0.15, '#0d0a08');
  for (const side of [-1, 1]) {
    const sx = -sn * side * s * 0.48;
    const sy = c * side * s * 0.48;
    const w = driver && side > 0 ? Math.sin(wave * 9) * s * 0.4 : 0;
    const r = kneel ? s * 0.55 : driver && side > 0 ? s * 0.2 : s * 0.25;
    const o = driver && side > 0 ? 0.8 : 0.1;
    arm(ctx, [sx, sy], 0, [sx + c * (r + w) - sn * side * s * o, sy + sn * (r + w) + c * side * s * o], s * 0.17, suit, '#1a1a1a', false);
  }
  inked(ctx, () => ell(ctx, 0, 0, s * 0.32, s * 0.6, face), suit, 3);
  inked(ctx, () => ell(ctx, c * s * 0.05, sn * s * 0.05, s * 0.26, s * 0.26), driver ? '#d23a2a' : '#5c5f66', 2.5);
  ctx.save();
  ctx.translate(c * s * 0.05, sn * s * 0.05);
  ctx.rotate(face);
  ctx.fillStyle = driver ? '#d23a2a' : '#1d2a22';
  if (driver) inked(ctx, () => { ctx.beginPath(); ctx.ellipse(s * 0.2, 0, s * 0.12, s * 0.2, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath(); }, '#a82a1e', 2);
  else ctx.fillRect(s * 0.1, -s * 0.15, s * 0.1, s * 0.3);
  ctx.restore();
  ctx.restore();
}

/** Loot on the floor, known by its outline; a dropped bag spins and wears a dashed red ring. */
export function drawLoot(ctx, x, y, kind, s, near = false, dropped = false, spin = 0) {
  if (dropped) {
    ctx.strokeStyle = '#e8432c';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ell(ctx, x, y, s * 1.3, s * 1.1);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const g = ctx.createRadialGradient(x, y, 0, x, y, s * 1.5);
  g.addColorStop(0, kind === 'gold' ? 'rgba(255,210,80,0.35)' : 'rgba(70,240,140,0.3)');
  g.addColorStop(1, 'rgba(70,240,140,0)');
  ctx.fillStyle = g;
  ell(ctx, x, y, s * 1.5, s * 1.2);
  ctx.fill();
  if (near) {
    ctx.strokeStyle = 'rgba(150,255,190,0.6)';
    ctx.lineWidth = 2;
    ell(ctx, x, y, s * 1.25, s * 1.0);
    ctx.stroke();
  }
  const k = s / 30;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.scale(k, k);
  ctx.fillStyle = 'rgba(4,3,2,0.45)';
  ell(ctx, 4, 6, 26, 18);
  ctx.fill();
  if (kind === 'cash') {
    for (const [bx, by, r] of [[-11, 5, 0.2], [11, 4, -0.15], [0, -8, 0.05]]) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(r);
      inked(ctx, () => { ctx.beginPath(); ctx.rect(-12, -7, 24, 14); }, CASH, 2.5);
      ctx.fillStyle = '#f6fff8';
      ctx.fillRect(-3, -7, 6, 14);
      ctx.restore();
    }
  } else if (kind === 'jewels') {
    // Jewels behind glass: a case, three stones, a glint across the pane.
    inked(ctx, () => { ctx.beginPath(); ctx.rect(-18, -15, 36, 30); }, '#bfeaf0', 2.5);
    for (const [gx, gy, col] of [[-9, 2, '#ff4f7a'], [1, -5, '#4fa8ff'], [10, 3, '#5fffa0']]) inked(ctx, () => poly(ctx, [[gx, gy - 6], [gx + 5, gy], [gx, gy + 6], [gx - 5, gy]]), col, 1.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.lineTo(-2, -12);
    ctx.stroke();
  } else if (kind === 'painting') {
    // The painting: a gilt frame round a little landscape.
    inked(ctx, () => { ctx.beginPath(); ctx.rect(-24, -18, 48, 34); }, '#e0a830', 3);
    ctx.fillStyle = '#6fb6ff';
    ctx.fillRect(-17, -11, 34, 20);
    ctx.fillStyle = '#3f9a52';
    ctx.beginPath();
    ctx.moveTo(-17, 9);
    ctx.quadraticCurveTo(-4, -6, 17, 5);
    ctx.lineTo(17, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe35a';
    ell(ctx, 9, -5, 3.5, 3.5);
    ctx.fill();
  } else if (kind === 'gold') {
    for (const [bx, by] of [[-9, 5], [9, 5], [0, -6]]) {
      inked(ctx, () => poly(ctx, [[bx - 12, by + 6], [bx + 12, by + 6], [bx + 8, by - 6], [bx - 8, by - 6]]), '#ffc93a', 2.5);
      ctx.fillStyle = '#fff1b0';
      ctx.fillRect(bx - 7, by - 4, 14, 3);
    }
  } else bagFromAbove(ctx, 0, 0, -0.2, 50, 28, 'cash');
  ctx.restore();
}
