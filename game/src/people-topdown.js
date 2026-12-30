// People seen from straight above, in play: shoulders wider than the head, arms that swing,
// boots that step, the duffel on the robber's back swelling with each bag, the moon-phase plate
// at the front of the hood; guards with a cap peak and an arm holding the torch out. No faces.
// Inked like the cover: dark planes, the half away from the light in hard shadow, a thin amber rim.

const INK = '#0b0807';
const AMBER = '#f5a623';
/** Cash is the one green thing in the game: stacks on the floor and the notes in HALF's bags. */
export const CASH = '#52e08c';
const CASH_BAND = '#f2fff6';

function ell(ctx, x, y, rx, ry, rot) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

/** Fill a shape, put its back half (away from `facing`) in hard shadow, then ink it. */
function shaded(ctx, path, tone, facing, cx, cy, ink, shadow = 0.55) {
  path();
  ctx.fillStyle = tone;
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(facing + Math.PI * 0.25);
  ctx.fillStyle = `rgba(6,4,3,${shadow})`;
  ctx.beginPath();
  ctx.moveTo(-200, 2);
  for (let x = -200; x <= 200; x += 9) ctx.lineTo(x, (x / 9) % 2 ? 4 : -2);
  ctx.lineTo(200, 200);
  ctx.lineTo(-200, 200);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = ink;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function boots(ctx, x, y, f, s, walk, moving, tone) {
  const fx = Math.cos(f);
  const fy = Math.sin(f);
  for (const side of [-1, 1]) {
    const stride = moving ? Math.sin(walk * 2 + (side > 0 ? Math.PI : 0)) * s * 0.36 : side * s * 0.05;
    const bx = x - fy * side * s * 0.2 + fx * stride;
    const by = y + fx * side * s * 0.2 + fy * stride;
    ell(ctx, bx, by, s * 0.2, s * 0.12, f);
    ctx.fillStyle = tone;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.stroke();
  }
}

function arm(ctx, sx, sy, hx, hy, s, sleeve, glove) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = s * 0.3;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = sleeve;
  ctx.lineWidth = s * 0.19;
  ctx.stroke();
  ell(ctx, hx, hy, s * 0.13, s * 0.13, 0);
  ctx.fillStyle = glove;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, s * 0.05);
  ctx.stroke();
}

/** The moon-phase plate as seen from above: a small hard oval at the front of the hood. */
function plateFromAbove(ctx, x, y, f, s, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(f);
  ell(ctx, 0, 0, s * 0.12, s * 0.22, 0);
  ctx.fillStyle = phase === 'new' ? '#17181c' : '#f7f2e8';
  ctx.fill();
  ctx.save();
  ell(ctx, 0, 0, s * 0.12, s * 0.22, 0);
  ctx.clip();
  ctx.fillStyle = INK;
  if (phase === 'half') ctx.fillRect(-s, -s, s * 2, s);
  if (phase === 'crescent') {
    ell(ctx, 0, -s * 0.09, s * 0.16, s * 0.2, 0);
    ctx.fill();
  }
  ctx.restore();
  ell(ctx, 0, 0, s * 0.12, s * 0.22, 0);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, s * 0.045);
  ctx.stroke();
  ctx.restore();
}

