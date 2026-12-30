// The title screen is the rule in one picture: HALF runs for the van under far too many bags, the
// guard's torch has just caught the pile from behind, and the loading-bay shutter is coming down
// over the exit. Too greedy, too slow, about to be caught. One figure, one action, one beam, in
// the game's own palette: blue-black ink, amber light, bone white for the mask, red used once.
import { drawPlateMask } from './cover-art.js';

const INK = '#0a1020';
const NIGHT = '#131c30';
const AMBER = '#ffb52e';
const BONE = '#f1ead8';
const RED = '#e8392a';
const CASH = '#52e08c';
const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';
/** The torch lens, and the cone it throws: wide enough to take the whole pile and the trailing heel. */
const TORCH = { x: 1148, y: 318 };
const BEAM = { from: 2.33, to: 3.42 };

function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Fill a path, then stroke it in ink. */
function inked(ctx, path, fill, width = 5) {
  path();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** Is a point inside the torch's cone? */
function inBeam(x, y) {
  const a = Math.atan2(y - TORCH.y, x - TORCH.x);
  const u = a < 0 ? a + Math.PI * 2 : a;
  return u >= BEAM.from && u <= BEAM.to;
}

function beamPath(ctx, far = 1700) {
  ctx.beginPath();
  ctx.moveTo(TORCH.x, TORCH.y);
  ctx.lineTo(TORCH.x + Math.cos(BEAM.from) * far, TORCH.y + Math.sin(BEAM.from) * far);
  ctx.lineTo(TORCH.x + Math.cos(BEAM.to) * far, TORCH.y + Math.sin(BEAM.to) * far);
  ctx.closePath();
}

/** The bay at night, the floor, the cone of light and its halftone screen. */
function drawBay(ctx, w, h) {
  ctx.fillStyle = NIGHT;
  ctx.fillRect(0, 0, w, h);
  // Back wall panels and the floor line.
  ctx.fillStyle = '#18233a';
  for (let x = 300; x < w; x += 160) ctx.fillRect(x, 0, 6, 610);
  ctx.fillStyle = '#0e1526';
  ctx.fillRect(0, 610, w, h - 610);
  // The cone: one hard-edged amber shape, hottest at the lens.
  ctx.save();
  beamPath(ctx);
  ctx.clip();
  const g = ctx.createRadialGradient(TORCH.x, TORCH.y, 10, TORCH.x, TORCH.y, 1150);
  g.addColorStop(0, '#fff4cc');
  g.addColorStop(0.18, '#ffc94e');
  g.addColorStop(0.6, '#f0a02a');
  g.addColorStop(1, '#b8701a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // The floor inside the light is a shade darker, so the ground line still reads.
  ctx.fillStyle = 'rgba(120,60,10,0.28)';
  ctx.fillRect(0, 610, w, h - 610);
  // Halftone: dots growing away from the lens.
  ctx.fillStyle = 'rgba(150,72,8,0.35)';
  ctx.beginPath();
  for (let y = 0; y < h; y += 16) {
    for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) {
      const d = Math.hypot(x - TORCH.x, y - TORCH.y) / 1100;
      if (d < 0.25) continue;
      const r = 1 + 4.2 * Math.min(1, d - 0.25);
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  ctx.restore();
  // The cone's hard edges.
  ctx.strokeStyle = '#ffe7a0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const a of [BEAM.from, BEAM.to]) {
    ctx.moveTo(TORCH.x, TORCH.y);
    ctx.lineTo(TORCH.x + Math.cos(a) * 1700, TORCH.y + Math.sin(a) * 1700);
  }
  ctx.stroke();
}

/** The exit at the left: the van's open back doors under the bay opening, the shutter coming down. */
function drawExit(ctx, t) {
  // The bay opening: night outside.
  ctx.fillStyle = '#060a14';
  ctx.fillRect(0, 0, 268, 640);
  // The van's back, doors swung open toward us, a dim amber load light inside.
  inked(ctx, () => poly(ctx, [[34, 352], [226, 352], [226, 612], [34, 612]]), '#1c2438', 6);
  const inside = ctx.createLinearGradient(0, 360, 0, 600);
  inside.addColorStop(0, '#6a4a1c');
  inside.addColorStop(1, '#2a1c0c');
  ctx.fillStyle = inside;
  ctx.fillRect(58, 374, 144, 214);
  inked(ctx, () => poly(ctx, [[34, 356], [-6, 340], [-6, 630], [34, 612]]), '#2b3550', 5);
  inked(ctx, () => poly(ctx, [[226, 356], [272, 334], [272, 636], [226, 612]]), '#34405e', 5);
  // Tail lights: the one red in the picture, pulsing.
  ctx.fillStyle = RED;
  ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 6);
  ctx.fillRect(40, 580, 22, 26);
  ctx.fillRect(198, 580, 22, 26);
  ctx.globalAlpha = 1;
  // The shutter: corrugated steel already two-thirds of the way down, hazard edge, motion lines.
  const drop = 300 + Math.sin(t * 0.8) * 4;
  inked(ctx, () => poly(ctx, [[-6, -6], [282, -6], [282, drop], [-6, drop]]), '#4a5674', 6);
  ctx.strokeStyle = '#2e3852';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let y = 20; y < drop - 20; y += 22) {
    ctx.moveTo(0, y);
    ctx.lineTo(278, y);
  }
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, drop - 26, 282, 26);
  ctx.clip();
  ctx.fillStyle = INK;
  ctx.fillRect(0, drop - 26, 282, 26);
  ctx.fillStyle = AMBER;
  for (let x = -30; x < 300; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, drop);
    ctx.lineTo(x + 22, drop);
    ctx.lineTo(x + 48, drop - 26);
    ctx.lineTo(x + 26, drop - 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = BONE;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const x of [52, 140, 228]) {
    ctx.moveTo(x, drop + 14);
    ctx.lineTo(x, drop + 44);
  }
  ctx.stroke();
}

