// The cast, inked in code: Pip the ant runner (petal bandana over the jaw, loot sack on the back),
// the warden bees in watch caps, the crew waiting at the crack, and the loot. Bodies turn with
// their heading; faces stay upright so their eyes and brows always read. Every shape gets a cream
// sticker rim, then heavy black ink.

export const INK = '#140c07';
export const PAPER = '#fff3d6';
export const AMBER = '#f5a623';
export const GOLD = '#ffd45e';
export const RED = '#e0442c';
export const HONEY = '#ffb627';

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

/** Fill then ink a path made by `shape`, with a cream rim under the ink when `rim` > 0. */
function inked(ctx, shape, fill, ink = 4, rim = 0) {
  if (rim > 0) {
    shape();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = ink + rim * 2;
    ctx.stroke();
  }
  shape();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = ink;
  ctx.stroke();
}

/** Two cartoon eyes looking toward `look` (radians); `mood` sets lids and brows. */
export function drawEyes(ctx, x, y, size, look, mood, tint = PAPER) {
  const gap = size * 0.95;
  const lx = Math.cos(look) * size * 0.32;
  const ly = Math.sin(look) * size * 0.3;
  for (const side of [-1, 1]) {
    const ex = x + side * gap * 0.55;
    const er = mood === 'scared' ? size * 0.62 : size * 0.52;
    inked(ctx, () => ellipse(ctx, ex, y, er * 0.9, er * 1.1), tint, Math.max(2, size * 0.14));
    const pr = mood === 'scared' ? size * 0.16 : mood === 'angry' ? size * 0.24 : size * 0.27;
    ctx.fillStyle = INK;
    ellipse(ctx, ex + lx, y + ly, pr, pr * 1.15);
    ctx.fill();
    ctx.fillStyle = PAPER;
    ellipse(ctx, ex + lx - pr * 0.35, y + ly - pr * 0.4, pr * 0.32, pr * 0.32);
    ctx.fill();
    if (mood === 'sleepy') {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(ex, y, er * 0.95, er * 1.15, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    // Brows: flat, worried (up in the middle) or angry (down in the middle).
    // Inner end (toward the nose) drops for angry, rises for scared.
    const by = y - er * 1.3;
    const inner = mood === 'angry' ? er * 0.75 : mood === 'scared' ? -er * 0.55 : mood === 'sly' ? er * 0.25 : 0;
    const outer = mood === 'angry' ? -er * 0.35 : mood === 'scared' ? er * 0.1 : -er * 0.1;
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.lineWidth = size * (mood === 'angry' ? 0.3 : 0.22);
    ctx.beginPath();
    ctx.moveTo(ex + side * er * 1.0, by + outer);
    ctx.lineTo(ex - side * er * 0.55, by + inner);
    ctx.stroke();
    if (tint !== PAPER) {
      ctx.strokeStyle = tint;
      ctx.lineWidth = size * 0.08;
      ctx.stroke();
    }
  }
}

/** A honey drop (or the glow of one). */
export function drawDrop(ctx, x, y, s, glow = 1) {
  if (glow > 0) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, s * 2.4);
    g.addColorStop(0, `rgba(255,214,94,${0.55 * glow})`);
    g.addColorStop(1, 'rgba(255,214,94,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, s * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  inked(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(x, y - s * 1.25);
    ctx.bezierCurveTo(x + s * 0.5, y - s * 0.55, x + s, y - s * 0.1, x + s, y + s * 0.3);
    ctx.arc(x, y + s * 0.3, s, 0, Math.PI);
    ctx.bezierCurveTo(x - s, y - s * 0.1, x - s * 0.5, y - s * 0.55, x, y - s * 1.25);
    ctx.closePath();
  }, GOLD, Math.max(2.5, s * 0.22), Math.max(2, s * 0.18));
  ctx.fillStyle = PAPER;
  ellipse(ctx, x - s * 0.38, y + s * 0.05, s * 0.2, s * 0.32, -0.4);
  ctx.fill();
}

function hexPath(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = rot + (Math.PI / 3) * i;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

/** A heavy chunk of honeycomb, dripping. */
export function drawComb(ctx, x, y, s, glow = 1) {
  if (glow > 0) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, s * 2.6);
    g.addColorStop(0, `rgba(255,190,60,${0.6 * glow})`);
    g.addColorStop(1, 'rgba(255,190,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, s * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const r = s * 0.62;
  const cells = [[0, 0], [-1.5, -0.866], [1.5, -0.866], [0, -1.732], [-1.5, 0.866], [1.5, 0.866]];
  for (const [cx, cy] of cells) inked(ctx, () => hexPath(ctx, x + cx * r * 0.62, y + cy * r * 0.62, r * 0.62), HONEY, Math.max(2, s * 0.12), Math.max(2, s * 0.14));
  for (const [cx, cy] of cells) {
    ctx.fillStyle = 'rgba(255,243,214,0.75)';
    ellipse(ctx, x + cx * r * 0.62 - r * 0.15, y + cy * r * 0.62 - r * 0.15, r * 0.14, r * 0.2, -0.5);
    ctx.fill();
  }
  inked(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(x + r * 0.2, y + r * 0.9);
    ctx.quadraticCurveTo(x + r * 0.5, y + r * 1.9, x + r * 0.2, y + r * 2);
    ctx.quadraticCurveTo(x - r * 0.1, y + r * 1.8, x + r * 0.2, y + r * 0.9);
  }, GOLD, Math.max(2, s * 0.1));
}