/** A duffel strapped on the back, from above: canvas, the open mouth, banded notes (or bars). */
export function duffelFromAbove(ctx, x, y, rot, w, h, contents = 'cash', open = true, tone = '#8c7650') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const body = () => {
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.42);
  };
  shaded(ctx, body, tone, -Math.PI / 2, 0, 0, Math.max(2.5, h * 0.09), 0.45);
  // Handles and end caps.
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, h * 0.06);
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, -h / 2);
  ctx.lineTo(-w * 0.36, h / 2);
  ctx.moveTo(w * 0.36, -h / 2);
  ctx.lineTo(w * 0.36, h / 2);
  ctx.stroke();
  if (open) {
    ctx.fillStyle = '#14100c';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.3, h * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const k of [-0.16, 0, 0.16]) {
      const bx = w * k;
      ctx.fillStyle = contents === 'gold' ? '#f2c14e' : CASH;
      ctx.fillRect(bx - w * 0.07, -h * 0.17, w * 0.14, h * 0.3);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx - w * 0.07, -h * 0.17, w * 0.14, h * 0.3);
      if (contents !== 'gold') {
        ctx.fillStyle = CASH_BAND;
        ctx.fillRect(bx - w * 0.07, -h * 0.04, w * 0.14, h * 0.07);
      }
    }
  }
  // Rim light along the top edge.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = Math.max(1.2, h * 0.05);
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -h / 2 + 2);
  ctx.lineTo(w * 0.3, -h / 2 + 2);
  ctx.stroke();
  ctx.restore();
}