/** The guard: far back at the source of the light, one big simple dark shape with the torch. */
function drawGuard(ctx, t) {
  inked(ctx, () => poly(ctx, [[1190, 720], [1180, 420], [1196, 300], [1232, 262], [1280, 252], [1280, 720]]), '#070b16', 4);
  // Cap and head.
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(1236, 222, 34, 40, 0, 0, Math.PI * 2); }, '#070b16', 4);
  inked(ctx, () => poly(ctx, [[1196, 196], [1210, 172], [1262, 168], [1276, 196], [1196, 206], [1176, 210]]), '#070b16', 4);
  // The torch arm, out toward HALF.
  inked(ctx, () => poly(ctx, [[1200, 300], [1170, 320], [1150, 330], [1146, 312], [1168, 300], [1196, 280]]), '#070b16', 4);
  // A red mark on the shoulder.
  ctx.fillStyle = RED;
  ctx.fillRect(1214, 268, 30, 8);
  // The lens: a hot white point.
  const hg = ctx.createRadialGradient(TORCH.x, TORCH.y, 0, TORCH.x, TORCH.y, 60 + Math.sin(t * 9) * 3);
  hg.addColorStop(0, 'rgba(255,255,255,1)');
  hg.addColorStop(0.35, 'rgba(255,244,200,0.8)');
  hg.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(TORCH.x, TORCH.y, 64, 0, Math.PI * 2);
  ctx.fill();
}