/** The Royal Jelly cell: a big capped cell, glowing; `chew` 0..1 shows the cap being bitten open. */
export function drawJellyCell(ctx, x, y, r, chew, ready, t) {
  const pulse = 0.75 + 0.25 * Math.sin(t * 4);
  if (ready) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
    g.addColorStop(0, `rgba(255,248,220,${0.75 * pulse})`);
    g.addColorStop(0.5, `rgba(255,200,90,${0.35 * pulse})`);
    g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  inked(ctx, () => hexPath(ctx, x, y, r * 1.15, Math.PI / 6), '#8a4f17', 6, 4);
  inked(ctx, () => hexPath(ctx, x, y, r * 0.85, Math.PI / 6), ready ? '#fff0c4' : '#5b3210', 4);
  if (ready) {
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, x - r * 0.25, y - r * 0.25, r * 0.18, r * 0.28, -0.6);
    ctx.fill();
    // A crown mark on the cap: this one is the queen's.
    ctx.fillStyle = AMBER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.42, y + r * 0.2);
    ctx.lineTo(x - r * 0.42, y - r * 0.18);
    ctx.lineTo(x - r * 0.2, y + r * 0.02);
    ctx.lineTo(x, y - r * 0.3);
    ctx.lineTo(x + r * 0.2, y + r * 0.02);
    ctx.lineTo(x + r * 0.42, y - r * 0.18);
    ctx.lineTo(x + r * 0.42, y + r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (ready && chew > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * chew);
    ctx.stroke();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 6;
    ctx.stroke();
  }
}

/**
 * Pip, the runner: an ink-black ant seen from above, body turned to `facing`, the face upright.
 * `carry` is the haul on the back (a leaf sack that swells and glows), `mood` the face.
 */