/** Loot on the floor: a pile of banded stacks of notes (cash), or an open bag of bars (gold). */
export function drawLootFromAbove(ctx, x, y, kind, s, t = 0, near = false) {
  // A small, quiet pool of the cash's own green glow under it; a thin ring only when HALF is
  // close enough to go for it, so the floor stays calm and the player stays the first thing found.
  const g = ctx.createRadialGradient(x, y, 0, x, y, s * 1.6);
  g.addColorStop(0, 'rgba(70,240,140,0.32)');
  g.addColorStop(0.6, 'rgba(70,240,140,0.12)');
  g.addColorStop(1, 'rgba(70,240,140,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, s * 1.6, 0, Math.PI * 2);
  ctx.fill();
  if (near) {
    ctx.strokeStyle = 'rgba(150,255,190,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, s * 1.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (kind !== 'cash') {
    duffelFromAbove(ctx, x, y, 0.3, s * 1.7, s * 1.0, kind === 'gold' ? 'gold' : 'cash', true);
    return;
  }
  const stacks = [[-0.42, -0.2, 0.25], [0.38, -0.25, -0.2], [0, 0.28, 0.08], [0.05, -0.1, -0.05]];
  for (const [dx, dy, r] of stacks) {
    ctx.save();
    ctx.translate(x + dx * s, y + dy * s);
    ctx.rotate(r);
    const w = s * 0.95;
    const h = s * 0.5;
    ctx.fillStyle = '#0b0807';
    ctx.fillRect(-w / 2 + 2, -h / 2 + 3, w, h);
    ctx.fillStyle = CASH;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    // Shadow half, then the band.
    ctx.fillStyle = 'rgba(10,40,20,0.3)';
    ctx.fillRect(-w / 2, 0, w, h / 2);
    ctx.fillStyle = CASH_BAND;
    ctx.fillRect(-w * 0.09, -h / 2, w * 0.18, h);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, s * 0.06);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 3, -h / 2 + 4);
    ctx.lineTo(w / 2 - 3, -h / 2 + 4);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * A crew member from above, size `s` (shoulder width about 1.25 s). `bags` is the weight on the
 * back; `phase` the mask.
 */
export function drawCrewFromAbove(ctx, x, y, f, s, opts = {}) {
  const { walk = 0, moving = true, bags = 0, phase = 'half', bagKinds = [], pose = 'walk', rim = false } = opts;
  // HALF's bags are bleached canvas, every one gaping with cash; anyone else's are dull and shut.
  const bagTone = rim ? '#e7d6a6' : '#8c7650';
  const fx = Math.cos(f);
  const fy = Math.sin(f);
  const px = -fy;
  const py = fx;
  boots(ctx, x, y, f, s, walk, moving, '#15120f');
  // Duffels on the back, swelling with the haul.
  if (bags > 0 && rim) {
    // HALF's silhouette grows with the pile, as on the title: one more bag for every bit of
    // weight, fanning out behind the shoulders, so the shape grows with the greed.
    // The pile trails behind the shoulders, so the body and the plate are seen first.
    const PILE = [[0.8, 0], [0.98, -0.4], [0.98, 0.4], [1.34, -0.2], [1.34, 0.24], [1.66, 0.02]];
    const n = Math.min(PILE.length, Math.ceil(bags / 1.2));
    for (let i = n - 1; i >= 0; i -= 1) {
      const [back, side] = PILE[i];
      duffelFromAbove(ctx, x - fx * back * s + px * side * s, y - fy * back * s + py * side * s, f + Math.PI / 2 + side * 0.5, s * 0.92, s * 0.52, bagKinds[i] ?? 'cash', true, bagTone);
    }
  } else if (bags > 0) {
    const n = Math.min(3, Math.ceil(bags / 2.4));
    for (let i = n - 1; i >= 0; i -= 1) {
      const w = s * (0.86 + Math.min(4, bags) * 0.05);
      const h = s * (0.46 + Math.min(4, bags) * 0.03);
      const back = s * (0.46 + i * 0.26);
      duffelFromAbove(ctx, x - fx * back + px * s * (i % 2 ? 0.12 : -0.06), y - fy * back + py * s * (i % 2 ? 0.12 : -0.06), f + Math.PI / 2, w, h, bagKinds[i] ?? 'cash', rim || i === 0, bagTone);
    }
  }
  // Shoulders and jacket: near-black work jacket, so the plate is the brightest thing on the body.
  // The player wears a pale steel-blue jacket instead: the lightest body on the floor.
  shaded(ctx, () => ell(ctx, x, y, s * 0.34, s * 0.64, f), rim ? '#9db4dc' : '#3a312a', f, x, y, Math.max(2.5, s * 0.08));
  // Arms over the jacket: from the shoulder point, forward and out, gloves clear of the body.
  for (const side of [-1, 1]) {
    const swing = pose === 'walk' && moving ? Math.sin(walk * 2 + (side > 0 ? 0 : Math.PI)) * s * 0.3 : pose === 'reach' ? s * 0.4 : 0;
    const sx = x + px * side * s * 0.5;
    const sy = y + py * side * s * 0.5;
    const reach = s * 0.42 + swing;
    if (pose === 'wave' && side > 0) {
      // Waving HALF in: the arm thrown out wide, sweeping back and forth.
      const sweep = Math.sin(walk * 9) * s * 0.45;
      arm(ctx, sx, sy, sx + px * s * 0.8 + fx * sweep, sy + py * s * 0.8 + fy * sweep, s, '#6b5a48', '#111');
      continue;
    }
    arm(ctx, sx, sy, sx + fx * reach + px * side * s * 0.12, sy + fy * reach + py * side * s * 0.12, s, rim ? '#b4c6e6' : '#6b5a48', '#111');
  }
  // Webbing: a strap from each shoulder to the bag.
  ctx.strokeStyle = '#1a1511';
  ctx.lineWidth = s * 0.09;
  ctx.beginPath();
  ctx.moveTo(x + px * s * 0.4 + fx * s * 0.08, y + py * s * 0.4 + fy * s * 0.08);
  ctx.lineTo(x - fx * s * 0.3, y - fy * s * 0.3);
  ctx.moveTo(x - px * s * 0.4 + fx * s * 0.08, y - py * s * 0.4 + fy * s * 0.08);
  ctx.lineTo(x - fx * s * 0.3, y - fy * s * 0.3);
  ctx.stroke();
  // Hood, then the plate at its front.
  const hx = x + fx * s * 0.05;
  const hy = y + fy * s * 0.05;
  shaded(ctx, () => ell(ctx, hx, hy, s * 0.27, s * 0.25, f), rim ? '#5d77a6' : '#2f2823', f, hx, hy, Math.max(2, s * 0.06));
  // The player's head is tipped back, the plate turned up to the camera: the brightest mark on
  // the floor. Everyone else's plate is seen edge-on at the front of the hood.
  if (rim) plateFromAbove(ctx, hx + fx * s * 0.08, hy + fy * s * 0.08, f, s * 1.95, phase);
  else plateFromAbove(ctx, hx + fx * s * 0.22, hy + fy * s * 0.22, f, s * 1.15, phase);
  // Rim light on the leading shoulder edge (for the player: a hard rim right round the shoulders).
  ctx.strokeStyle = rim ? '#f4f8ff' : AMBER;
  ctx.lineWidth = Math.max(1.5, s * (rim ? 0.06 : 0.045));
  ctx.beginPath();
  if (rim) ctx.ellipse(x, y, s * 0.36, s * 0.67, f, 0, Math.PI * 2);
  else ctx.ellipse(x, y, s * 0.31, s * 0.6, f, -0.9, 0.9);
  ctx.stroke();
}

/** A guard from above: shoulders, cap with its peak toward `look`, the torch arm held out. No face. */
export function drawGuardFromAbove(ctx, x, y, heading, look, s, opts = {}) {
  const { walk = 0, alarm = false } = opts;
  const fx = Math.cos(heading);
  const fy = Math.sin(heading);
  const px = -fy;
  const py = fx;
  boots(ctx, x, y, heading, s, walk, true, '#0f1116');
  // The free arm swinging at the side, clear of the coat.
  const sw = Math.sin(walk * 2) * s * 0.22;
  arm(ctx, x - px * s * 0.4, y - py * s * 0.4, x - px * s * 0.5 + fx * (s * 0.12 + sw), y - py * s * 0.5 + fy * (s * 0.12 + sw), s, '#26314d', '#1a1a1a');
  // The torch arm, out toward the look.
  const lx = Math.cos(look);
  const ly = Math.sin(look);
  const sx = x + px * s * 0.38;
  const sy = y + py * s * 0.38;
  const hx = x + lx * s * 0.82 + px * s * 0.2;
  const hy = y + ly * s * 0.82 + py * s * 0.2;
  arm(ctx, sx, sy, hx, hy, s, '#26314d', '#1a1a1a');
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(look);
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(-s * 0.05, -s * 0.08, s * 0.38, s * 0.16);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, s * 0.05);
  ctx.strokeRect(-s * 0.05, -s * 0.08, s * 0.38, s * 0.16);
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.arc(s * 0.36, 0, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Shoulders: a dark-blue uniform, red epaulettes (brighter, bigger under the alarm).
  // Slim: a narrow dark body, so a guard can never be mistaken for HALF's pile of bags.
  shaded(ctx, () => ell(ctx, x, y, s * 0.24, s * 0.5, heading), '#1f2944', heading, x, y, Math.max(2.5, s * 0.08));
  for (const side of [-1, 1]) {
    ctx.fillStyle = alarm ? '#ff3b2a' : '#d8322a';
    ell(ctx, x + px * side * s * 0.36, y + py * side * s * 0.36, s * (alarm ? 0.13 : 0.11), s * 0.08, heading);
    ctx.fill();
  }
  // The cap: crown, badge, and the peak toward the look.
  ctx.save();
  ctx.translate(x + fx * s * 0.04, y + fy * s * 0.04);
  ctx.rotate(look);
  ctx.beginPath();
  ctx.ellipse(s * 0.2, 0, s * 0.16, s * 0.22, 0, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = '#0d0f16';
  ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = Math.max(1.2, s * 0.03);
  ctx.stroke();
  shaded(ctx, () => ell(ctx, 0, 0, s * 0.28, s * 0.28, 0), '#1e2740', 0, 0, 0, Math.max(2, s * 0.06), 0.5);
  ctx.fillStyle = '#f2c14e';
  ell(ctx, s * 0.12, 0, s * 0.06, s * 0.05, 0);
  ctx.fill();
  ctx.restore();
}
