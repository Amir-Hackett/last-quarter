// The hardware, inked in code: the ceiling camera, the getaway van with NEW at the wheel, the
// drill rig on the vault door, the door itself. (People are in people-front.js.)
// Heavy black ink, no light outlines.

export const INK = '#120d0a';
export const PAPER = '#fff1d6';
export const AMBER = '#f5a623';
export const GOLD = '#ffd45e';
export const RED = '#e8432c';

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

/** Fill then ink a path made by `shape`; `rim` > 0 thickens the ink (no light outlines anywhere). */
export function inked(ctx, shape, fill, ink = 4, rim = 0) {
  if (rim > 0) {
    shape();
    ctx.strokeStyle = INK;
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
  ctx.fillStyle = '#0b0807';
  ellipse(ctx, x + w * 0.17, y + h * 0.34, 15, 17);
  ctx.fill();
  // The thin amber crescent on NEW's black plate.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x + w * 0.17 + 2, y + h * 0.34, 9, Math.PI * 0.6, Math.PI * 1.4);
  ctx.stroke();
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
    // Where the bit bites the door: a hot white point, a spray of sparks fanning off the steel.
    const bx = x + s * 1.25;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(bx, y, 0, bx, y, s * 1.0);
    glow.addColorStop(0, 'rgba(255,240,200,0.7)');
    glow.addColorStop(0.35, 'rgba(255,190,80,0.25)');
    glow.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, y, s * 1.0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 16; i += 1) {
      const a = Math.PI * 0.5 + Math.sin(t * 11 + i * 2.1) * 1.3 + (i % 2 ? Math.PI : 0);
      const len = s * (0.4 + ((i * 37 + Math.floor(t * 20)) % 10) / 14);
      ctx.strokeStyle = i % 3 ? 'rgba(255,190,80,0.85)' : 'rgba(255,240,200,0.9)';
      ctx.lineWidth = i % 3 ? 1.5 : 2;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a) * s * 0.15, y + Math.sin(a) * s * 0.15);
      ctx.lineTo(bx + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
  } else if (kick > 0) {
    ctx.strokeStyle = AMBER;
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
  inked(ctx, () => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }, '#5d6168', 7, 4);
  inked(ctx, () => { ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, Math.PI * 2); }, '#6f747c', 4);
  // Hard shadow over the lower-right half of the disc, hatched at its edge; an amber rim top-left.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - 3, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(8,6,5,0.62)';
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.25);
  ctx.lineTo(x - r * 0.2, y + r * 0.05);
  ctx.lineTo(x + r * 0.1, y - r * 0.3);
  ctx.lineTo(x + r * 0.35, y - r * 0.35);
  ctx.lineTo(x + r, y - r * 0.9);
  ctx.lineTo(x + r, y + r);
  ctx.lineTo(x - r, y + r);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,6,5,0.7)';
  ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * r * 0.14 - r * 0.1, y - i * r * 0.04 - r * 0.25);
    ctx.lineTo(x + i * r * 0.14 + r * 0.05, y - i * r * 0.04 - r * 0.05);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r - 7, Math.PI * 0.95, Math.PI * 1.35);
  ctx.moveTo(x + Math.cos(Math.PI * 1.42) * (r - 7), y + Math.sin(Math.PI * 1.42) * (r - 7));
  ctx.arc(x, y, r - 7, Math.PI * 1.42, Math.PI * 1.7);
  ctx.stroke();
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