/** One stuffed duffel: canvas in shadow toward us, its back edge lit by the beam, handles and seams. */
export function duffel(ctx, x, y, rx, ryIn, rot, leak = false) {
  const ry = ryIn * 1.18;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  // The carry handles: two webbing loops arching over the top, so it reads as a bag, not a tank.
  ctx.lineCap = 'round';
  for (const [w, col] of [[16, INK], [9, '#8a7350']]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.42, -ry * 0.7);
    ctx.bezierCurveTo(-rx * 0.4, -ry * 1.75, rx * 0.4, -ry * 1.75, rx * 0.42, -ry * 0.7);
    ctx.stroke();
  }
  const body = () => {
    // A stuffed canvas pillow: flatter top, the belly sagging under the weight, rounded ends.
    ctx.beginPath();
    ctx.moveTo(-rx * 0.85, -ry);
    ctx.bezierCurveTo(-rx * 0.3, -ry * 1.15, rx * 0.3, -ry * 1.15, rx * 0.85, -ry);
    ctx.bezierCurveTo(rx * 1.12, -ry, rx * 1.12, ry, rx * 0.85, ry);
    ctx.bezierCurveTo(rx * 0.3, ry * 1.35, -rx * 0.3, ry * 1.35, -rx * 0.85, ry);
    ctx.bezierCurveTo(-rx * 1.12, ry, -rx * 1.12, -ry, -rx * 0.85, -ry);
    ctx.closePath();
  };
  // Lighter canvas than the jacket, so the load reads apart from the body carrying it.
  inked(ctx, body, '#5a6a8e', 6);
  ctx.save();
  body();
  ctx.clip();
  // Lit from behind (the right, unrotated): a hard band of amber along the back, a softer plane in.
  const lit = inBeam(x + rx, y);
  ctx.fillStyle = lit ? '#ffbe48' : '#7c8cb0';
  ctx.beginPath();
  ctx.ellipse(rx * 0.95, -ry * 0.2, rx * 0.42, ry * 1.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit ? 'rgba(255,190,72,0.35)' : 'rgba(80,96,130,0.3)';
  ctx.beginPath();
  ctx.ellipse(rx * 0.45, -ry * 0.45, rx * 0.6, ry * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shadow under the belly.
  ctx.fillStyle = 'rgba(6,10,20,0.55)';
  ctx.fillRect(-rx, ry * 0.35, rx * 2, ry);
  ctx.restore();
  // The zip along the top, and one sag crease where the weight pulls the belly down.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.8, -ry * 0.62);
  ctx.quadraticCurveTo(0, -ry * 0.85, rx * 0.8, -ry * 0.62);
  ctx.moveTo(-rx * 0.5, ry * 0.55);
  ctx.quadraticCurveTo(0, ry * 0.95, rx * 0.5, ry * 0.55);
  ctx.stroke();
  if (leak) {
    // Split along the zip: cash pushing out.
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(rx * 0.1, -ry * 0.62, rx * 0.38, ry * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const k of [-0.18, 0.06, 0.3]) {
      ctx.save();
      ctx.translate(rx * k, -ry * 0.72);
      ctx.rotate(k * 2);
      ctx.fillStyle = CASH;
      ctx.fillRect(-12, -9, 24, 16);
      ctx.fillStyle = BONE;
      ctx.fillRect(-3, -9, 6, 16);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(-12, -9, 24, 16);
      ctx.restore();
    }
  }
  ctx.restore();
}

/** A tapered limb: a filled quad from a to b with widths wa and wb, inked, with an amber rim on its back edge. */
function limb(ctx, [ax, ay], [bx, by], wa, wb, fill, rim = true) {
  const len = Math.hypot(bx - ax, by - ay);
  const nx = -(by - ay) / len;
  const ny = (bx - ax) / len;
  const pts = [[ax + nx * wa, ay + ny * wa], [bx + nx * wb, by + ny * wb], [bx - nx * wb, by - ny * wb], [ax - nx * wa, ay - ny * wa]];
  inked(ctx, () => poly(ctx, pts), fill, 5);
  if (rim) {
    // The edge facing the torch (the one with the larger x) catches it.
    const side = nx > 0 ? 1 : -1;
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ax + nx * wa * side * 0.8, ay + ny * wa * side * 0.8);
    ctx.lineTo(bx + nx * wb * side * 0.8, by + ny * wb * side * 0.8);
    ctx.stroke();
  }
}