export function drawAnt(ctx, x, y, facing, s, opts = {}) {
  const { walk = 0, mood = 'sly', sack = 0, bandana = RED, look = facing, body = INK, head = 1 } = opts;
  const fx = Math.cos(facing);
  const fy = Math.sin(facing);
  const hx = x + fx * s * 1.05;
  const hy = y + fy * s * 1.05;
  const ax = x - fx * s * 0.95;
  const ay = y - fy * s * 0.95;
  // Legs: three pairs off the thorax, swinging with the walk.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    for (let i = -1; i <= 1; i += 1) {
      for (const side of [-1, 1]) {
        const swing = Math.sin(walk * 2 + i * 2.1 + (side > 0 ? Math.PI : 0)) * 0.35;
        const base = facing + side * (Math.PI / 2) + i * 0.55 * side + swing;
        const kx = x + Math.cos(base) * s * 0.95;
        const ky = y + Math.sin(base) * s * 0.95;
        const fa = base + side * 0.5 - i * 0.25 * side;
        const tx = kx + Math.cos(fa) * s * 0.75;
        const ty = ky + Math.sin(fa) * s * 0.75;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(kx, ky);
        ctx.lineTo(tx, ty);
        ctx.strokeStyle = pass === 0 ? PAPER : INK;
        ctx.lineWidth = pass === 0 ? s * 0.34 : s * 0.16;
        ctx.stroke();
      }
    }
  }
  // Antennae.
  for (const pass of [0, 1]) {
    for (const side of [-1, 1]) {
      const a = facing + side * 0.5;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(hx + Math.cos(a) * s * 0.9, hy + Math.sin(a) * s * 0.9 - s * 0.3, hx + Math.cos(facing + side * 0.85) * s * 1.35, hy + Math.sin(facing + side * 0.85) * s * 1.35 - s * 0.35);
      ctx.strokeStyle = pass === 0 ? PAPER : INK;
      ctx.lineWidth = pass === 0 ? s * 0.28 : s * 0.12;
      ctx.stroke();
    }
  }
  const rim = Math.max(2, s * 0.16);
  const ink = Math.max(2, s * 0.13);
  inked(ctx, () => ellipse(ctx, ax, ay, s * 0.78, s * 0.62, facing), body, ink, rim);
  inked(ctx, () => ellipse(ctx, x, y, s * 0.42, s * 0.34, facing), body, ink, rim);
  // The loot sack: a tied burlap bag on the abdomen, bigger and brighter with every drop.
  if (sack > 0) {
    const sr = s * (0.46 + Math.min(0.8, sack * 0.1));
    const sx = ax - fx * s * 0.2;
    const sy = ay - fy * s * 0.2;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 2.3);
    g.addColorStop(0, 'rgba(255,220,110,0.8)');
    g.addColorStop(1, 'rgba(255,220,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 2.3, 0, Math.PI * 2);
    ctx.fill();
    const kx = sx + fx * sr * 0.95;
    const ky = sy + fy * sr * 0.95;
    inked(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(kx, ky);
      ctx.lineTo(kx + Math.cos(facing + 0.7) * sr * 0.5, ky + Math.sin(facing + 0.7) * sr * 0.5);
      ctx.lineTo(kx + Math.cos(facing - 0.7) * sr * 0.5, ky + Math.sin(facing - 0.7) * sr * 0.5);
      ctx.closePath();
    }, '#e8c88a', ink * 0.8, rim);
    inked(ctx, () => ellipse(ctx, sx, sy, sr, sr * 0.92, facing), '#e3bf7c', ink, rim);
    ctx.strokeStyle = 'rgba(120,80,30,0.55)';
    ctx.lineWidth = Math.max(1, s * 0.05);
    for (const k of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(facing + Math.PI / 2) * sr * k - fx * sr * 0.7, sy + Math.sin(facing + Math.PI / 2) * sr * k - fy * sr * 0.7);
      ctx.lineTo(sx + Math.cos(facing + Math.PI / 2) * sr * k + fx * sr * 0.6, sy + Math.sin(facing + Math.PI / 2) * sr * k + fy * sr * 0.6);
      ctx.stroke();
    }
    drawDrop(ctx, sx, sy + sr * 0.08, sr * 0.36, 0);
  }
  // Head, bandana and the upright face.
  const hr = s * 0.62 * head;
  inked(ctx, () => ellipse(ctx, hx, hy, hr, hr * 0.95), body, ink, rim);
  // The bandana: a cloth triangle tied over the jaw, its point hanging below the chin.
  inked(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(hx - hr * 1.0, hy + hr * 0.02);
    ctx.quadraticCurveTo(hx, hy + hr * 0.3, hx + hr * 1.0, hy + hr * 0.02);
    ctx.lineTo(hx + hr * 0.55, hy + hr * 0.75);
    ctx.lineTo(hx, hy + hr * 1.38);
    ctx.lineTo(hx - hr * 0.55, hy + hr * 0.75);
    ctx.closePath();
  }, bandana, ink * 0.8);
  // Bandana knot tails, flapping behind.
  const bx = hx - fx * hr * 0.9;
  const by = hy - fy * hr * 0.9 + hr * 0.25;
  const flap = Math.sin(walk * 3) * 0.3;
  inked(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - Math.cos(facing - 0.4 + flap) * hr * 0.9, by - Math.sin(facing - 0.4 + flap) * hr * 0.9);
    ctx.lineTo(bx - Math.cos(facing + 0.1 + flap) * hr * 0.7, by - Math.sin(facing + 0.1 + flap) * hr * 0.7);
    ctx.closePath();
  }, bandana, ink * 0.7);
  ctx.fillStyle = PAPER;
  for (const [dx, dy] of [[-0.42, 0.42], [0.36, 0.4], [0, 0.72], [-0.12, 1.05]]) {
    ellipse(ctx, hx + dx * hr, hy + dy * hr, hr * 0.07, hr * 0.07);
    ctx.fill();
  }
  drawEyes(ctx, hx, hy - hr * 0.25, hr * 0.62, look, mood);
}

/**
 * A warden bee in a watch cap, from above: fuzzy striped body along `heading`, wings a blur, the
 * face upright with its eyes on `look`, the way its beam points.
 */