/** HALF, running left for the van, bent under six bags; the mask turned to us, the one calm thing. */
function drawRunner(ctx, t) {
  const bob = Math.sin(t * 9) * 4;
  const TROUSER = '#26324a';
  const JACKET = '#2d3a58';
  // The long shadow, thrown left along the floor toward the van.
  ctx.fillStyle = 'rgba(4,7,14,0.7)';
  poly(ctx, [[860, 650], [700, 646], [420, 664], [250, 690], [270, 708], [520, 700], [870, 668]]);
  ctx.fill();
  // The back leg, pushing off, its heel up in the light.
  limb(ctx, [668, 486 + bob], [742, 574], 34, 26, TROUSER);
  limb(ctx, [742, 574], [826, 628], 26, 20, TROUSER);
  inked(ctx, () => poly(ctx, [[812, 612], [872, 604], [884, 628], [800, 650]]), '#0c0f18', 5);
  // The heel caught: a hard amber flare on the boot.
  ctx.fillStyle = '#fff0b0';
  poly(ctx, [[872, 604], [886, 600], [892, 630], [882, 630]]);
  ctx.fill();
  // The bags slung behind and below, drawn before the body.
  duffel(ctx, 742, 452 + bob, 82, 46, 0.35, true);
  duffel(ctx, 700, 344 + bob, 118, 58, -0.42, true);
  // Torso, leaning hard forward.
  inked(ctx, () => poly(ctx, [[700, 494 + bob], [612, 518 + bob], [486, 382 + bob], [528, 336 + bob], [596, 318 + bob]]), JACKET, 6);
  // Shadow plane on the front of the jacket, a lit back edge.
  ctx.fillStyle = 'rgba(6,10,20,0.6)';
  poly(ctx, [[612, 518 + bob], [486, 382 + bob], [520, 372 + bob], [628, 486 + bob]]);
  ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(696, 486 + bob);
  ctx.lineTo(598, 326 + bob);
  ctx.stroke();
  // The front leg, knee driving up and forward.
  limb(ctx, [628, 498 + bob], [528, 520 + bob], 36, 28, TROUSER);
  limb(ctx, [528, 520 + bob], [546, 630], 28, 20, TROUSER);
  inked(ctx, () => poly(ctx, [[560, 616], [490, 620], [482, 646], [566, 648]]), '#0c0f18', 5);
  // The pile on the shoulders: higher than the head.
  duffel(ctx, 640, 262 + bob, 104, 52, -0.25);
  duffel(ctx, 670, 190 + bob, 92, 46, -0.1, true);
  duffel(ctx, 590, 330 + bob, 70, 40, -0.6);
  // The strap holding the top bag, frayed to a thread on one side.
  ctx.strokeStyle = '#6e5a3a';
  ctx.lineWidth = 12;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(560, 340 + bob);
  ctx.lineTo(606, 236 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#6e5a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(606, 236 + bob);
  ctx.lineTo(626, 196 + bob);
  ctx.stroke();
  ctx.strokeStyle = BONE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const [dx, dy] of [[-8, -6], [10, -4], [-4, 10], [12, 8]]) {
    ctx.moveTo(612, 224 + bob);
    ctx.lineTo(612 + dx, 224 + dy + bob);
  }
  ctx.stroke();
  // The back arm, hooked under a strap at the chest.
  limb(ctx, [570, 344 + bob], [600, 420 + bob], 20, 16, JACKET);
  limb(ctx, [600, 420 + bob], [540, 410 + bob], 16, 14, JACKET, false);
  // The front arm, stretched for the van, the gloved hand spread.
  limb(ctx, [514, 356 + bob], [420, 380 + bob], 22, 18, JACKET);
  limb(ctx, [420, 380 + bob], [330, 372 + bob], 18, 15, JACKET);
  ctx.save();
  ctx.translate(318, 372 + bob);
  ctx.fillStyle = '#0c0f18';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0c0f18';
  ctx.lineCap = 'round';
  ctx.lineWidth = 11;
  ctx.beginPath();
  for (const [fx, fy] of [[-40, -20], [-46, -4], [-42, 12], [-30, 24], [-6, -30]]) {
    ctx.moveTo(-6, 0);
    ctx.lineTo(fx, fy);
  }
  ctx.stroke();
  // Knuckles catching what light reaches this far.
  ctx.fillStyle = '#5a6a8a';
  for (const [fx, fy] of [[-22, -10], [-26, -2], [-24, 6]]) ctx.fillRect(fx, fy, 6, 3);
  ctx.restore();
  // The hood, the head pushed forward, and the plate turned to us.
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(486, 306 + bob, 58, 64, -0.2, 0, Math.PI * 2); }, '#1e2840', 6);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(486, 306 + bob, 58, 64, -0.2, -1.2, 0.6);
  ctx.stroke();
  drawPlateMask(ctx, 476, 312 + bob, 42, 54, -0.12, 'half');
}

/** Notes leaking from the split bags, trailing back into the light. */
function drawLeak(ctx, t) {
  for (let i = 0; i < 14; i += 1) {
    const u = (i / 14 + t * 0.12) % 1;
    const x = 720 + u * 360 + Math.sin(i * 3.1) * 30;
    const y = 200 + i * 9 + u * u * 340 + Math.sin(t * 2 + i) * 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (1 + (i % 3)) + i);
    ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(t * 3 + i))));
    ctx.fillStyle = INK;
    ctx.fillRect(-15, -8, 34, 20);
    ctx.fillStyle = CASH;
    ctx.fillRect(-17, -10, 34, 20);
    ctx.fillStyle = BONE;
    ctx.fillRect(-4, -10, 8, 20);
    ctx.restore();
  }
}

/** The title, set top right in the dark above the beam, and the strip that says what kind of game. */
function drawLettering(ctx) {
  const CENTRE = 945;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.font = `900 72px ${FONT}`;
  const lastW = ctx.measureText('LAST ').width;
  const fullW = ctx.measureText('LAST QUARTER').width;
  ctx.translate(CENTRE - fullW / 2 + 20, 0);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  const word = (text, x, fill) => {
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 14;
    ctx.strokeText(text, x + 6, 138);
    ctx.fillText(text, x + 6, 138);
    ctx.lineWidth = 10;
    ctx.strokeText(text, x, 132);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, 132);
  };
  word('LAST', 0, BONE);
  word('QUARTER', lastW, AMBER);
  ctx.restore();
  // The strip: what kind of game this is.
  ctx.font = `900 22px ${FONT}`;
  ctx.textAlign = 'center';
  const sw = ctx.measureText('A 60-SECOND VAULT JOB').width + 28;
  ctx.fillStyle = INK;
  ctx.fillRect(CENTRE - sw / 2, 22, sw, 34);
  ctx.fillStyle = AMBER;
  ctx.fillText('A 60-SECOND VAULT JOB', CENTRE, 47);
}

/** The whole title panel; the hook runs along the bottom, the key prompt is drawn by the caller. */
export function drawGreedTitle(ctx, w, h, t) {
  drawBay(ctx, w, h);
  drawExit(ctx, t);
  drawGuard(ctx, t);
  drawLeak(ctx, t);
  // HALF a little smaller than first drawn, scaled about the feet, so the pile clears the title.
  ctx.save();
  ctx.translate(560, 650);
  ctx.scale(0.88, 0.88);
  ctx.translate(-560, -650);
  drawRunner(ctx, t);
  ctx.restore();
  drawLettering(ctx);
  // The hook: one line along the bottom; the key prompt sits at the right in the dark under the beam.
  ctx.fillStyle = 'rgba(8,12,22,0.9)';
  ctx.fillRect(0, h - 58, w, 58);
  ctx.font = `900 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = BONE;
  ctx.fillText('Every bag pays more and slows you down.', w * 0.36, h - 29);
}