export function drawBee(ctx, x, y, heading, look, s, opts = {}) {
  const { flap = 0, mood = 'alert', alarm = 0, head = 1 } = opts;
  const fx = Math.cos(heading);
  const fy = Math.sin(heading);
  const ink = Math.max(2.5, s * 0.12);
  const rim = Math.max(2, s * 0.14);
  // Wings, beating.
  const beat = 0.75 + 0.25 * Math.sin(flap);
  for (const side of [-1, 1]) {
    const a = heading + side * 1.95;
    const wx = x + Math.cos(a) * s * 0.75;
    const wy = y + Math.sin(a) * s * 0.75;
    inked(ctx, () => ellipse(ctx, wx, wy, s * 0.85 * beat, s * 0.45, a), 'rgba(235,246,255,0.72)', ink * 0.7);
    ctx.strokeStyle = 'rgba(20,12,7,0.35)';
    ctx.lineWidth = ink * 0.4;
    ctx.beginPath();
    ctx.moveTo(wx - Math.cos(a) * s * 0.5 * beat, wy - Math.sin(a) * s * 0.5 * beat);
    ctx.lineTo(wx + Math.cos(a) * s * 0.5 * beat, wy + Math.sin(a) * s * 0.5 * beat);
    ctx.stroke();
  }
  // Stinger.
  const tx = x - fx * s * 1.2;
  const ty = y - fy * s * 1.2;
  inked(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(tx + fy * s * 0.18, ty - fx * s * 0.18);
    ctx.lineTo(tx - fx * s * 0.45, ty - fy * s * 0.45);
    ctx.lineTo(tx - fy * s * 0.18, ty + fx * s * 0.18);
    ctx.closePath();
  }, INK, ink * 0.6);
  // The striped body.
  const yellow = alarm > 0.5 ? '#ffb02e' : '#ffcc33';
  inked(ctx, () => ellipse(ctx, x, y, s * 1.05, s * 0.82, heading), yellow, ink, rim);
  ctx.save();
  ellipse(ctx, x, y, s * 1.05, s * 0.82, heading);
  ctx.clip();
  ctx.fillStyle = INK;
  for (const k of [-0.55, -0.05]) {
    ctx.save();
    ctx.translate(x + fx * s * k, y + fy * s * k);
    ctx.rotate(heading);
    ctx.fillRect(-s * 0.13, -s, s * 0.26, s * 2);
    ctx.restore();
  }
  ctx.restore();
  ellipse(ctx, x, y, s * 1.05, s * 0.82, heading);
  ctx.strokeStyle = INK;
  ctx.lineWidth = ink;
  ctx.stroke();
  // Head with the watch cap and the face.
  const hx = x + fx * s * (0.95 + (head - 1) * 0.45);
  const hy = y + fy * s * (0.95 + (head - 1) * 0.45);
  const hr = s * 0.62 * head;
  inked(ctx, () => ellipse(ctx, hx, hy, hr, hr * 0.92), '#2b1a0c', ink, rim);
  inked(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(hx - hr * 1.05, hy - hr * 0.35);
    ctx.quadraticCurveTo(hx, hy - hr * 1.55, hx + hr * 1.05, hy - hr * 0.35);
    ctx.closePath();
  }, '#3a2a5a', ink * 0.8);
  inked(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(hx - hr * 1.2, hy - hr * 0.32);
    ctx.lineTo(hx + hr * 1.2, hy - hr * 0.32);
    ctx.lineTo(hx + hr * 0.9, hy - hr * 0.12);
    ctx.lineTo(hx - hr * 0.9, hy - hr * 0.12);
    ctx.closePath();
  }, INK, ink * 0.5);
  inked(ctx, () => ellipse(ctx, hx, hy - hr * 0.78, hr * 0.2, hr * 0.17), GOLD, ink * 0.5);
  drawEyes(ctx, hx, hy + hr * 0.22, hr * 0.55, look, mood, '#fff7e0');
  // Mouth: gritted teeth when angry, a flat line otherwise.
  if (mood === 'angry') {
    const mw = hr * 0.5;
    const mh = hr * 0.22;
    const my = hy + hr * 0.62;
    inked(ctx, () => {
      ctx.beginPath();
      ctx.roundRect(hx - mw / 2, my, mw, mh, mh * 0.4);
    }, PAPER, Math.max(1.5, hr * 0.07));
    ctx.lineWidth = Math.max(1, hr * 0.04);
    ctx.beginPath();
    ctx.moveTo(hx - mw / 2, my + mh / 2);
    ctx.lineTo(hx + mw / 2, my + mh / 2);
    for (const k of [-0.25, 0, 0.25]) {
      ctx.moveTo(hx + mw * k, my);
      ctx.lineTo(hx + mw * k, my + mh);
    }
    ctx.stroke();
  } else {
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = Math.max(1.5, hr * 0.1);
    ctx.beginPath();
    ctx.moveTo(hx - hr * 0.18, hy + hr * 0.72);
    ctx.lineTo(hx + hr * 0.18, hy + hr * 0.72);
    ctx.stroke();
  }
}

/** A crew ant standing at the crack, facing out at the player, upright. */
export function drawCrewAnt(ctx, x, y, s, opts = {}) {
  const { bandana = '#3d7bd9', mood = 'sly', wave = 0, look = 0 } = opts;
  drawAnt(ctx, x, y, -Math.PI / 2 + Math.sin(wave) * 0.08, s, { mood, bandana, look, walk: wave * 0.3 });
}
